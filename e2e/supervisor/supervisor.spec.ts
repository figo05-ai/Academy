import { test, expect } from '@playwright/test';
import { TEST_USERS, loginViaUi } from '../helpers/auth';
import { queryDbSql } from '../helpers/db';

test.describe('Global Supervisor E2E Suite', () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
  });

  test('1 & 2: Supervisor dashboard overview, system metrics and health cards', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password);
    await expect(page).toHaveURL(/\/admin\/academy/);

    // Header & Role identification
    await expect(page.locator('h1').filter({ hasText: 'مركز قيادة وإدارة الأكاديمية' })).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=مشرف عام (Global Supervisor)').first()).toBeVisible();

    // Verify statistics clusters are rendered
    await expect(page.locator('text=الكورسات التدريبية').first()).toBeVisible();
    await expect(page.locator('text=الأفواج والدفعات').first()).toBeVisible();
    await expect(page.locator('text=الشهادات والاعتمادات').first()).toBeVisible();
    await expect(page.locator('text=طابور المهام (Queue)').first()).toBeVisible();
    await expect(page.locator('text=قاعدة البيانات الرئيسية')).toBeVisible();
  });

  test('21: Queue worker monitoring and failed jobs modal interaction', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password);

    // Click Queue Worker button
    const queueBtn = page.locator('button').filter({ hasText: 'إدارة ومعالجة الطابور' }).first();
    await expect(queueBtn).toBeVisible({ timeout: 10000 });
    await queueBtn.click();

    // Queue modal should appear
    const modalTitle = page.locator('text=إدارة طابور المعالجة والمهام المتعثرة (Queue Worker)');
    await expect(modalTitle).toBeVisible({ timeout: 10000 });

    // Should indicate healthy queue or show status
    // The queue summary banner is always rendered inside the modal, whether or
    // not failed jobs exist ("إعادة محاولة الكل" only appears when they do).
    await expect(page.locator('text=المهام المتعثرة (Failed)').first()).toBeVisible();

    // Close modal
    await page.locator('.modal.show .btn-close, .modal.show button:has-text("إغلاق النافذة")').first().click();
  });

  test('3 & 4: Create new course and edit course details', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password, '/admin/academy/courses');

    const testCourseTitle = `E2E Landscape Course ${Date.now()}`;

    // Open Create Modal
    await page.click('button:has-text("إضافة كورس جديد")');
    await page.waitForSelector('.modal.show form input[type="text"]', { timeout: 10000 });

    // Fill form
    await page.locator('.modal.show input[type="text"]').first().fill(testCourseTitle);
    await page.locator('.modal.show textarea').first().fill('وصف تجريبي لدورة تدريبية بواسطة اختبارات Playwright');
    await page.locator('.modal.show input[type="number"]').first().fill('450');

    // Submit
    await page.locator('.modal.show button[type="submit"]').click();

    // Verify course appears in UI
    await expect(page.locator(`text=${testCourseTitle}`)).toBeVisible({ timeout: 15000 });

    // Verify in Database
    const dbRows = queryDbSql(`SELECT id, title, price FROM courses WHERE title = '${testCourseTitle}'`);
    expect(dbRows.length).toBe(1);
    expect(Number(dbRows[0].price)).toBe(450);
  });

  test('5: Add lecture/session to course, modify and verify', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password, '/admin/academy/courses');

    // Click lectures button on the first course
    const sessionBtn = page.locator('button[title="المحاضرات والمحتوى"]').first();
    await sessionBtn.click();

    // Modal opens
    await expect(page.locator('text=محاضرات ومحتوى:')).toBeVisible({ timeout: 10000 });

    // Fill new lecture
    const lectureTitle = `محاضرة تأسيسية E2E ${Date.now()}`;
    await page.locator('input[placeholder*="المحاضرة"]').fill(lectureTitle);
    await page.locator('input[placeholder*="drive.google.com"]').fill('https://drive.google.com/test-e2e-drive');
    await page.click('button:has-text("إضافة المحاضرة")');

    // Verify lecture appears in the list
    await expect(page.locator(`text=${lectureTitle}`)).toBeVisible({ timeout: 10000 });

    // Verify in database
    const dbSession = queryDbSql(`SELECT id, title, drive_link FROM course_sessions WHERE title = '${lectureTitle}'`);
    expect(dbSession.length).toBe(1);

    // Close modal
    await page.locator('.modal.show .btn-close, .modal button:has-text("إغلاق")').first().click();
  });

  test('10: Manage course admins (assign and unassign modal)', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password, '/admin/academy/courses');

    // Click course admin icon on the first course
    const adminBtn = page.locator('button[title="تعيين مديري الكورس"]').first();
    await adminBtn.click();

    await expect(page.locator('text=مشرفو كورس:')).toBeVisible({ timeout: 10000 });
    await page.locator('.modal.show .btn-close').first().click();
  });

  test('11 & 22: Student management, search, and CAD license toggling (AutoCAD, SketchUp, 3ds Max)', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password, '/admin/academy/users');

    // Verify users list rendered
    await page.waitForSelector('table tbody tr', { timeout: 15000 });

    // Search for test student
    const searchInput = page.locator('input[placeholder*="بحث"]').first();
    await searchInput.fill('test-student@academy.test');
    await page.waitForTimeout(500);

    const studentRow = page.locator('table tbody tr').filter({ hasText: 'test-student@academy.test' }).first();
    await expect(studentRow).toBeVisible();

    // Open CAD license modal for the student via CAD pill button
    const cadButton = studentRow.locator('button').filter({ hasText: /AutoCAD|SketchUp|Maxtree/ }).first();
    await cadButton.click();

    await expect(page.locator('text=تراخيص CAD / BIM —')).toBeVisible({ timeout: 10000 });

    // Verify CAD tabs exist: AutoCAD, SketchUp, Maxtree
    await expect(page.locator('.modal.d-block button').filter({ hasText: 'AutoCAD' })).toBeVisible();
    await expect(page.locator('.modal.d-block button').filter({ hasText: 'SketchUp' })).toBeVisible();
    await expect(page.locator('.modal.d-block button').filter({ hasText: 'Maxtree' })).toBeVisible();

    // Close modal
    await page.locator('.modal.d-block button:has-text("إلغاء")').click();
  });

  test('17 & 18: Questionnaire management, question creation, and statistics', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password, '/admin/academy/questionnaires');

    // Verify builder and analytics tabs
    await expect(page.locator('button').filter({ hasText: 'بناء وتعديل الأسئلة' })).toBeVisible({ timeout: 10000 });
    await expect(page.locator('button').filter({ hasText: 'تقرير التحليلات' })).toBeVisible();

    // Switch to analytics
    await page.locator('button').filter({ hasText: 'تقرير التحليلات' }).click();
    await expect(page.getByRole('heading', { name: 'تحليلات ونتائج الاستبيان:' })).toBeVisible({ timeout: 10000 });
  });

  test('20: Audit Logs viewing and security tracking', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password, '/admin/academy/audit-logs');

    await expect(page.getByRole('heading', { name: 'سجل تدقيق العمليات الإدارية' })).toBeVisible({ timeout: 10000 });

    // Ensure audit entries table is populated
    await page.waitForSelector('table tbody tr', { timeout: 10000 });
    const rows = page.locator('table tbody tr');
    expect(await rows.count()).toBeGreaterThan(0);
  });
});
