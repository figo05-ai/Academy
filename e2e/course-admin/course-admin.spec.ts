import { test, expect } from '@playwright/test';
import { TEST_USERS, loginViaUi } from '../helpers/auth';
import { scalar } from '../helpers/db';

test.describe('Course Admin Role & Permissions E2E', () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
  });

  test('Course Admin should see scoped dashboard banner identifying Course Admin role', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.courseAdmin.email, TEST_USERS.courseAdmin.password, '/admin/academy');
    await expect(page).toHaveURL(/\/admin\/academy/);

    // Should indicate Course Admin scope, not Global Supervisor
    await expect(page.locator('text=مدير كورس معتمد (Course Admin)').first()).toBeVisible({ timeout: 10000 });
  });

  test('Course Admin should have access to assigned course and its rounds', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.courseAdmin.email, TEST_USERS.courseAdmin.password, '/admin/academy');

    // Assigned Course 1 (photoshop+ ai course)
    const assignedCourseUuid = '97f4d1ce-6e1f-4526-9bdf-0a3500ec2150';
    const response = await page.request.get(`/api/v1/admin/courses/${assignedCourseUuid}`, {
      headers: { 'Origin': 'http://localhost:3000' },
    });

    expect(response.status()).toBe(200);
    const data = await response.json();
    expect(data.data.title).toContain('photoshop');
  });

  test('Course Admin should be forbidden from unassigned course management', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.courseAdmin.email, TEST_USERS.courseAdmin.password);

    // Unassigned Course 2 (UUID: 02d3e8e4-06ec-4b7f-9a4d-bac2e907b302)
    const unassignedCourseUuid = '02d3e8e4-06ec-4b7f-9a4d-bac2e907b302';
    const response = await page.request.get(`/api/v1/admin/courses/${unassignedCourseUuid}`, {
      headers: { 'Origin': 'http://localhost:3000' },
    });

    expect(response.status()).toBe(403);
  });

  test('Course Admin should be forbidden from modifying supervisor global settings', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.courseAdmin.email, TEST_USERS.courseAdmin.password);

    // Attempting to override student English name (strictly reserved for Global Supervisor)
    const studentUuid = scalar(`SELECT uuid FROM users WHERE email = '${TEST_USERS.student.email}'`)!;
    const response = await page.request.post(`/api/v1/admin/users/${studentUuid}/correct-english-name`, {
      data: {
        official_english_name: 'Supervisor Only Name Change',
      },
      headers: { 'Origin': 'http://localhost:3000' },
    });

    expect(response.status()).toBe(403);
  });

  test('Course Admin cannot access global system logs', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.courseAdmin.email, TEST_USERS.courseAdmin.password);

    const response = await page.request.get('/api/v1/admin/audit-logs', {
      headers: { 'Origin': 'http://localhost:3000' },
    });

    expect(response.status()).toBe(403);
  });
});
