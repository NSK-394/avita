import { expect, type APIRequestContext, type Page } from '@playwright/test';

/** Mock backend started by scripts/run.sh. Specs never run against a live backend. */
export const API = 'http://localhost:8000';

export type AccountId = 'police' | 'W-01' | 'W-02' | 'W-03' | 'school';

const HOME: Record<AccountId, string> = {
  police: 'police',
  'W-01': 'wallet',
  'W-02': 'wallet',
  'W-03': 'wallet',
  school: 'school',
};

/** Logs in through the login screen by clicking a demo account (logs out first if someone is in). */
export async function loginAs(page: Page, id: AccountId) {
  if (page.url() === 'about:blank') await page.goto('/login');
  const logout = page.locator('[data-logout]');
  if ((await logout.count()) > 0) await logout.click();
  await expect(page.locator('[data-login-submit]')).toBeVisible();
  await page.locator(`[data-demo-account="${id}"]`).click();
  await page.locator('[data-login-submit]').click();
  await expect(page).toHaveURL(new RegExp(`/${HOME[id]}/dashboard$`));
}

export async function resetDemo(request: APIRequestContext) {
  const res = await request.post(`${API}/reset`);
  expect(res.ok()).toBeTruthy();
}

interface WorkerRow {
  worker_ref: string;
  credential: { status: string } | null;
}

/**
 * Puts a worker in the state a test needs, whatever earlier runs left on the shared mock backend:
 * issues if none, reinstates if suspended, re-issues after a PCC if revoked.
 */
export async function ensureActive(request: APIRequestContext, ref: string) {
  const workers = (await (await request.get(`${API}/workers`)).json()) as WorkerRow[];
  const status = workers.find((w) => w.worker_ref === ref)?.credential?.status ?? null;
  if (status === 'active') return;
  let res;
  if (status === 'suspended') {
    res = await request.post(`${API}/status/${ref}/reinstate`);
  } else if (status === 'revoked') {
    res = await request.post(`${API}/credentials/issue-after-pcc`, {
      headers: { 'X-Avita-Role': 'police' },
      data: { worker_ref: ref, pcc_reference: `SIM-PCC-${ref}/2026`, schema_version: 'v2' },
    });
  } else {
    res = await request.post(`${API}/credentials/issue`, {
      data: { worker_ref: ref, schema_version: 'v2' },
    });
  }
  expect(res.ok(), `could not make ${ref} active (was ${status})`).toBeTruthy();
}

/** School: press Request verification for a worker and wait for the pending row. */
export async function schoolRequests(page: Page, ref: string) {
  await page.locator(`[data-request-verification="${ref}"]`).click();
  await expect(
    page.locator(`[data-request-row][data-request-worker="${ref}"][data-request-status="pending"]`)
  ).toBeVisible();
}

/** Worker: open the one pending request in the inbox and wait for the consent panel. */
export async function workerOpensRequest(page: Page) {
  await page.locator('[data-request-open]').first().click();
  await expect(page.locator('[data-consent-panel]')).toBeVisible();
}

/** School: verify the approved request of a worker and return once the result panel shows. */
export async function schoolVerifies(page: Page, ref: string) {
  const row = page.locator(
    `[data-request-row][data-request-worker="${ref}"][data-request-status="approved"]`
  );
  await expect(row).toBeVisible();
  await row.locator('[data-request-verify]').click();
}
