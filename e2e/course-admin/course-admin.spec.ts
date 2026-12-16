import { test, expect } from '@playwright/test';
import { TEST_USERS, loginViaUi } from '../helpers/auth';
import { cleanupRun, scalar } from '../helpers/db';
import { E2E_FRONTEND_ORIGIN } from '../helpers/env';

const RUN_ID = `course-admin-spec-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;

test.describe('Course Admin Role & Permissions E2E', () => {
  let unassignedCourseUuid = '';
  let supervisorContext: import('@playwright/test').APIRequestContext | null = null;

  test.beforeAll(async ({ playwright }) => {
    supervisorContext = await playwright.request.newContext({
      baseURL: process.env.BASE_URL || 'http://localhost:3000',
    });
    const login = await supervisorContext.post('/api/auth/login', {
      data: { email: TEST_USERS.supervisor.email, password: TEST_USERS.supervisor.password },
      headers: { Origin: E2E_FRONTEND_ORIGIN, Accept: 'application/json' },
    });
    expect(login.status()).toBe(200);

    const created = await supervisorContext.post('/api/v1/admin/courses', {
      data: {
        title: `Course Admin Unassigned Fixture ${RUN_ID}`,
        description: `Synthetic unassigned course ${RUN_ID}`,
        price: 100,
      },
      headers: { Origin: E2E_FRONTEND_ORIGIN, Accept: 'application/json' },
    });
    expect(created.status(), await created.text()).toBe(201);
    unassignedCourseUuid = (await created.json())?.data?.uuid || '';
    expect(unassignedCourseUuid).toMatch(/^[0-9a-f-]{36}$/i);
  });

  test.afterAll(async () => {
    cleanupRun(RUN_ID);
    if (supervisorContext) await supervisorContext.dispose();
  });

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

    const response = await page.request.get(`/api/v1/admin/courses/${unassignedCourseUuid}`, {
      headers: { 'Origin': E2E_FRONTEND_ORIGIN },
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
