import { test, expect, request as playwrightRequest } from '@playwright/test';
import { TEST_USERS, loginViaUi } from '../helpers/auth';
import { queryDbSql, scalar } from '../helpers/db';

test.describe.serial('Session expiration and reauthentication', () => {
  test('expired browser token is rejected by BFF and protected pages redirect', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password, '/user/dashboard');
    const cookies = await page.context().cookies();
    const session = cookies.find((c) => c.name === 'academy_session');
    expect(session).toBeTruthy();
    expect(session?.httpOnly).toBe(true);
    expect(session?.sameSite.toLowerCase()).toBe('lax');

    const meBefore = await page.request.get('/api/auth/me');
    expect(meBefore.status()).toBe(200);
    const dashboardBefore = await page.request.get('/api/v1/student/dashboard');
    expect(dashboardBefore.status()).toBe(200);

    // Expire only the synthetic session's token by exact user ownership.
    const expired = scalar(`UPDATE personal_access_tokens SET expires_at = UTC_TIMESTAMP() - INTERVAL 1 MINUTE WHERE tokenable_id=(SELECT id FROM users WHERE email='${TEST_USERS.student.email}') ORDER BY id DESC LIMIT 1; SELECT ROW_COUNT();`);
    expect(Number(expired)).toBeGreaterThan(0);

    const meAfter = await page.request.get('/api/auth/me');
    expect(meAfter.status()).toBe(401);
    const apiAfter = await page.request.get('/api/v1/student/dashboard');
    expect(apiAfter.status()).toBe(401);

    await page.goto('/user/dashboard', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/signin/, { timeout: 15000 });

    // A fresh login must recover access.
    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password, '/user/dashboard');
    await expect(page.getByRole('heading', { name: 'لوحة المتابعة الأكاديمية' })).toBeVisible({ timeout: 15000 });
    const fresh = await page.request.get('/api/auth/me');
    expect(fresh.status()).toBe(200);
    expect((await fresh.json()).user.email).toBe(TEST_USERS.student.email);
  });

  test('expired cookie value cannot restore an authenticated session', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password, '/user/dashboard');
    const cookies = await page.context().cookies();
    const session = cookies.find((c) => c.name === 'academy_session');
    expect(session).toBeTruthy();

    const userRow = queryDbSql(`SELECT id FROM users WHERE email='${TEST_USERS.student.email}'`)[0];
    expect(userRow?.id).toBeTruthy();
    // This scoped update intentionally expires the newest token for this synthetic user only.
    const updated = scalar(`UPDATE personal_access_tokens SET expires_at = UTC_TIMESTAMP() - INTERVAL 1 MINUTE WHERE tokenable_id=${userRow.id} ORDER BY id DESC LIMIT 1; SELECT ROW_COUNT();`);
    expect(Number(updated)).toBeGreaterThan(0);

    const anon = await playwrightRequest.newContext({ baseURL: 'http://localhost:3000', extraHTTPHeaders: { Cookie: `academy_session=${session!.value}` } });
    try {
      const me = await anon.get('/api/auth/me');
      expect(me.status()).toBe(401);
    } finally {
      await anon.dispose();
    }
  });

  test('supervisor and course admin permissions remain correct after reauthentication', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password, '/admin/academy');
    await expect(page.getByText('مشرف عام (Global Supervisor)').first()).toBeVisible({ timeout: 15000 });
    const supervisorCourses = await page.request.get('/api/v1/admin/courses');
    expect(supervisorCourses.status()).toBe(200);

    await loginViaUi(page, TEST_USERS.courseAdmin.email, TEST_USERS.courseAdmin.password, '/admin/academy');
    await expect(page.getByText('مدير كورس معتمد (Course Admin)').first()).toBeVisible({ timeout: 15000 });
    const assigned = await page.request.get('/api/v1/admin/courses');
    expect(assigned.status()).toBe(200);
    const assignedBody = await assigned.json();
    expect(Array.isArray(assignedBody.data)).toBe(true);
    const adminUsers = await page.request.get('/api/v1/admin/users');
    expect(adminUsers.status()).toBe(403);
  });
});

