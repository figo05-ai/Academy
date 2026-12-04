import { test, expect } from '@playwright/test';
import { TEST_USERS, loginViaUi } from '../helpers/auth';
import { api, futureIso } from '../helpers/fixtures';
import { queryDbSql, scalar } from '../helpers/db';
import { expectBrowserClean, expectNoBrokenImages, observeBrowser } from '../helpers/errors';

const RUN_ID = `operations-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;

test.describe.serial('Supervisor operational controls', () => {
  let studentUuid = '';
  const priorLicenses: Record<string, any> = {};
  let adminCookies: string | undefined;

  test.beforeEach(async ({ request }) => {
    const login = await api(request, 'POST', '/api/auth/login', {
      email: TEST_USERS.supervisor.email,
      password: TEST_USERS.supervisor.password,
    });
    expect(login.status).toBe(200);
    adminCookies = (await request.storageState()).cookies
      .map((c) => `${c.name}=${c.value}`)
      .join('; ');
  });

  test('user directory supports search, pagination and role filters', async ({ page }) => {
    const health = observeBrowser(page);
    await loginViaUi(page, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password, '/admin/academy/users');
    await expect(page.getByText('إدارة الهوية والتراخيص الهندسية').first()).toBeVisible({ timeout: 15000 });
    const search = page.locator('input[placeholder*="بحث"]').first();
    await search.fill(TEST_USERS.student.email);
    await page.getByRole('button', { name: 'تصفية' }).click();
    const row = page.locator('table tbody tr').filter({ hasText: TEST_USERS.student.email }).first();
    await expect(row).toBeVisible({ timeout: 15000 });

    const body = await page.request.get(`/api/v1/admin/users?search=${encodeURIComponent(TEST_USERS.student.email)}&per_page=5&page=1`);
    expect(body.status()).toBe(200);
    const data = await body.json();
    expect(data.meta.total).toBeGreaterThan(0);
    expect(data.meta.per_page).toBe(5);
    expect(data.users.some((u: any) => u.email === TEST_USERS.student.email)).toBe(true);
    studentUuid = data.users.find((u: any) => u.email === TEST_USERS.student.email).uuid;
    expect(studentUuid).toBeTruthy();
    await expectNoBrokenImages(page);
    expectBrowserClean(health);
  });

  test('CAD licenses for AutoCAD, SketchUp and Maxtree persist and are audited', async ({ page, request }) => {
    expect(studentUuid).toBeTruthy();
    const detail = await api<any>(request, 'GET', `/api/v1/admin/users/${studentUuid}`);
    expect(detail.status).toBe(200);
    priorLicenses.autocad = detail.body.user.licenses.autocad;
    priorLicenses.sketchup = detail.body.user.licenses.sketchup;
    priorLicenses.maxtree = detail.body.user.licenses.maxtree;

    for (const tool of ['autocad', 'sketchup', 'maxtree']) {
      const res = await api<any>(request, 'PUT', `/api/v1/admin/users/${studentUuid}/${tool}-license`, {
        is_active: true,
        expires_at: futureIso(90),
        notes: `E2E ${RUN_ID} ${tool}`,
      });
      expect(res.status, JSON.stringify(res.body)).toBe(200);
      expect(res.body.license.is_active).toBe(true);
      const table = `${tool}_licenses`;
      const row = queryDbSql(`SELECT is_active, notes FROM ${table} WHERE user_id = (SELECT id FROM users WHERE uuid = '${studentUuid}')`)[0];
      expect(row.is_active).toBe('1');
      expect(row.notes).toBe(`E2E ${RUN_ID} ${tool}`);
    }

    await loginViaUi(page, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password, '/admin/academy/users');
    await page.locator('input[placeholder*="بحث"]').first().fill(TEST_USERS.student.email);
    await page.getByRole('button', { name: 'تصفية' }).click();
    const row = page.locator('table tbody tr').filter({ hasText: TEST_USERS.student.email }).first();
    await row.locator('button').filter({ hasText: /AutoCAD|SketchUp|Maxtree/ }).first().click();
    await expect(page.getByText(/تراخيص CAD \/ BIM —/)).toBeVisible({ timeout: 15000 });
    await expect(page.locator('.modal button').filter({ hasText: 'AutoCAD' })).toBeVisible();
    await expect(page.locator('.modal button').filter({ hasText: 'SketchUp' })).toBeVisible();
    await expect(page.locator('.modal button').filter({ hasText: 'Maxtree' })).toBeVisible();
    await page.locator('.modal button').filter({ hasText: 'إلغاء' }).first().click();
  });

  test('audit logs expose the license and course operations with pagination', async ({ page }) => {
    const health = observeBrowser(page);
    await loginViaUi(page, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password, '/admin/academy/audit-logs');
    await expect(page.getByRole('heading', { name: /سجل تدقيق العمليات الإدارية/ })).toBeVisible({ timeout: 15000 });
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });
    const rows = await page.locator('table tbody tr').count();
    expect(rows).toBeGreaterThan(0);

    const res = await page.request.get('/api/v1/admin/audit-logs?page=1');
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.logs)).toBe(true);
    expect(body.meta.total).toBeGreaterThan(0);
    expect(body.logs.some((l: any) => String(l.action).includes('license'))).toBe(true);
    expectBrowserClean(health);
  });

  test('queue monitoring modal reports the real isolated queue state and failed jobs', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password, '/admin/academy');
    await page.getByRole('button', { name: /إدارة ومعالجة الطابور/ }).click();
    await expect(page.getByText(/إدارة طابور المعالجة والمهام المتعثرة/)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/المهام المتعثرة|لا توجد مهام متعثرة|جميع مهام طابور المعالجة/).first()).toBeVisible({ timeout: 15000 });
    const close = page.locator('.modal.show button.btn-close, .modal.show button').filter({ hasText: /إغلاق|إلغاء/ }).first();
    if (await close.count()) await close.click();
  });

  test('public gallery and tools pages render without broken assets', async ({ page }) => {
    const health = observeBrowser(page);
    await page.goto('/gallery', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'مشاريع تخرج متدربي الأكاديمية' })).toBeVisible({ timeout: 15000 });
    await expectNoBrokenImages(page);

    await page.goto('/tools', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1, h2').filter({ hasText: /الأدوات|الهندسية/ }).first()).toBeVisible({ timeout: 15000 });
    for (const slug of ['autocad', 'sketchup', '3ds-max']) {
      const response = await page.goto(`/tools/${slug}`, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), `tools/${slug} should not be missing`).toBeLessThan(400);
      await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 15000 });
    }
    await expectNoBrokenImages(page);
    expectBrowserClean(health);
  });

  test.afterAll(async ({ request }) => {
    if (!studentUuid) return;
    const headers: Record<string, string> = {
      Origin: 'http://localhost:3000',
      Accept: 'application/json',
      'Content-Type': 'application/json',
    };
    if (adminCookies) headers.Cookie = adminCookies;
    for (const tool of ['autocad', 'sketchup', 'maxtree']) {
      const prior = priorLicenses[tool];
      if (prior) {
        await request.put(`/api/v1/admin/users/${studentUuid}/${tool}-license`, {
          headers,
          data: {
            is_active: prior.is_active,
            expires_at: prior.expires_at || null,
            notes: prior.notes || null,
          },
        });
      } else {
        // No prior license: deactivate the synthetic one rather than deleting audit history.
        await request.put(`/api/v1/admin/users/${studentUuid}/${tool}-license`, {
          headers,
          data: {
            is_active: false,
            expires_at: null,
            notes: null,
          },
        });
      }
    }
  });
});

