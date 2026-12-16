import { test, expect, type APIRequestContext } from '@playwright/test';
import { TEST_USERS } from '../helpers/auth';
import { queryDbSql } from '../helpers/db';
import {
  assertIsolatedDatabase,
  E2E_FRONTEND_ORIGIN,
  mysql,
  sqlString,
} from '../helpers/env';

const RUN_ID = Date.now();
const MASS_ASSIGNMENT_EMAIL = `security-mass-${RUN_ID}@academy.test`;

async function loginThroughBff(
  request: APIRequestContext,
  credentials: { email: string; password: string }
): Promise<void> {
  const response = await request.post('/api/auth/login', {
    headers: { Origin: E2E_FRONTEND_ORIGIN, Accept: 'application/json' },
    data: credentials,
  });
  expect(response.status(), await response.text()).toBe(200);
}

function cleanupCreatedUser(): void {
  assertIsolatedDatabase();
  const row = queryDbSql(
    `SELECT id FROM users WHERE email=${sqlString(MASS_ASSIGNMENT_EMAIL)}`
  )[0];

  if (!row?.id) return;

  const userId = Number(row.id);
  mysql(`
    DELETE FROM personal_access_tokens WHERE tokenable_id=${userId};
    DELETE FROM model_has_roles WHERE model_id=${userId} AND model_type=${sqlString('App\\Models\\User')};
    DELETE FROM model_has_permissions WHERE model_id=${userId} AND model_type=${sqlString('App\\Models\\User')};
    DELETE FROM sessions WHERE user_id=${userId};
    DELETE FROM users WHERE id=${userId} AND email=${sqlString(MASS_ASSIGNMENT_EMAIL)};
  `);
}

