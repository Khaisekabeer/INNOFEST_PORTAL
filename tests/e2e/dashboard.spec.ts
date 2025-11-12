import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const EMAIL = process.env.E2E_EMAIL;
const PASSWORD = process.env.E2E_PASSWORD;

// Only run this spec if creds are provided
(EMAIL && PASSWORD ? test.describe : test.describe.skip)('auth + dashboard flow', () => {
  test('sign in, create team, add member, upload files', async ({ page }) => {
    await page.goto('/auth/sign-in');
    await page.getByLabel('Email').fill(EMAIL!);
    await page.getByLabel('Password').fill(PASSWORD!);
    await page.getByRole('button', {name: /sign in/i}).click();
    await page.waitForURL('**/dashboard');

    // If no team, create one
    const hasCreate = await page.getByRole('button', { name: /Create team/i }).isVisible().catch(() => false);
    if (hasCreate) {
      const teamName = `E2E Team ${Date.now()}`;
      await page.getByPlaceholder('Team name').fill(teamName);
      await page.getByPlaceholder('Short description').fill('E2E created team');
      await page.getByRole('button', { name: /Create team/i }).click();
      await expect(page.getByText('Team details')).toBeVisible();
    }

    // Add member
    await page.getByPlaceholder('Full name').fill('E2E Member');
    await page.getByRole('button', { name: /^Add$/ }).click();
    await expect(page.getByText('E2E Member')).toBeVisible();

    // Upload image (create temp file)
    const tmpDir = path.join(process.cwd(), 'tmp-e2e');
    fs.mkdirSync(tmpDir, { recursive: true });
    const imgPath = path.join(tmpDir, 'sample.png');
    const imgData = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAGigKc7sUjTQAAAABJRU5ErkJggg==',
      'base64'
    ); // 1x1 png
    fs.writeFileSync(imgPath, imgData);
    await page.locator('input[type="file"][accept^="image/"]').setInputFiles(imgPath);

    // Upload PPT (use a tiny PDF for simplicity)
    const pdfPath = path.join(tmpDir, 'sample.pdf');
    fs.writeFileSync(pdfPath, '%PDF-1.4\n%âãÏÓ\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
    await page.locator('input[type="file"][accept*=".pdf"]').setInputFiles(pdfPath);

    await page.waitForTimeout(500); // allow toasts to appear
    await expect(page.getByText(/uploaded/i).first()).toBeVisible();
  });
});
