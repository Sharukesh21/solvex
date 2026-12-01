import { test, expect } from '@playwright/test';

test.describe('Solvex PhysicsAI Core User Journeys', () => {
  test('login page renders sign-in form and OAuth options without horizontal overflow', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByText('Sign in to PhysicsAI Platform')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Continue with Google/i })).toBeVisible();

    const hasOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    expect(hasOverflow).toBe(false);
  });
});
