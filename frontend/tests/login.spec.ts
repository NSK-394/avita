import { test, expect } from '@playwright/test';
import { loginAs, type AccountId } from './helpers';

const STRIP = 'SIMULATED police unit, synthetic data';

const SCREENS: Record<'police' | 'worker' | 'school', { account: AccountId; own: string }> = {
  police: { account: 'police', own: 'police' },
  worker: { account: 'W-01', own: 'wallet' },
  school: { account: 'school', own: 'school' },
};

test.describe('AVITA fake login and role routing', () => {
  test('the root route is the login screen, with the demo accounts and their credentials on screen', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.locator('.k-notice-strip')).toContainText(STRIP);
    await expect(page.locator('[data-login-submit]')).toBeDisabled();

    for (const id of ['police', 'W-01', 'W-02', 'W-03', 'school']) {
      await expect(page.locator(`[data-demo-account="${id}"]`)).toBeVisible();
    }
    await expect(page.locator('[data-demo-account="police"]')).toContainText('Police reviewer');
    await expect(page.locator('[data-demo-account="police"]')).toContainText('police.reviewer / demo');
    await expect(page.locator('[data-demo-account="W-02"]')).toContainText('W-02 / demo');
    await expect(page.locator('[data-demo-account="school"]')).toContainText('Greenfield Public School');
  });

  test('clicking an account fills the form (password as dots); Log in opens that role, Log out clears it', async ({ page }) => {
    await page.goto('/login');
    await page.locator('[data-demo-account="W-02"]').click();

    await expect(page.locator('[data-login-username]')).toHaveValue('W-02');
    await expect(page.locator('[data-login-password]')).toHaveAttribute('type', 'password');
    await expect(page.locator('[data-login-password]')).toHaveValue('demo');

    await page.locator('[data-login-submit]').click();
    await expect(page).toHaveURL(/\/wallet\/dashboard$/);
    await expect(page.locator('[data-account-chip]')).toContainText('Worker W-02');
    await expect(page.locator('[data-worker-ref="W-02"]')).toBeVisible();

    // Role and ref only, nothing else
    const stored = await page.evaluate(() => sessionStorage.getItem('avita-demo-session'));
    expect(JSON.parse(stored!)).toEqual({ role: 'worker', ref: 'W-02' });

    await page.locator('[data-logout]').click();
    await expect(page).toHaveURL(/\/login$/);
    expect(await page.evaluate(() => sessionStorage.getItem('avita-demo-session'))).toBeNull();
  });

  test('an unknown username cannot log in', async ({ page }) => {
    await page.goto('/login');
    await page.locator('[data-login-username]').fill('nobody');
    await page.locator('[data-login-password]').fill('demo');
    await expect(page.locator('[data-login-submit]')).toBeDisabled();
  });

  test('without a session every console route goes to the login screen', async ({ page }) => {
    for (const route of ['police', 'wallet', 'school', 'attack']) {
      await page.goto(`/${route}/dashboard`);
      await expect(page).toHaveURL(/\/login$/);
      await expect(page.locator('.k-login-card')).toBeVisible();
    }
  });

  for (const [role, { account, own }] of Object.entries(SCREENS)) {
    test(`${role}: opens its own screen and the attack demo, and is sent home from the other roles' screens`, async ({ page }) => {
      await page.goto('/login');
      await loginAs(page, account);

      // Every screen keeps the strip, Reset demo and the Sethu calls panel
      await expect(page.locator('.console')).toBeVisible();
      await expect(page.locator('.k-notice-strip')).toContainText(STRIP);
      await expect(page.locator('[data-reset-demo]')).toBeVisible();
      await expect(page.locator('.k-sethu-desktop')).toBeVisible();
      await expect(page.locator('[data-console-tab]')).toHaveCount(2);

      for (const other of ['police', 'wallet', 'school']) {
        if (other === own) continue;
        await page.goto(`/${other}/dashboard`);
        await expect(page).toHaveURL(new RegExp(`/${own}/dashboard$`));
      }

      await page.goto('/attack/dashboard');
      await expect(page).toHaveURL(/\/attack\/dashboard$/);
      await expect(page.locator('.k-attack-head h1')).toContainText('Try to break Avita');
      await expect(page.locator('.k-notice-strip')).toContainText(STRIP);
    });
  }
});
