import { test, expect } from '@playwright/test';

test.describe('Public Website E2E', () => {
  test('Home page should render essential branding, header, and footer', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');
    await expect(page).toHaveTitle(/المكتب الفني|Landscape/i);
    await expect(page.locator('header:visible').first()).toBeVisible();
    await expect(page.locator('footer:visible').first()).toBeVisible();

    // Verify main branding and signin link
    await expect(page.locator('a[href="/signin"]:visible').first()).toBeVisible();
    await expect(page.locator('h1').first()).toBeVisible();
  });

  test('Course catalog should list courses and support search and filtering', async ({ page }) => {
    await page.goto('/course-list');
    await expect(page.getByRole('heading', { name: 'دليل الدورات والبرامج التدريبية' })).toBeVisible({ timeout: 10000 });

    // Wait for courses to load from backend
    await page.waitForSelector('.card, [class*="course_card"]', { timeout: 10000 });

    // Verify search input
    const searchInput = page.locator('input[placeholder*="ابحث"], input[type="text"]').first();
    await expect(searchInput).toBeVisible();

    // Type a search query for Photoshop
    await searchInput.fill('photoshop');
    await page.waitForTimeout(500);

    // Results should show photoshop course
    const results = page.locator('text=photoshop');
    await expect(results.first()).toBeVisible();

    // Type a query that yields no result
    await searchInput.fill('xyzNonExistentKeyword999');
    await page.waitForTimeout(500);
    await expect(page.locator('text=لا توجد دورات تطابق معايير البحث')).toBeVisible();

    // Reset search
    await searchInput.fill('');
    await page.waitForTimeout(500);
    await expect(results.first()).toBeVisible();
  });

  test('Public Gallery should display projects filter and grid', async ({ page }) => {
    await page.goto('/gallery');
    await expect(page.getByRole('heading', { name: 'مشاريع تخرج متدربي الأكاديمية' })).toBeVisible({ timeout: 10000 });
    await expect(page.locator('button').filter({ hasText: /جميع الكورسات/ })).toBeVisible();
  });

  test('Tools hub and specific tool detail pages should render successfully', async ({ page }) => {
    // Hub page
    await page.goto('/tools');
    await expect(page.locator('h1:visible, h2:visible').filter({ hasText: /الأدوات|الهندسية/ }).first()).toBeVisible({ timeout: 10000 });

    // Detail pages
    const tools = ['autocad', 'sketchup', '3ds-max'];
    for (const tool of tools) {
      await page.goto(`/tools/${tool}`);
      await expect(page.locator('h1:visible, h2:visible').first()).toBeVisible({ timeout: 10000 });
    }
  });

  test('Certificate verification page with invalid UUID should show invalid status', async ({ page }) => {
    const invalidUuid = '00000000-0000-0000-0000-000000000000';
    await page.goto(`/certificates/verify/${invalidUuid}`);
    
    // Page should display unverified/invalid warning
    await expect(page.getByRole('heading', { name: 'No Valid Certificate Found' })).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('لم يتم العثور على شهادة صالحة أو معتمدة').filter({ visible: true }).first()).toBeVisible();
  });

  test('Responsive layout checks: mobile navigation and elements visibility', async ({ page, isMobile }) => {
    await page.goto('/');
    if (isMobile) {
      const mobileToggle = page.locator('button.navbar-toggler, .mobile_menu_btn, [aria-label*="menu"]').first();
      if (await mobileToggle.isVisible()) {
        await mobileToggle.click();
      }
    }
    await expect(page.locator('footer:visible').first()).toBeVisible();
  });
});
