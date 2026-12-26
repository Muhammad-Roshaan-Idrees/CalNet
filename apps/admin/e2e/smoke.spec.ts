import { expect, test } from '@playwright/test';

test('sign-in page renders cleanly with no console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto('/');
  await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible();
  expect(errors).toEqual([]);
});

test('unauthenticated deep route redirects back to sign-in', async ({ page }) => {
  await page.goto('/foods');
  await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible();
});