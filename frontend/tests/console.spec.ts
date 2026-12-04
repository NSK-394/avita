import { test, expect, type Page } from '@playwright/test';
import { resolve } from 'node:path';
import { loginAs, schoolRequests, schoolVerifies, workerOpensRequest, type AccountId } from './helpers';

const ARTIFACT_DIR = resolve(process.cwd(), 'test-results');

async function enterConsole(page: Page, account: AccountId) {
  await page.goto('/login');
  await loginAs(page, account);
}

/** Police screen: make sure a worker holds an active clearance, whatever an earlier run left behind. */
async function policeEnsureActive(page: Page, ref: string) {
  const row = page.locator(`[data-police-worker="${ref}"]`);
  await expect(row).toBeVisible();
  const text = await row.innerText();
  if (text.includes('ACTIVE')) return;
  if (text.includes('SUSPENDED')) {
    await page.locator(`[data-police-reinstate="${ref}"]`).click();
  } else {
    await page.locator(`[data-police-issue="${ref}"]`).click();
  }
  await expect(row).toContainText('ACTIVE');
}

test.describe.serial('AVITA Backend Integration (Mock Mode)', () => {
  test.beforeAll(async ({ request }) => {
    await request.post('http://localhost:8000/reset');
  });

  test('1. Police: loads workers, issues credentials, approves cases, handles 409 refusals cleanly', async ({ page }) => {
    await enterConsole(page, 'police');

    // Workers W-01, W-02, W-03 load from GET /workers
    await expect(page.locator('[data-police-worker="W-01"]')).toBeVisible();
    await expect(page.locator('[data-police-worker="W-02"]')).toBeVisible();
    await expect(page.locator('[data-police-worker="W-03"]')).toBeVisible();

    // Issue credentials for W-01 and W-02 (W-03 stays unissued or issued for case test)
    await policeEnsureActive(page, 'W-01');
    await policeEnsureActive(page, 'W-02');

    // Approve C-101 (FIR -> 409 FLAG_ONLY) shows calm refusal message
    await page.locator('[data-case-approve="C-101"]').click();
    await expect(page.locator('[data-police-notice]')).toContainText('FIR only flags the worker');

    // Approve C-102 (suspend W-01) -> W-01 becomes SUSPENDED
    await page.locator('[data-case-approve="C-102"]').click();
    await expect(page.locator('[data-police-worker="W-01"]')).toContainText('SUSPENDED');

    // Approve C-103 (reinstate W-01) -> W-01 becomes ACTIVE again
    await page.locator('[data-case-approve="C-103"]').click();
    await expect(page.locator('[data-police-worker="W-01"]')).toContainText('ACTIVE');
  });

  test('2. Worker: no gate flow; tick boxes send ONLY ticked claims in POST /requests/{id}/approve; photo withheld = Not currently cleared', async ({ page }) => {
    // School asks W-02 through a request
    await enterConsole(page, 'school');
    await schoolRequests(page, 'W-02');

    await loginAs(page, 'W-02');

    // The wallet has no gate flow any more: no present button, no share card, no school selector
    await expect(page.locator('[data-present-submit]')).toHaveCount(0);
    await expect(page.locator('[data-disclose]')).toHaveCount(0);
    await expect(page.locator('#k-present-audience')).toHaveCount(0);
    const walletText = await page.locator('.k-worker-wrap').innerText();
    expect(walletText).not.toContain('Present at the gate');
    expect(walletText).not.toContain('Present to');
    await expect(page.locator('.k-qr-caption')).toContainText('Schools ask for your clearance through a request below');

    // Untick Photo only: the approve request carries exactly the other two
    await workerOpensRequest(page);
    await page.locator('[data-consent-claim="photo_sha256"]').uncheck();
    await expect(page.locator('[data-consent-claim="role_scope"]')).toBeChecked();
    await expect(page.locator('[data-consent-claim="age_18_plus"]')).toBeChecked();

    // Capture Worker screenshots at 390x844 and 1440x900
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: resolve(ARTIFACT_DIR, 'worker-390x844.png'), fullPage: true });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({ path: resolve(ARTIFACT_DIR, 'worker-1440x900.png'), fullPage: true });

    const [approveReq] = await Promise.all([
      page.waitForRequest((r) => /\/requests\/\d+\/approve$/.test(r.url()) && r.method() === 'POST'),
      page.locator('[data-consent-approve]').click(),
    ]);
    expect(approveReq.postDataJSON()).toEqual({
      worker_ref: 'W-02',
      disclose: ['role_scope', 'age_18_plus'],
    });
    await expect(page.locator('[data-worker-notice]')).toContainText('Approved');

    // School: the school requires the photo, so the check does not clear, and gives no reason
    await loginAs(page, 'school');
    await schoolVerifies(page, 'W-02');
    await expect(page.locator('[data-request-banner="not_cleared"]')).toHaveText('Not currently cleared');
    await expect(page.locator('[data-request-banner="cleared"]')).toHaveCount(0);
    await expect(page.locator('[data-request-shared]')).toContainText('Nothing was kept');
  });

  test('3. School: request + verify shows Cleared and disclosed fields; suspended shows Not currently cleared with no reason', async ({ page }) => {
    await enterConsole(page, 'school');

    // No gate check on the school screen any more
    await expect(page.locator('[data-gate-check]')).toHaveCount(0);
    await expect(page.locator('[data-school-verify]')).toHaveCount(0);
    await expect(page.locator('[data-school-challenge]')).toHaveCount(0);

    // Request -> log in as the worker -> Approve with everything ticked -> log in as the school -> Verify
    await schoolRequests(page, 'W-01');

    await loginAs(page, 'W-01');
    await workerOpensRequest(page);
    const [approveReq] = await Promise.all([
      page.waitForRequest((r) => /\/requests\/\d+\/approve$/.test(r.url()) && r.method() === 'POST'),
      page.locator('[data-consent-approve]').click(),
    ]);
    expect(approveReq.postDataJSON().disclose).toEqual(['role_scope', 'age_18_plus', 'photo_sha256']);
    await expect(page.locator('[data-worker-notice]')).toContainText('Approved');

    await loginAs(page, 'school');
    await schoolVerifies(page, 'W-01');

    await expect(page.locator('[data-request-banner="cleared"]')).toHaveText('Cleared');
    await expect(page.locator('[data-request-shared]')).toContainText('Over 18');

    // Capture School CLEARED screenshots at 390x844 and 1440x900
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: resolve(ARTIFACT_DIR, 'school-390x844.png'), fullPage: true });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({ path: resolve(ARTIFACT_DIR, 'school-1440x900.png'), fullPage: true });

    // Police suspends W-01 -> School nightly check shows NOT CURRENTLY CLEARED with NO reason
    await loginAs(page, 'police');
    await page.locator('[data-police-suspend="W-01"]').click();
    await expect(page.locator('[data-police-worker="W-01"]')).toContainText('SUSPENDED');

    await loginAs(page, 'school');
    await page.locator('[data-nightly-check]').click();
    await expect(page.locator('[data-nightly-result="W-01"]')).toHaveText('Not currently cleared');
    const schoolText = await page.locator('.k-school-wrap').innerText();
    expect(schoolText.toLowerCase()).not.toContain('suspended');
    expect(schoolText.toLowerCase()).not.toContain('revoked');
    expect(schoolText.toLowerCase()).not.toContain('expired');

    // Reinstate W-01 back to active so subsequent attack tests have clean active state
    await loginAs(page, 'police');
    await page.locator('[data-police-reinstate="W-01"]').click();
    await expect(page.locator('[data-police-worker="W-01"]')).toContainText('ACTIVE');
  });

  test('4. Attack panel & Sethu call strip: all 5 attacks reject with backend reasons; Clear empties calls', async ({ page }) => {
    await enterConsole(page, 'school');
    await page.locator('[data-console-tab="attack"]').click();

    await page.locator('[data-run-all-five]').click();
    await expect(page.locator('.k-counter-pill')).toContainText('5 of 5 attacks stopped', {
      timeout: 20_000,
    });
    await expect(page.locator('[data-attack-name="edited-claim"]')).toContainText('sethu:signature');
    await expect(page.locator('[data-attack-name="edited-claim"]')).toContainText('sethu:schema_match');
    await expect(page.locator('[data-attack-name="edited-claim"]')).toContainText('sethu:holder_binding');

    // Sethu strip has calls and Clear empties it
    await expect(page.locator('.k-sethu-desktop .k-sethu-row').first()).toBeVisible();
    await page.locator('[data-clear-calls]').click();
    await page.locator('[data-confirm-clear-calls]').click();
    await expect(page.locator('.k-sethu-desktop .k-sethu-empty')).toBeVisible();
  });

  test('5. Slow path: delayed backend shows spinner, disables buttons, blocks double-fire, never retries', async ({ page }) => {
    await enterConsole(page, 'police');

    let issueCalls = 0;
    await page.route('**/credentials/issue', async (route) => {
      issueCalls++;
      await new Promise((r) => setTimeout(r, 900));
      await route.continue();
    });

    const btn = page.locator('[data-police-issue="W-03"]');
    await btn.click();
    // A worker who already holds a clearance gets the Re-issue confirmation first
    const confirmReissue = page.locator('[data-police-confirm-reissue]');
    if (await confirmReissue.isVisible()) await confirmReissue.click();
    await expect(btn).toBeDisabled();
    await expect(btn.locator('.k-spin')).toBeVisible();
    // Try clicking again while disabled
    await btn.click({ force: true });
    await expect(btn).toBeEnabled({ timeout: 5000 });
    expect(issueCalls).toBe(1);
  });

  test('6. Offline backend: shows Backend not reachable, never a false result', async ({ page }) => {
    await enterConsole(page, 'school');

    await page.route('http://localhost:8000/**', (route) => route.abort('connectionrefused'));
    await page.locator('[data-nightly-check]').click();
    await expect(page.locator('.k-school-error-card')).toContainText('Backend not reachable');
    await expect(page.locator('[data-request-banner="not_cleared"]')).toHaveCount(0);
  });

  test('7. Revoke + 409 CONFLICT refusal on reinstate after revoke', async ({ page }) => {
    await enterConsole(page, 'police');

    // Issue W-03 then revoke W-03 if not already revoked, then try Reinstate -> 409 CONFLICT message
    const w3Text = await page.locator('[data-police-worker="W-03"]').innerText();
    if (!w3Text.includes('REVOKED')) {
      if (!w3Text.includes('ACTIVE')) {
        await page.locator('[data-police-issue="W-03"]').click();
        await expect(page.locator('[data-police-worker="W-03"]')).toContainText('ACTIVE');
      }
      await page.locator('[data-police-revoke="W-03"]').click();
      await page.locator('[data-police-confirm-revoke]').click();
      await expect(page.locator('[data-police-worker="W-03"]')).toContainText('REVOKED');
    }

    await page.locator('[data-police-reinstate="W-03"]').click();
    await expect(page.locator('[data-police-notice]')).toContainText('revoked credential cannot be reinstated');
  });
});
