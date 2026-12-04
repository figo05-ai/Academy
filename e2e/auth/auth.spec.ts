import { test, expect } from '@playwright/test';
import { TEST_USERS, loginViaUi, logoutViaUi } from '../helpers/auth';

test.describe('Authentication & Session E2E', () => {
  test('Supervisor should log in and reach admin overview', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password, '/admin/academy');
    await expect(page).toHaveURL(/\/admin\/academy/);
    await expect(page.locator('h1').filter({ hasText: 'مركز قيادة وإدارة الأكاديمية' })).toBeVisible({ timeout: 10000 });
  });

  test('Student should log in and reach student dashboard', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password, '/user/dashboard');
    await expect(page).toHaveURL(/\/user\/dashboard/);
    await expect(page.locator('h1').filter({ hasText: 'لوحة المتابعة الأكاديمية' })).toBeVisible({ timeout: 10000 });
  });

  test('Invalid credentials should show error message and not navigate', async ({ page }) => {
    await page.goto('/signin');
    await page.fill('input[type="email"]', 'wrong@academy.test');
    await page.fill('input[type="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');

    const errorAlert = page.locator('.alert.alert-danger');
    await expect(errorAlert).toBeVisible({ timeout: 10000 });
    await expect(errorAlert).toContainText('البريد الإلكتروني أو كلمة المرور غير صحيحة');
    await expect(page).toHaveURL(/\/signin/);
  });

  test('Logout should invalidate session and redirect', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password, '/user/dashboard');
    await logoutViaUi(page);
    await expect(page).toHaveURL(/\/signin/);

    // Attempting to visit user dashboard now should redirect back to /signin
    await page.goto('/user/dashboard');
    await expect(page).toHaveURL(/\/signin/);
  });
});
