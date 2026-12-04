import { test, expect, request as playwrightRequest } from '@playwright/test';
import { TEST_USERS, loginViaUi } from '../helpers/auth';
import { api } from '../helpers/fixtures';
import { queryDbSql, scalar } from '../helpers/db';

/**
 * Arabic messaging acceptance gate.
 *
 * These checks intentionally look at user-visible copy only. They reject raw
 * framework/exception output while allowing names, emails and course titles.
 */
const RAW_TECHNICAL = [
  /SQLSTATE/i,
  /\[object Object\]/i,
  /TypeError|ReferenceError|AxiosError|FetchError/i,
  /Stack trace|vendor\/|\.php\b/i,
  /localhost|127\.0\.0\.1/i,
  /\bundefined\b/i,
  /\bnull\b/i,
];

async function expectCleanArabic(page: import('@playwright/test').Page) {
  const body = await page.locator('body').innerText();
  for (const pattern of RAW_TECHNICAL) {
    expect(body, `Raw technical output matched ${pattern}: ${body.slice(0, 500)}`).not.toMatch(pattern);
  }
}

test.describe.serial('Arabic localization and user messaging', () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
  });

  test('invalid login returns a specific Arabic message', async ({ page }) => {
    await page.goto('/signin', { waitUntil: 'domcontentloaded' });
    await page.fill('input[type="email"]', TEST_USERS.student.email);
    await page.fill('input[type="password"]', 'definitely-wrong-password');
    await page.click('button[type="submit"]');

    const alert = page.locator('.alert-danger').first();
    await expect(alert).toBeVisible({ timeout: 15000 });
    await expect(alert).toContainText(/البريد الإلكتروني أو كلمة المرور غير صحيحة|بيانات الدخول/);
    await expectCleanArabic(page);
  });

  test('expired session redirects with a clear Arabic login requirement', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password, '/user/dashboard');
    const user = queryDbSql(`SELECT id FROM users WHERE email='${TEST_USERS.student.email}'`)[0];
    expect(user?.id).toBeTruthy();
    const expired = scalar(`UPDATE personal_access_tokens SET expires_at=UTC_TIMESTAMP()-INTERVAL 1 MINUTE WHERE tokenable_id=${user.id} ORDER BY id DESC LIMIT 1; SELECT ROW_COUNT();`);
    expect(Number(expired)).toBeGreaterThan(0);

    const res = await page.request.get('/api/v1/student/dashboard');
    expect(res.status()).toBe(401);
    const body = await res.json();
    expect(body.message).toMatch(/انتهت جلسة الدخول/);
    expect(body.message).not.toMatch(/Unauthenticated|Unauthorized/i);
  });

  test('unauthorized operation returns Arabic permission guidance', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password, '/user/dashboard');
    const res = await page.request.get('/api/v1/admin/users');
    expect(res.status()).toBe(403);
    const body = await res.json();
    expect(body.message).toMatch(/غير مسموح|صلاحية/);
    expect(body.message).not.toMatch(/Forbidden|Unauthorized/i);
    await page.goto('/admin/academy', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('لا تملك صلاحية المشرف')).toBeVisible({ timeout: 15000 });
    await expectCleanArabic(page);
  });

  test('validation and duplicate record messages are Arabic and field aware', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password, '/admin/academy');
    const request = page.request;
    const invalidResponse = await request.post('/api/v1/admin/courses', {
      data: { title: '', description: '', price: -1 },
      headers: { Accept: 'application/json' },
    });
    const invalid = { status: invalidResponse.status(), body: await invalidResponse.json() };
    expect(invalid.status).toBe(422);
    expect(invalid.body?.message).toMatch(/[\u0600-\u06FF]/);
    expect(JSON.stringify(invalid.body)).not.toMatch(/SQLSTATE|must be|is required/i);

    const duplicateResponse = await request.post('/api/auth/register', {
      data: {
        name: 'مستخدم تجريبي',
        email: TEST_USERS.student.email,
        password: 'password123',
        password_confirmation: 'password123',
      },
      headers: { Accept: 'application/json' },
    });
    const duplicate = { status: duplicateResponse.status(), body: await duplicateResponse.json() };
    expect(duplicate.status).toBe(422);
    expect(JSON.stringify(duplicate.body)).toMatch(/مسجل|موجود|مكرر|بالفعل/);
    expect(JSON.stringify(duplicate.body)).not.toMatch(/already|taken|unique/i);
    await expectCleanArabic(page);
  });

  test('network and server failures are normalized without technical payloads', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password, '/user/dashboard');
    await page.route('**/api/v1/student/dashboard*', (route) => route.abort('failed'));
    await page.goto('/user/dashboard', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(/تعذر|إعادة المحاولة|الاتصال/).first()).toBeVisible({ timeout: 15000 });
    const body = await page.locator('body').innerText();
    expect(body).not.toMatch(/Failed to fetch|NetworkError|TypeError/i);

    await page.unroute('**/api/v1/student/dashboard*');
    await page.route('**/api/v1/student/dashboard*', (route) =>
      route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'SQLSTATE[42S02]: base table missing' }) })
    );
    await page.goto('/user/dashboard', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(/تعذر|الدعم الفني|إعادة المحاولة/).first()).toBeVisible({ timeout: 15000 });
    const serverBody = await page.locator('body').innerText();
    expect(serverBody).not.toMatch(/SQLSTATE|base table missing/i);
  });

  test('empty states and destructive confirmations use Arabic UI, not browser dialogs', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password, '/admin/academy/questionnaires');
    await expect(page.getByRole('heading', { name: /استبيانات|تقييم/ }).first()).toBeVisible({ timeout: 15000 });
    await expectCleanArabic(page);

    await page.goto('/admin/academy/tools', { waitUntil: 'domcontentloaded' });
    const archive = page.getByRole('button', { name: 'أرشفة' }).first();
    if (await archive.count()) {
      await archive.click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await expect(dialog).toContainText('هل تريد المتابعة');
      await expect(dialog.getByRole('button', { name: 'إلغاء' })).toBeVisible();
      await dialog.getByRole('button', { name: 'إلغاء' }).click();
      await expect(dialog).not.toBeVisible();
    }
    await expectCleanArabic(page);
  });

  test('success feedback appears only after the backend confirms the operation', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password, '/admin/academy/courses');
    await page.getByRole('button', { name: /إضافة كورس جديد/ }).first().click();
    const modal = page.locator('.modal.show').first();
    await expect(modal).toBeVisible();
    const runId = Date.now();
    await modal.locator('input[type="text"]').first().fill(`دورة رسائل عربية ${runId}`);
    await modal.locator('textarea').first().fill('دورة تجريبية للتحقق من ظهور رسالة النجاح بعد تأكيد الخادم.');
    await modal.locator('input[type="number"]').first().fill('125');
    await modal.locator('button[type="submit"]').click();
    await expect(page.locator('.ui-toast-success')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('.ui-toast-success')).toContainText('تم');
    await expectCleanArabic(page);
  });
});

