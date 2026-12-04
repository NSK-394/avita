import { test, expect } from '@playwright/test';

test.describe('AVITA direct console entry', () => {
  test('redirects the root route directly to the Police console', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveURL(/\/police\/dashboard$/);
    await expect(page.locator('.console')).toBeVisible();
    await expect(page.locator('[data-console-tab="police"]')).toHaveAttribute('aria-selected', 'true');
  });

  test('opens every console view without a session', async ({ page }) => {
    for (const role of ['police', 'wallet', 'school', 'attack']) {
      await page.goto(`/${role}/dashboard`);
      await expect(page.locator('.console')).toBeVisible();
    }
  });
});