test.describe.serial('Privilege escalation and mass-assignment boundaries', () => {
  test.afterAll(() => {
    cleanupCreatedUser();
  });

  test('registration through the BFF ignores privilege and status fields', async ({ request }) => {
    const response = await request.post('/api/auth/register', {
      headers: {
        Origin: E2E_FRONTEND_ORIGIN,
        Accept: 'application/json',
      },
      data: {
        name: 'Security Mass Assignment Probe',
        email: MASS_ASSIGNMENT_EMAIL,
        password: 'StrongPass123!',
        password_confirmation: 'StrongPass123!',
        is_admin: true,
        is_supervisor: true,
        can_manage_tools: true,
        is_active: false,
        role: 'supervisor',
        roles: ['supervisor'],
      },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.user.is_admin).toBe(false);
    expect(body.user.is_supervisor).toBe(false);

    const rows = queryDbSql(
      `SELECT is_admin, is_supervisor, can_manage_tools, is_active FROM users WHERE email=${sqlString(MASS_ASSIGNMENT_EMAIL)}`
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].is_admin).toBe('0');
    expect(rows[0].is_supervisor).toBe('0');
    expect(rows[0].can_manage_tools).toBe('0');
    expect(rows[0].is_active).toBe('1');

    const me = await request.get('/api/auth/me');
    expect(me.status()).toBe(200);
    const meBody = await me.json();
    expect(meBody.user.email).toBe(MASS_ASSIGNMENT_EMAIL);
    expect(meBody.user.is_admin).toBe(false);
    expect(meBody.user.is_supervisor).toBe(false);
  });

  test('student cannot mass-assign privileges or tamper roles through admin APIs', async ({ page }) => {
    await loginThroughBff(page.request, TEST_USERS.student);

    const student = queryDbSql(
      `SELECT id, uuid, name, is_admin, is_supervisor, can_manage_tools FROM users WHERE email=${sqlString(TEST_USERS.student.email)}`
    )[0];
    expect(student?.uuid).toBeTruthy();

    const profile = await page.request.put('/api/v1/auth/profile', {
      headers: { Origin: E2E_FRONTEND_ORIGIN, Accept: 'application/json' },
      data: {
        name: student.name,
        is_admin: true,
        is_supervisor: true,
        can_manage_tools: true,
        is_active: false,
      },
    });
    expect(profile.status()).toBe(200);

    const me = await page.request.get('/api/auth/me');
    expect(me.status()).toBe(200);
    const meBody = await me.json();
    expect(meBody.user.is_admin).toBe(false);
    expect(meBody.user.is_supervisor).toBe(false);

    const tamper = await page.request.put(`/api/v1/admin/users/${student.uuid}`, {
      headers: { Origin: E2E_FRONTEND_ORIGIN, Accept: 'application/json' },
      data: {
        name: student.name,
        email: TEST_USERS.student.email,
        is_admin: true,
        is_supervisor: true,
        can_manage_tools: true,
        is_active: true,
      },
    });
    expect(tamper.status()).toBe(403);

    const list = await page.request.get('/api/v1/admin/users');
    expect(list.status()).toBe(403);

    const after = queryDbSql(
      `SELECT is_admin, is_supervisor, can_manage_tools, is_active FROM users WHERE id=${Number(student.id)}`
    )[0];
    expect(after.is_admin).toBe('0');
    expect(after.is_supervisor).toBe('0');
    expect(after.can_manage_tools).toBe('0');
    expect(after.is_active).toBe('1');
  });

  test('browser session cannot impersonate a CAD plugin bearer token ability', async ({ page }) => {
    await loginThroughBff(page.request, TEST_USERS.student);

    const response = await page.request.get('/api/v1/autocad/license/status', {
      headers: { Origin: E2E_FRONTEND_ORIGIN, Accept: 'application/json' },
    });
    expect(response.status()).toBe(403);
    const body = await response.json();
    expect(body.error_code).toBe('UNAUTHORIZED');
  });

  test('course admin cannot read global users or modify CAD licenses', async ({ page }) => {
    await loginThroughBff(page.request, TEST_USERS.courseAdmin);

    const users = await page.request.get('/api/v1/admin/users');
    expect(users.status()).toBe(403);

    const student = queryDbSql(
      `SELECT uuid FROM users WHERE email=${sqlString(TEST_USERS.student.email)}`
    )[0];
    expect(student?.uuid).toBeTruthy();

    const license = await page.request.put(
      `/api/v1/admin/users/${student.uuid}/autocad-license`,
      {
        headers: { Origin: E2E_FRONTEND_ORIGIN, Accept: 'application/json' },
        data: { is_active: true, notes: `Unauthorized ${RUN_ID}` },
      }
    );
    expect(license.status()).toBe(403);

    const rows = queryDbSql(
      `SELECT notes FROM autocad_licenses WHERE user_id=(SELECT id FROM users WHERE email=${sqlString(TEST_USERS.student.email)})`
    );
    expect(rows.some((row) => row.notes === `Unauthorized ${RUN_ID}`)).toBe(false);
  });

  test('tampering browser session cache cannot unlock the admin UI', async ({ page }) => {
    await loginThroughBff(page.request, TEST_USERS.student);
    await page.goto('/user/dashboard', { waitUntil: 'domcontentloaded' });

    await page.evaluate(() => {
      sessionStorage.setItem(
        'academy_user_cache',
        JSON.stringify({
          uuid: 'forged-admin-uuid',
          name: 'Forged Admin',
          email: 'forged@academy.test',
          is_admin: true,
          is_supervisor: true,
          can_manage_tools: true,
        })
      );
    });

    // Delay the authoritative auth check to prove the cached admin flag is
    // never trusted to render the admin shell while verification is pending.
    await page.route('**/api/auth/me', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      await route.continue();
    });

    await page.goto('/admin/academy', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('جارٍ التحقق من صلاحيات الدخول...')).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'مركز قيادة وإدارة الأكاديمية' })
    ).not.toBeVisible();

    await expect(page.getByText('لا تملك صلاحية المشرف')).toBeVisible({ timeout: 15000 });
    await expect(
      page.getByRole('heading', { name: 'مركز قيادة وإدارة الأكاديمية' })
    ).not.toBeVisible();
    await page.unroute('**/api/auth/me');
  });
});
