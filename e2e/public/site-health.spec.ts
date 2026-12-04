import { test, expect } from '@playwright/test';
import { expectBrowserClean, expectNoBrokenImages, observeBrowser } from '../helpers/errors';

test.describe('Public site health and navigation', () => {
  test('home page has branding, links and no broken assets', async ({ page }) => {
    const health = observeBrowser(page);
    const response = await page.goto('/', { waitUntil: 'domcontentloaded' });
    expect(response?.status()).toBe(200);
    await expect(page.locator('header:visible').first()).toBeVisible();
    await expect(page.locator('footer:visible').first()).toBeVisible();
    await expect(page.locator('a[href="/signin"]:visible').first()).toBeVisible();
    await expectNoBrokenImages(page);
    expectBrowserClean(health);
  });

  test('course catalog search, filters and empty state work', async ({ page }) => {
    const health = observeBrowser(page);
    await page.goto('/course-list', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /دليل الدورات والبرامج التدريبية/ })).toBeVisible({ timeout: 15000 });
    const search = page.locator('input[placeholder*="ابحث"], input[type="text"]').first();
    await expect(search).toBeVisible();
    await search.fill('photoshop');
    await page.waitForTimeout(700);
    await expect(page.getByText(/photoshop/i).first()).toBeVisible();
    await search.fill('no-such-course-xyz-123');
    await page.waitForTimeout(700);
    await expect(page.getByText(/لا توجد دورات تطابق معايير البحث/)).toBeVisible();
    await search.fill('');
    await page.waitForTimeout(700);
    await expect(page.getByText(/photoshop/i).first()).toBeVisible();
    await expectNoBrokenImages(page);
    expectBrowserClean(health);
  });

  test('certificate verification page renders the negative state for a random UUID', async ({ page }) => {
    const health = observeBrowser(page);
    const response = await page.goto('/certificates/verify/00000000-0000-4000-8000-000000000000', { waitUntil: 'domcontentloaded' });
    expect(response?.status()).toBe(200);
    // Next.js streams the page: a hidden streaming placeholder coexists with
    // the visible rendered result. Assert the visible node only; a genuinely
    // duplicated visible UI would still fail.
    await expect(page.locator('h3:visible', { hasText: 'No Valid Certificate Found' })).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/لم يتم العثور على شهادة صالحة/).first()).toBeVisible();
    await expectNoBrokenImages(page);
    expectBrowserClean(health);
  });

  test('tools landing and detail pages are reachable and have content', async ({ page }) => {
    const health = observeBrowser(page);
    for (const path of ['/tools', '/tools/autocad', '/tools/sketchup', '/tools/3ds-max']) {
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), `${path} should not 404`).toBeLessThan(400);
      await expect(page.locator('main h1:visible, main h2:visible, main h3:visible').first()).toBeVisible({ timeout: 15000 });
    }
    await expectNoBrokenImages(page);
    expectBrowserClean(health);
  });

  test('gallery loads projects (or a valid empty state) without errors', async ({ page }) => {
    const health = observeBrowser(page);
    await page.goto('/gallery', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'مشاريع تخرج متدربي الأكاديمية' })).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/لا توجد مشاريع|صور تصاميم|معاينة العمل/).first()).toBeVisible({ timeout: 15000 });
    await expectNoBrokenImages(page);
    expectBrowserClean(health);
  });

  test('mobile navigation is usable and footer remains reachable', async ({ page, isMobile }) => {
    const health = observeBrowser(page);
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    if (isMobile) {
      const toggle = page.locator('button.navbar-toggler, .mobile_menu_btn, [aria-label*="menu"]').first();
      if (await toggle.isVisible()) {
        await toggle.click();
        await expect(page.locator('nav:visible').first()).toBeVisible();
      }
    }
    await expect(page.locator('footer:visible').first()).toBeVisible();
    await expectNoBrokenImages(page);
    expectBrowserClean(health);
  });
});

