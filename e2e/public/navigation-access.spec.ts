import { test, expect, Page } from '@playwright/test';
import { TEST_USERS, loginViaUi } from '../helpers/auth';

/**
 * Role-based navigation acceptance (Chromium desktop + mobile).
 *
 * Guest  -> public links only.
 * Student -> public + student dashboard, no admin entries, admin URLs -> 403.
 * Admin  -> admin entries visible and reachable.
 */

const ADMIN_LINKS = [
  'شهاداتي المعتمدة',
  'مركز إدارة الأكاديمية',
  'إدارة الكورسات والمحتوى',
];

async function openTrainingMenu(page: Page, projectName: string) {
  if (projectName === 'chromium-desktop') {
    await page.locator('#btn-training').click();
    await expect(page.locator('#dropdown-training')).toBeVisible({ timeout: 15000 });
    return;
  }

  await page.locator('.ab-hamburger-toogle').click();
  const drawer = page.locator('.ab-hamburger');
  await expect(drawer).toBeVisible({ timeout: 15000 });
  await drawer.getByRole('button', { name: 'تبديل قائمة التدريب' }).click();
}

function trainingMenu(page: Page, projectName: string) {
  return projectName === 'chromium-desktop'
    ? page.locator('#dropdown-training')
    : page.locator('.ab-hamburger .mobile-sub-menu').filter({ visible: true }).first();
}

async function expectVisibleLinks(scope: ReturnType<typeof trainingMenu>, labels: string[]) {
  for (const label of labels) {
    await expect(
      scope.getByText(label, { exact: true }).filter({ visible: true }).first()
    ).toBeVisible({ timeout: 15000 });
  }
}

async function expectHiddenLinks(scope: ReturnType<typeof trainingMenu>, labels: string[]) {
  for (const label of labels) {
    await expect(scope.getByText(label, { exact: true }).filter({ visible: true })).toHaveCount(0);
  }
}

test.describe('Navigation access control', () => {
  test('guest sees public training links only', async ({ page }, testInfo) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await openTrainingMenu(page, testInfo.project.name);

    const menu = trainingMenu(page, testInfo.project.name);
    await expectVisibleLinks(menu, ['كورساتنا', 'معرض مشاريع التخرج', 'فريقنا']);
    await expectHiddenLinks(menu, [...ADMIN_LINKS, 'لوحة متابعة المتدرب']);
  });

  test('student sees student links but no admin entries, and admin pages are 403', async ({
    page,
  }, testInfo) => {
    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password, '/user/dashboard');

    await openTrainingMenu(page, testInfo.project.name);
    const menu = trainingMenu(page, testInfo.project.name);
    await expectVisibleLinks(menu, ['لوحة متابعة المتدرب']);
    await expectHiddenLinks(menu, ADMIN_LINKS);

    // The API is the enforcement point, not the navbar.
    const adminApi = await page.request.get('/api/v1/admin/courses');
    expect(adminApi.status()).toBe(403);

    await page.goto('/admin/academy', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('403 — غير مصرح بالدخول')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('مركز إدارة الأكاديمية', { exact: true })).toHaveCount(0);
  });

  test('admin sees admin entries and can open the admin area', async ({ page }, testInfo) => {
    await loginViaUi(
      page,
      TEST_USERS.supervisor.email,
      TEST_USERS.supervisor.password,
      '/admin/academy'
    );

    await openTrainingMenu(page, testInfo.project.name);
    await expectVisibleLinks(trainingMenu(page, testInfo.project.name), ADMIN_LINKS);

    const adminApi = await page.request.get('/api/v1/admin/courses');
    expect(adminApi.status()).toBe(200);

    await page.goto('/admin/academy', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('403 — غير مصرح بالدخول')).toHaveCount(0);
    await expect(page.locator('h1').first()).toBeVisible({ timeout: 15000 });
  });

  test('public QR verification still works without login', async ({ page }) => {
    await page.goto('/certificates/verify', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'التحقق من صحة الشهادة' })).toBeVisible();
  });
});
