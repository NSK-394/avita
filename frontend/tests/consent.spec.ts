import { test, expect } from '@playwright/test';
import { resolve } from 'node:path';
import {
  ensureActive,
  loginAs,
  resetDemo,
  schoolRequests,
  schoolVerifies,
  workerOpensRequest,
} from './helpers';

const ARTIFACT_DIR = resolve(process.cwd(), 'test-results');
const GREENFIELD = 'Greenfield Public School';

// The mock backend is shared and stateful (a revoke is permanent), so every test starts from a
// reset (no open requests, cases back to seed) and puts the workers it needs in the state it needs.
test.describe('Consent requests: school asks, worker chooses, school checks (mock backend)', () => {
  test.beforeEach(async ({ request }) => {
    await resetDemo(request);
  });

  test('1. Happy path: worker approves with fewer claims, school sees Cleared and only those claims', async ({
    page,
    request,
  }) => {
    await ensureActive(request, 'W-01');

    // School: static staff roster, no names, then asks for W-01
    await page.goto('/login');
    await page.screenshot({ path: resolve(ARTIFACT_DIR, 'login-1440x900.png') });
    await loginAs(page, 'school');
    await expect(page.locator('[data-roster-worker]')).toHaveCount(3);
    await expect(page.locator('[data-roster-worker="W-01"]')).toContainText('Van driver');
    await expect(page.locator('[data-roster-worker="W-01"]')).toContainText('Role, Over 18, Photo');
    await expect(page.locator('[data-school-requests]')).not.toContainText('Test Driver');
    await schoolRequests(page, 'W-01');
    // While the request is open the school cannot ask again for that worker
    await expect(page.locator('[data-request-verification="W-01"]')).toBeDisabled();

    // Worker: the inbox shows who asked and what for
    await loginAs(page, 'W-01');
    const inbox = page.locator('[data-inbox-request]');
    await expect(inbox).toHaveCount(1);
    await expect(inbox).toContainText(GREENFIELD);
    await expect(inbox).toContainText('Role, Over 18, Photo');
    await workerOpensRequest(page);

    // Always-shown claims are locked on; the three optional claims start ticked
    for (const key of ['cleared_child_facing', 'valid_until']) {
      const locked = page.locator(`[data-consent-locked="${key}"]`);
      await expect(locked).toBeChecked();
      await expect(locked).toBeDisabled();
    }
    for (const key of ['role_scope', 'age_18_plus', 'photo_sha256']) {
      await expect(page.locator(`[data-consent-claim="${key}"]`)).toBeChecked();
    }
    await expect(page.locator('[data-consent-panel]')).toContainText('needs the photo');

    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: resolve(ARTIFACT_DIR, 'worker-consent-390x844.png'), fullPage: true });
    await page.setViewportSize({ width: 1440, height: 900 });

    // Untick Over 18, approve: the request carries exactly the other two
    await page.locator('[data-consent-claim="age_18_plus"]').uncheck();
    const [approveReq] = await Promise.all([
      page.waitForRequest((r) => /\/requests\/\d+\/approve$/.test(r.url()) && r.method() === 'POST'),
      page.locator('[data-consent-approve]').click(),
    ]);
    expect(approveReq.postDataJSON()).toEqual({
      worker_ref: 'W-01',
      disclose: ['role_scope', 'photo_sha256'],
    });
    await expect(page.locator('[data-worker-notice]')).toContainText(`Approved for ${GREENFIELD}`);
    await expect(page.locator('[data-inbox-request]')).toHaveCount(0);

    // School: Approved, then Verify shows one word and only what was shared
    await loginAs(page, 'school');
    await schoolVerifies(page, 'W-01');
    await expect(page.locator('[data-request-banner="cleared"]')).toHaveText('Cleared');
    const shared = page.locator('[data-request-shared]');
    await expect(shared).toContainText('Cleared for child-facing work');
    await expect(shared).toContainText('Role');
    await expect(shared).toContainText('Van driver');
    await expect(shared).toContainText('Photo fingerprint');
    await expect(shared).toContainText('Valid until');
    await expect(shared).not.toContainText('Over 18');
    await expect(page.locator('[data-shared-claim="age_18_plus"]')).toHaveCount(0);
    await expect(
      page.locator('[data-request-row][data-request-worker="W-01"]')
    ).toHaveAttribute('data-request-status', 'verified');

    // No reason, no case detail, no credential id on the school screen
    const text = await page.locator('[data-school-requests]').innerText();
    expect(text).not.toMatch(/urn:uuid|suspended|revoked|expired|did:sethu/i);

    await page.screenshot({ path: resolve(ARTIFACT_DIR, 'school-requests-1440x900.png'), fullPage: true });

    // The Sethu calls panel shows the presentation and the verify
    await expect(page.locator('.k-sethu-desktop')).toContainText('create_presentation');
    await expect(page.locator('.k-sethu-desktop')).toContainText('verify');
  });

  test('2. Declined: the school cannot verify, and may ask again', async ({ page, request }) => {
    await ensureActive(request, 'W-02');

    await page.goto('/login');
    await loginAs(page, 'school');
    await schoolRequests(page, 'W-02');

    await loginAs(page, 'W-02');
    await workerOpensRequest(page);
    await page.locator('[data-consent-decline]').click();
    await expect(page.locator('[data-worker-notice]')).toContainText('Declined');
    await expect(page.locator('[data-inbox-request]')).toHaveCount(0);

    await loginAs(page, 'school');
    const row = page.locator('[data-request-row][data-request-worker="W-02"]');
    await expect(row).toHaveAttribute('data-request-status', 'declined');
    await expect(row).toContainText('Declined');
    await expect(page.locator('[data-request-verify]')).toHaveCount(0);
    await expect(page.locator('[data-request-banner]')).toHaveCount(0);
    // A declined request is closed, so the school may ask again
    await expect(page.locator('[data-request-verification="W-02"]')).toBeEnabled();
  });

  test('3. Suspended worker cannot approve; after the acquittal the same request is approved and Cleared', async ({
    page,
    request,
  }) => {
    await ensureActive(request, 'W-01');

    await page.goto('/login');
    await loginAs(page, 'school');
    await schoolRequests(page, 'W-01');

    // Police approves the chargesheet (C-102): W-01 is suspended
    await loginAs(page, 'police');
    await page.locator('[data-case-approve="C-102"]').click();
    await expect(page.locator('[data-police-worker="W-01"]')).toContainText('SUSPENDED');

    // The worker is told so plainly, and Approve is disabled (Decline still works)
    await loginAs(page, 'W-01');
    await expect(page.locator('[data-worker-status="suspended"]')).toBeVisible();
    await workerOpensRequest(page);
    await expect(page.locator('[data-consent-approve]')).toBeDisabled();
    await expect(page.locator('[data-consent-decline]')).toBeEnabled();
    await expect(page.locator('[data-consent-blocked]')).toContainText('suspended');

    // The school only sees the request stay pending: no reason
    await loginAs(page, 'school');
    await expect(
      page.locator('[data-request-row][data-request-worker="W-01"]')
    ).toHaveAttribute('data-request-status', 'pending');
    await expect(page.locator('[data-request-verify]')).toHaveCount(0);
    expect((await page.locator('[data-school-requests]').innerText()).toLowerCase()).not.toContain('suspended');

    // Acquittal (C-103) reinstates: now the worker can approve, and the school gets Cleared
    await loginAs(page, 'police');
    await page.locator('[data-case-approve="C-103"]').click();
    await expect(page.locator('[data-police-worker="W-01"]')).toContainText('ACTIVE');

    await loginAs(page, 'W-01');
    await workerOpensRequest(page);
    await expect(page.locator('[data-consent-approve]')).toBeEnabled();
    await page.locator('[data-consent-approve]').click();
    await expect(page.locator('[data-worker-notice]')).toContainText('Approved');

    await loginAs(page, 'school');
    await schoolVerifies(page, 'W-01');
    await expect(page.locator('[data-request-banner="cleared"]')).toHaveText('Cleared');
    // All three claims were shared this time
    await expect(page.locator('[data-request-shared]')).toContainText('Over 18');
  });

  test('4. Revoke, nightly says Not currently cleared, still not cleared after release, PCC re-issue, new request, Cleared', async ({
    page,
    request,
  }) => {
    await ensureActive(request, 'W-03');

    // W-03 is cleared first, and the school keeps that check
    await page.goto('/login');
    await loginAs(page, 'school');
    await schoolRequests(page, 'W-03');
    await loginAs(page, 'W-03');
    await workerOpensRequest(page);
    await page.locator('[data-consent-approve]').click();
    await expect(page.locator('[data-worker-notice]')).toContainText('Approved');
    await loginAs(page, 'school');
    await schoolVerifies(page, 'W-03');
    await expect(page.locator('[data-request-banner="cleared"]')).toHaveText('Cleared');

    // Conviction (C-104): police approves, W-03 is revoked
    await loginAs(page, 'police');
    await page.locator('[data-case-approve="C-104"]').click();
    await expect(page.locator('[data-police-worker="W-03"]')).toContainText('REVOKED');

    // Nightly check: Not currently cleared, no reason
    await loginAs(page, 'school');
    await page.locator('[data-nightly-check]').click();
    await expect(page.locator('[data-nightly-result="W-03"]')).toHaveText('Not currently cleared');
    expect((await page.locator('[data-school-requests]').innerText()).toLowerCase()).not.toContain('revoked');

    // The worker is told so; after release the police still cannot just issue again
    await loginAs(page, 'W-03');
    await expect(page.locator('[data-worker-status="revoked"]')).toBeVisible();
    await expect(page.locator('[data-worker-status="revoked"]')).toContainText('revoked');

    await loginAs(page, 'police');
    await page.locator('[data-police-issue="W-03"]').click();
    await expect(page.locator('[data-police-notice]')).toContainText('no new clearance can be issued');
    await expect(page.locator('[data-pcc-note="W-03"]')).toContainText(
      'A new credential — revoke is permanent, so the old one stays revoked.'
    );
    // Issue after PCC exists only for a revoked worker
    await expect(page.locator('[data-police-issue-pcc="W-01"]')).toHaveCount(0);

    // Issue after PCC: new credential, with the police role header and a synthetic PCC reference
    const [pccReq] = await Promise.all([
      page.waitForRequest((r) => r.url().endsWith('/credentials/issue-after-pcc') && r.method() === 'POST'),
      page.locator('[data-police-issue-pcc="W-03"]').click(),
    ]);
    expect(pccReq.headers()['x-avita-role']).toBe('police');
    expect(pccReq.postDataJSON()).toMatchObject({
      worker_ref: 'W-03',
      pcc_reference: 'SIM-PCC-W-03/2026',
    });
    await expect(page.locator('[data-police-worker="W-03"]')).toContainText('ACTIVE');
    await expect(page.locator('[data-police-notice]')).toContainText('The old credential stays revoked');

    // The school's kept check is of the OLD credential: still Not currently cleared until a new request
    await loginAs(page, 'school');
    await page.locator('[data-nightly-check]').click();
    await expect(page.locator('[data-nightly-result="W-03"]')).toHaveText('Not currently cleared');

    // New request, approve, verify: Cleared again, and the nightly check follows
    await schoolRequests(page, 'W-03');
    await loginAs(page, 'W-03');
    await expect(page.locator('[data-worker-status="active"]')).toBeVisible();
    await workerOpensRequest(page);
    await page.locator('[data-consent-approve]').click();
    await expect(page.locator('[data-worker-notice]')).toContainText('Approved');

    await loginAs(page, 'school');
    await schoolVerifies(page, 'W-03');
    await expect(page.locator('[data-request-banner="cleared"]')).toHaveText('Cleared');
    await page.locator('[data-nightly-check]').click();
    await expect(page.locator('[data-nightly-result="W-03"]')).toHaveText('Cleared');
  });

  test('5. Role routing: a worker login cannot open the police or school screens', async ({ page }) => {
    await page.goto('/login');
    await loginAs(page, 'W-01');

    await page.goto('/police/dashboard');
    await expect(page).toHaveURL(/\/wallet\/dashboard$/);
    await expect(page.locator('[data-police-worker]')).toHaveCount(0);
    await expect(page.locator('[data-case-approve]')).toHaveCount(0);
    await expect(page.locator('[data-console-tab="police"]')).toHaveCount(0);

    await page.goto('/school/dashboard');
    await expect(page).toHaveURL(/\/wallet\/dashboard$/);
    await expect(page.locator('[data-school-requests]')).toHaveCount(0);

    // The attack demo is open to every logged-in role
    await page.locator('[data-console-tab="attack"]').click();
    await expect(page).toHaveURL(/\/attack\/dashboard$/);

    // After log out nothing opens
    await page.locator('[data-logout]').click();
    await page.goto('/wallet/dashboard');
    await expect(page).toHaveURL(/\/login$/);
  });
});
