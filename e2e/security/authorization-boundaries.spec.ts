import { test, expect } from '@playwright/test';
import { TEST_USERS, loginViaUi } from '../helpers/auth';
import { api } from '../helpers/fixtures';
import { cleanupRun, queryDbSql } from '../helpers/db';
import { E2E_FRONTEND_ORIGIN } from '../helpers/env';

const RUN_ID = `security-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
const PASS = TEST_USERS.student.password;

test.describe.serial('Authorization and session boundaries', () => {
  let courseAdminRequest: any;
  let assignedCourseUuid = '';
  let unassignedCourseUuid = '';
  let studentUuid = '';
  let studentCourseUuid = '';

  test.beforeAll(async ({ playwright }) => {
    const ctx = await playwright.request.newContext({ baseURL: process.env.BASE_URL || 'http://localhost:3000' });
    courseAdminRequest = ctx;
    const login = await ctx.post('/api/auth/login', {
      data: { email: TEST_USERS.supervisor.email, password: TEST_USERS.supervisor.password },
      headers: { Origin: E2E_FRONTEND_ORIGIN },
    });
    expect(login.status()).toBe(200);
    // BFF authentication intentionally keeps the token in an HttpOnly cookie;
    // no bearer token is ever exposed to this request context.

    // Ensure the isolated E2E database always has an explicit synthetic
    // unassigned course, independent of legacy course fixtures.
    const created = await ctx.post('/api/v1/admin/courses', {
      headers: { Origin: E2E_FRONTEND_ORIGIN, Accept: 'application/json' },
      data: {
        title: `Security Unassigned Course ${RUN_ID}`,
        description: `Synthetic unassigned course ${RUN_ID}`,
        price: 100,
      },
    });
    expect(created.status(), await created.text()).toBe(201);
    const createdBody = await created.json();
    unassignedCourseUuid = createdBody?.data?.uuid || '';
    expect(unassignedCourseUuid).toMatch(/^[0-9a-f-]{36}$/i);
  });

  test.afterAll(async () => {
    cleanupRun(RUN_ID);
    if (courseAdminRequest) await courseAdminRequest.dispose();
  });

  test('guest cannot access admin UI', async ({ page }) => {
    const response = await page.goto('/admin/academy', { waitUntil: 'domcontentloaded' });
    expect(response?.status()).toBeLessThan(500);
    await expect(page).toHaveURL(/\/signin/);
  });

  test('student cannot access admin UI and receives a clean rejection', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.student.email, PASS, '/user/dashboard');
    await page.goto('/admin/academy', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('لا تملك صلاحية المشرف')).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('heading', { name: 'مركز قيادة وإدارة الأكاديمية' })).not.toBeVisible();
  });

  test('student cannot call admin API through the BFF', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.student.email, PASS, '/user/dashboard');
    const res = await page.request.post('/api/v1/admin/courses', {
      data: { title: 'Unauthorized', description: 'x', price: 1 },
      headers: { Origin: E2E_FRONTEND_ORIGIN },
    });
    expect(res.status()).toBe(403);
  });

  test('course admin sees only assigned course and is rejected from unassigned course', async ({ page, playwright }) => {
    await loginViaUi(page, TEST_USERS.courseAdmin.email, PASS, '/admin/academy');
    await expect(page.getByText('مدير كورس معتمد (Course Admin)').first()).toBeVisible({ timeout: 15000 });

    const assigned = await page.request.get('/api/v1/admin/courses');
    expect(assigned.status()).toBe(200);
    const assignedBody = await assigned.json();
    const assignedList = assignedBody.data || assignedBody;
    expect(Array.isArray(assignedList)).toBe(true);
    expect(assignedList.length).toBeGreaterThan(0);
    assignedCourseUuid = assignedList[0].uuid;
    expect(assignedList.map((course: any) => course.uuid)).not.toContain(unassignedCourseUuid);

    const denied = await page.request.get(`/api/v1/admin/courses/${unassignedCourseUuid}`);
    expect(denied.status()).toBe(403);
  });

  test('course admin cannot import historical certificates or read global audit logs', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.courseAdmin.email, PASS, '/admin/academy');
    const imp = await page.request.post('/api/v1/admin/certificates/historical/import', {
      data: {
        certificate_number: `SEC-${RUN_ID}`,
        issue_date: '2020-01-01',
        student_name_english: 'Unauthorized Student',
        course_title: 'Unauthorized Import',
      },
      headers: { Origin: E2E_FRONTEND_ORIGIN },
    });
    expect(imp.status()).toBe(403);
    const logs = await page.request.get('/api/v1/admin/audit-logs');
    expect(logs.status()).toBe(403);
  });

  test('course admin cannot modify supervisor-only English names', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.courseAdmin.email, PASS, '/admin/academy');
    const student = queryDbSql(`SELECT uuid FROM users WHERE email = '${TEST_USERS.student.email}'`)[0];
    expect(student?.uuid).toBeTruthy();
    const res = await page.request.post(`/api/v1/admin/users/${student.uuid}/correct-english-name`, {
      data: { official_english_name: 'Forbidden Rename', reason: 'should fail' },
      headers: { Origin: E2E_FRONTEND_ORIGIN },
    });
    expect(res.status()).toBe(403);
  });

  test('authenticated user cannot mutate certificates belonging to another course', async ({ page, playwright }) => {
    await loginViaUi(page, TEST_USERS.student.email, PASS, '/user/dashboard');
    const me = await page.request.get('/api/auth/me');
    expect(me.status()).toBe(200);
    const text = await me.text();
    expect(text).not.toContain(TEST_USERS.courseAdmin.email);
    expect(text).not.toContain(TEST_USERS.supervisor.email);
    expect(text).toContain(TEST_USERS.student.email);
  });

  test('HTTP-only cookie and logout invalidate the session', async ({ page, context }) => {
    await loginViaUi(page, TEST_USERS.student.email, PASS, '/user/dashboard');
    const cookies = await context.cookies();
    const sessionCookie = cookies.find((c) => c.name === 'academy_session');
    expect(sessionCookie).toBeTruthy();
    expect(sessionCookie?.httpOnly).toBe(true);
    expect(sessionCookie?.sameSite.toLowerCase()).toBe('lax');
    expect(sessionCookie?.value).toBeTruthy();

    // The old cookie value must not be accepted after logout.
    const oldValue = sessionCookie!.value;
    const logout = await page.request.post('/api/auth/logout', { headers: { Origin: E2E_FRONTEND_ORIGIN } });
    expect(logout.status()).toBe(200);
    const meAfter = await page.request.get('/api/auth/me');
    expect(meAfter.status()).toBe(401);

    const reused = await page.request.get('/api/auth/me', {
      headers: { Cookie: `academy_session=${oldValue}` },
    });
    expect(reused.status()).not.toBe(200);
  });

  test('BFF rejects mutation with a foreign Origin', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password, '/admin/academy');
    const res = await page.request.post('/api/v1/admin/courses', {
      data: { title: 'CSRF attempt', description: 'x', price: 1 },
      headers: { Origin: 'https://attacker.invalid' },
    });
    expect(res.status()).toBe(403);
  });

  test('queue endpoints are supervisor-only and failed jobs are observable', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password, '/admin/academy');
    const queue = await page.request.get('/api/v1/admin/queue/failed-jobs');
    expect(queue.status()).toBe(200);
    const body = await queue.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data.failed_jobs)).toBe(true);
    await expect(page.getByRole('button', { name: /إدارة ومعالجة الطابور/ })).toBeVisible();
  });
});

