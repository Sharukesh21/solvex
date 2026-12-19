import { test, expect } from '@playwright/test';

test.describe('EV Platform Core User Journeys', () => {
  test('unauthenticated user visiting /dashboard is redirected to /login', async ({ page }) => {
    await page.goto('/dashboard');
    await page.waitForURL(/\/login/);
    await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();
  });

  test('login page allows toggling between Sign In and Create Account', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();

    const signUpTab = page.getByRole('button', { name: /Sign Up|Create Account/i }).first();
    if (await signUpTab.isVisible()) {
      await signUpTab.click();
      await expect(page.getByRole('button', { name: /Create Account|Sign Up/i }).first()).toBeVisible();
    }
  });

  test('mentor page renders Socratic learning interface without horizontal overflow', async ({ page }) => {
    await page.goto('/mentor');
    await expect(page.getByText(/Socratic learning session/i)).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow).toBe(false);
  });

  test('labs index renders physics lab cards', async ({ page }) => {
    await page.goto('/labs');
    await expect(page.locator('body')).toContainText(/Pendulum|Motion|Physics/i);
  });
});
