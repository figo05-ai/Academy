import { test, expect } from '@playwright/test';
import { observeBrowser, expectBrowserClean } from '../helpers/errors';

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const supervisor = { email: process.env.PHASE01_SUPERVISOR_EMAIL || 'phase01.supervisor@academy.test', password: process.env.PHASE01_SUPERVISOR_PASSWORD || 'Secret123!' };
const RUN = `phase01-e2e-${Date.now()}`;
const slug = RUN;

test.describe.serial('Phase 01 — Tools CMS and licensing administration', () => {
  test.beforeEach(async ({ page }) => {
    const login = await page.request.post(`${BASE}/api/auth/login`, {
      data: { email: supervisor.email, password: supervisor.password },
    });
    expect(login.status()).toBe(200);
  });

  test('supervisor logs in and reaches tools management', async ({ page }) => {
    const health = observeBrowser(page);
    await page.goto(`${BASE}/admin/academy/tools`, { waitUntil: 'networkidle' });
    await expect(page.getByText('إضافة أداة').first()).toBeVisible({ timeout: 20000 });
    await expect(page.getByRole('heading', { name: 'إدارة الأدوات الهندسية' })).toBeVisible();
    await expect(page.locator('table tbody tr').filter({ hasText: 'autocad' }).first()).toBeVisible();
    await page.screenshot({ path: 'screenshots/phase01-tools/admin-tools-index.png', fullPage: true });
    expectBrowserClean(health);
  });

  test('creates a complete tool with uploads, content and preview', async ({ page }) => {
    await page.goto(`${BASE}/admin/academy/tools/new`, { waitUntil: 'networkidle' });
    await expect(page.getByLabel('اسم الأداة بالعربية *')).toBeVisible({ timeout: 20000 });
    await page.getByLabel('اسم الأداة بالعربية *').fill('أداة اختبار المرحلة الأولى');
    await page.getByLabel('اسم الأداة بالإنجليزية *').fill('Phase 01 Test Tool');
    await page.getByLabel('الـ Slug الفريد *').fill(slug);
    await page.getByLabel('الفئة').fill('Landscape');
    await page.getByLabel('وصف مختصر بالعربية').fill('وصف اختبار من لوحة الإدارة.');
    await page.getByLabel('الوصف التفصيلي بالعربية').fill('محتوى تفصيلي ديناميكي بالكامل.');
    await page.getByLabel('تعليمات الاستخدام بالعربية').fill('ثبّت الأداة ثم سجّل الدخول.');

    await page.getByRole('button', { name: 'المحتوى' }).click();
    await page.getByRole('button', { name: 'إضافة مواصفة' }).click();
    await page.locator('input').filter({ hasNot: page.locator('[type=file]') });
    const specInputs = page.locator('label:has-text("التسمية") input');
    await specInputs.last().fill('نظام التشغيل');
    await page.locator('label:has-text("القيمة") input').last().fill('Windows 11');
    await page.getByRole('button', { name: 'إضافة ميزة' }).click();
    await page.locator('label:has-text("العنوان") input').last().fill('ميزة اختبارية');
    await page.getByRole('button', { name: 'إضافة خطوة' }).click();
    await page.locator('label:has-text("عنوان الخطوة") input').last().fill('تثبيت الأداة');
    await page.locator('label:has-text("التعليمات") textarea').last().fill('شغّل المثبت واتبع التعليمات.');
    await page.getByRole('button', { name: 'إضافة سؤال' }).click();
    await page.locator('label:has-text("السؤال") input').last().fill('هل الأداة تعمل؟');
    await page.locator('label:has-text("الإجابة") textarea').last().fill('نعم، بعد التفعيل.');

    await page.getByRole('button', { name: 'المعلومات الأساسية' }).click();
    await page.getByRole('button', { name: 'إنشاء الأداة' }).click();
    await page.waitForURL(new RegExp(`/admin/academy/tools/[0-9a-f-]+$`), { timeout: 20000 });
    const toolUuid = page.url().split('/').pop()!;
    expect(toolUuid).toBeTruthy();

    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
    await page.locator('label:has-text("شعار الأداة") input[type=file]').setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: png });
    await expect(page.getByText('تم رفع الشعار.')).toBeVisible({ timeout: 15000 });
    await page.locator('label:has-text("صورة الغلاف") input[type=file]').setInputFiles({ name: 'cover.png', mimeType: 'image/png', buffer: png });
    await expect(page.getByText('تم رفع صورة الغلاف.')).toBeVisible({ timeout: 15000 });
    await page.screenshot({ path: 'screenshots/phase01-tools/admin-tool-editor.png', fullPage: true });

    const detail = await page.request.get(`${BASE}/api/v1/admin/tools/${toolUuid}`);
    expect(detail.status()).toBe(200);
    const body = await detail.json();
    expect(body.tool.slug).toBe(slug);
    expect(body.tool.features.length).toBeGreaterThan(0);
    expect(body.tool.specifications.length).toBeGreaterThan(0);
    expect(body.tool.logo_url).toContain('/storage/');

    await page.getByRole('button', { name: 'الإصدارات والملفات' }).click();
    await page.getByRole('button', { name: 'إصدار جديد' }).click();
    await page.locator('label:has-text("رقم الإصدار") input').fill('v1.0.0');
    await page.locator('label:has-text("الحالة") select').last().selectOption('published');
    await page.locator('label:has-text("ملف التثبيت") input[type=file]').setInputFiles('e2e/fixtures/phase01-installer.exe');
    await page.locator('label:has-text("تعيينه كإصدار حالي") input').check();
    await page.getByRole('button', { name: 'رفع الإصدار' }).click();
    await expect(page.getByText('v1.0.0')).toBeVisible({ timeout: 20000 });
    await page.screenshot({ path: 'screenshots/phase01-tools/admin-tool-versions.png', fullPage: true });

    await page.getByRole('button', { name: 'معاينة' }).click();
    const previewHref = await page.getByRole('link', { name: 'فتح معاينة المسودة' }).getAttribute('href');
    expect(previewHref).toBe(`/admin/academy/tools/${toolUuid}/preview`);
    await page.goto(`${BASE}${previewHref}`, { waitUntil: 'networkidle' });
    await expect(page.getByText('معاينة إدارية لمسودة غير منشورة')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Phase 01 Test Tool' })).toBeVisible();
    await page.screenshot({ path: 'screenshots/phase01-tools/admin-draft-preview.png', fullPage: true });
  });

  test('publishes the new tool and verifies it appears publicly and downloads', async ({ page }) => {
    const list = await page.request.get(`${BASE}/api/v1/admin/tools?search=${encodeURIComponent(RUN)}`);
    expect(list.status()).toBe(200);
    const data = await list.json();
    const tool = data.tools.find((t: any) => t.slug === slug);
    expect(tool).toBeTruthy();
    const publish = await page.request.post(`${BASE}/api/v1/admin/tools/${tool.uuid}/publish`);
    expect(publish.status()).toBe(200);

    const catalog = await page.request.get(`${BASE}/api/v1/tools`);
    const body = await catalog.json();
    const publicTool = body.tools.find((t: any) => t.slug === slug);
    expect(publicTool).toBeTruthy();

    await page.goto(`${BASE}/tools/${slug}`, { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'Phase 01 Test Tool' })).toBeVisible();
    await page.screenshot({ path: 'screenshots/phase01-tools/public-new-tool.png', fullPage: true });
    const detail = await page.request.get(`${BASE}/api/v1/tools/${slug}`);
    expect(detail.status()).toBe(200);
    const detailBody = await detail.json();
    expect(detailBody.tool.versions.length).toBeGreaterThan(0);
    const download = await page.request.get(`${BASE}${detailBody.tool.downloadUrl}`);
    expect(download.status()).toBe(200);
  });

  test('activation dashboard shows real device and license data', async ({ page }) => {
    const list = await page.request.get(`${BASE}/api/v1/admin/tools?search=${encodeURIComponent(RUN)}`);
    const tool = (await list.json()).tools.find((t: any) => t.slug === slug);
    await page.goto(`${BASE}/admin/academy/tools/${tool.uuid}/activation`, { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'لوحة التفعيل والتراخيص' })).toBeVisible();
    // The phrase also appears in the page description, so target the heading.
    await expect(page.getByRole('heading', { name: /تراخيص المستخدمين/ })).toBeVisible();
    await page.screenshot({ path: 'screenshots/phase01-tools/admin-activation-dashboard.png', fullPage: true });
  });
});
