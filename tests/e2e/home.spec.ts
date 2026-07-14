import { test, expect } from '@playwright/test';

test.describe('Home page', () => {
  test('redirects root to default locale', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/en/);
  });

  test('renders the home page', async ({ page }) => {
    await page.goto('/en');
    await expect(page.getByText('Welcome to Platform UI')).toBeVisible();
  });

  test('navigates to dashboard', async ({ page }) => {
    await page.goto('/en');
    await page.getByRole('link', { name: 'Dashboard' }).first().click();
    await expect(page).toHaveURL(/\/en\/dashboard/);
  });

  test('switches locale to German', async ({ page }) => {
    await page.goto('/en');
    await page.getByRole('button', { name: 'Language' }).click();
    await expect(page).toHaveURL(/\/de/);
    await expect(page.getByText('Willkommen bei Platform UI')).toBeVisible();
  });
});
