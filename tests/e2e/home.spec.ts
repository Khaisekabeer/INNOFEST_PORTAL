import { test, expect } from '@playwright/test';

test('home loads and shows hero + teams section', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Innofest 2025/i })).toBeVisible();
  await expect(page.getByText(/Registered teams/i)).toBeVisible();
});
