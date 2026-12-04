import { test, expect, request as playwrightRequest } from '@playwright/test';
import { execFileSync } from 'child_process';
import { TEST_USERS, loginViaUi } from '../helpers/auth';
import { futureIso } from '../helpers/fixtures';
import { cleanupRun, createSyntheticAdmin, deleteSyntheticAdmin, queryDbSql, scalar } from '../helpers/db';

const RUN_ID = `course-admin-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
const ADMIN_EMAIL = `test-course-admin-scoped-${RUN_ID.slice(-6)}@academy.test`;
const ADMIN_PASSWORD = 'password123';

test.describe.serial('Course admin assignment lifecycle', () => {
  let adminUuid = '';
  let courseUuid = '';
  let otherCourseUuid = '';
  let roundUuid = '';
  let supervisorToken = '';
  let adminToken = '';

  test.beforeAll(async () => {
    const apiCtx = await playwrightRequest.newContext({ baseURL: 'http://127.0.0.1:8000' });
    const login = await apiCtx.post('/api/v1/auth/login', {
      data: { email: TEST_USERS.supervisor.email, password: TEST_USERS.supervisor.password },
    });
    expect(login.status()).toBe(200);
    supervisorToken = (await login.json()).token;
    const headers = { Authorization: `Bearer ${supervisorToken}`, Accept: 'application/json', 'Content-Type': 'application/json' };

    const c1 = await apiCtx.post('/api/v1/admin/courses', {
      headers, data: { title: `E2E CourseAdmin ${RUN_ID} Assigned`, description: 'Synthetic assigned course', price: 10 },
    });
    expect(c1.status(), await c1.text()).toBe(201);
    courseUuid = (await c1.json()).data.uuid;
    const c2 = await apiCtx.post('/api/v1/admin/courses', {
      headers, data: { title: `E2E CourseAdmin ${RUN_ID} Unassigned`, description: 'Synthetic unassigned course', price: 10 },
    });
    expect(c2.status(), await c2.text()).toBe(201);
    otherCourseUuid = (await c2.json()).data.uuid;
    const r = await apiCtx.post(`/api/v1/admin/courses/${courseUuid}/rounds`, {
      headers, data: {
        title: `E2E CourseAdmin ${RUN_ID} Round`, type: 'online', capacity: 10,
        is_project_required: false, start_date: futureIso(-1), end_date: futureIso(30),
      },
    });
    expect(r.status(), await r.text()).toBe(201);
    roundUuid = (await r.json()).data.uuid;

    const hash = JSON.parse(execFileSync('php', ['-r', `echo json_encode(password_hash('${ADMIN_PASSWORD}', PASSWORD_BCRYPT));`], { encoding: 'utf8' }));
    adminUuid = createSyntheticAdmin(ADMIN_EMAIL, 'Scoped Course Admin', hash);
    const adminLogin = await apiCtx.post('/api/v1/auth/login', { data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
    expect(adminLogin.status(), await adminLogin.text()).toBe(200);
    adminToken = (await adminLogin.json()).token;
    await apiCtx.dispose();
  });

  test.afterAll(async () => {
    const apiCtx = await playwrightRequest.newContext({ baseURL: 'http://127.0.0.1:8000' });
    try {
      const login = await apiCtx.post('/api/v1/auth/login', {
        data: { email: TEST_USERS.supervisor.email, password: TEST_USERS.supervisor.password },
      });
      if (login.status() === 200) {
        const token = (await login.json()).token;
        const headers = { Authorization: `Bearer ${token}`, Accept: 'application/json' };
        await apiCtx.delete(`/api/v1/admin/courses/${courseUuid}/admins/${adminUuid}`, { headers });
        await apiCtx.delete(`/api/v1/admin/courses/${courseUuid}`, { headers });
        await apiCtx.delete(`/api/v1/admin/courses/${otherCourseUuid}`, { headers });
      }
    } finally {
      await apiCtx.dispose();
      deleteSyntheticAdmin(ADMIN_EMAIL);
      cleanupRun(RUN_ID);
    }
  });

  test('supervisor assigns the admin and MySQL persists the assignment', async () => {
    const apiCtx = await playwrightRequest.newContext({ baseURL: 'http://127.0.0.1:8000' });
    try {
      const res = await apiCtx.post(`/api/v1/admin/courses/${courseUuid}/admins`, {
        headers: { Authorization: `Bearer ${supervisorToken}`, Accept: 'application/json' },
        data: { user_uuid: adminUuid },
      });
      expect(res.status(), await res.text()).toBe(200);
    } finally { await apiCtx.dispose(); }
    const row = queryDbSql(`SELECT user_id, course_id FROM admin_course_assignments WHERE user_id=(SELECT id FROM users WHERE uuid='${adminUuid}') AND course_id=(SELECT id FROM courses WHERE uuid='${courseUuid}')`);
    expect(row).toHaveLength(1);
    expect(scalar(`SELECT COUNT(*) FROM audit_logs WHERE action='course_admin_assigned' AND entity_id=(SELECT id FROM admin_course_assignments WHERE user_id=(SELECT id FROM users WHERE uuid='${adminUuid}'))`)).toBe('1');
  });

  test('assigned admin sees the course and round; unassigned course is 403', async ({ page }) => {
    await loginViaUi(page, ADMIN_EMAIL, ADMIN_PASSWORD, '/admin/academy');
    await expect(page.getByText('مدير كورس معتمد (Course Admin)').first()).toBeVisible({ timeout: 15000 });
    const list = await page.request.get('/api/v1/admin/courses');
    expect(list.status()).toBe(200);
    const data = await list.json();
    expect(data.data.some((c: any) => c.uuid === courseUuid)).toBe(true);
    expect(data.data.some((c: any) => c.uuid === otherCourseUuid)).toBe(false);
    const allowed = await page.request.get(`/api/v1/admin/courses/${courseUuid}`);
    expect(allowed.status()).toBe(200);
    const denied = await page.request.get(`/api/v1/admin/courses/${otherCourseUuid}`);
    expect(denied.status()).toBe(403);
    const round = await page.request.get(`/api/v1/admin/rounds/${roundUuid}`);
    expect(round.status()).toBe(200);
  });

  test('assigned admin has scoped project/certificate operations but not global supervisor operations', async ({ page }) => {
    await loginViaUi(page, ADMIN_EMAIL, ADMIN_PASSWORD, '/admin/academy');
    const projectList = await page.request.get(`/api/v1/admin/rounds/${roundUuid}/submissions`);
    expect(projectList.status()).toBe(200);
    const certReq = await page.request.get(`/api/v1/admin/rounds/${roundUuid}/certificate-requests`);
    expect(certReq.status()).toBe(200);
    const createCourse = await page.request.post('/api/v1/admin/courses', { data: { title: 'Forbidden', description: 'x', price: 1 }, headers: { Origin: 'http://localhost:3000' } });
    expect(createCourse.status()).toBe(403);
    expect((await page.request.get('/api/v1/admin/users')).status()).toBe(403);
    expect((await page.request.get('/api/v1/admin/audit-logs')).status()).toBe(403);
    expect((await page.request.get('/api/v1/admin/queue/failed-jobs')).status()).toBe(403);
  });

  test('removal immediately revokes the existing session and new login has no admin access', async ({ page, playwright }) => {
    await loginViaUi(page, ADMIN_EMAIL, ADMIN_PASSWORD, '/admin/academy');
    await expect(page.getByText('مدير كورس معتمد (Course Admin)').first()).toBeVisible({ timeout: 15000 });
    expect((await page.request.get(`/api/v1/admin/courses/${courseUuid}`)).status()).toBe(200);

    const apiCtx = await playwright.request.newContext({ baseURL: 'http://127.0.0.1:8000' });
    try {
      const res = await apiCtx.delete(`/api/v1/admin/courses/${courseUuid}/admins/${adminUuid}`, {
        headers: { Authorization: `Bearer ${supervisorToken}`, Accept: 'application/json' },
      });
      expect(res.status(), await res.text()).toBe(200);
    } finally { await apiCtx.dispose(); }

    expect(scalar(`SELECT COUNT(*) FROM admin_course_assignments WHERE user_id=(SELECT id FROM users WHERE uuid='${adminUuid}')`)).toBe('0');
    expect((await page.request.get(`/api/v1/admin/courses/${courseUuid}`)).status()).toBe(403);
    expect((await page.request.get(`/api/v1/admin/rounds/${roundUuid}`)).status()).toBe(403);
    const coursesAfter = await page.request.get('/api/v1/admin/courses');
    expect(coursesAfter.status()).toBe(200);
    expect((await coursesAfter.json()).data.some((c: any) => c.uuid === courseUuid)).toBe(false);
    await page.goto(`/admin/academy/courses/${courseUuid}`, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(new RegExp(`/admin/academy/courses/${courseUuid}`));
    await expect(page.getByRole('heading', { name: 'إدارة الدورات التدريبية المعتمدة' })).toHaveCount(0);
  });

  test('a revoked course admin cannot regain access with the old bearer token', async ({ playwright }) => {
    const apiCtx = await playwright.request.newContext({ baseURL: 'http://127.0.0.1:8000' });
    try {
      const res = await apiCtx.get(`/api/v1/admin/courses/${courseUuid}`, {
        headers: { Authorization: `Bearer ${adminToken}`, Accept: 'application/json' },
      });
      expect(res.status()).toBe(403);
      const me = await apiCtx.get('/api/v1/auth/me', { headers: { Authorization: `Bearer ${adminToken}`, Accept: 'application/json' } });
      expect(me.status()).toBe(200);
      expect((await me.json()).user.is_supervisor).toBe(false);
    } finally { await apiCtx.dispose(); }
  });
});
