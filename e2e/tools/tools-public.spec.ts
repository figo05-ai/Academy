import { test, expect } from '@playwright/test';
import { observeBrowser, expectBrowserClean } from '../helpers/errors';

const BASE = process.env.BASE_URL || 'http://localhost:3000';

test.describe('Phase 01 — Dynamic public tools', () => {
  test('catalog and all three legacy URLs render database content', async ({ page }) => {
    const health = observeBrowser(page);
    await page.goto(`${BASE}/tools`, { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'الأدوات الهندسية', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'AutoCAD Tools' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'SketchUp Tools' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Maxtree Tools' })).toBeVisible();
    await page.screenshot({ path: 'screenshots/phase01-tools/public-tools-index.png', fullPage: true });

    for (const slug of ['autocad', 'sketchup', 'maxtree']) {
      const res = await page.goto(`${BASE}/tools/${slug}`, { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.locator('.tool-detail-sidebar')).toBeVisible();
      await page.screenshot({ path: `screenshots/phase01-tools/public-${slug}.png`, fullPage: true });
    }
    expectBrowserClean(health);
  });

  test('desktop sidebar stays sticky, right content scrolls, and footer is not overlapped', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}/tools/autocad`, { waitUntil: 'networkidle' });
    const sidebar = page.locator('.tool-detail-sidebar');
    const main = page.locator('.tool-detail-main-column');
    await expect(sidebar).toBeVisible();

    const initial = await sidebar.boundingBox();
    await page.screenshot({ path: 'screenshots/phase01-tools/sticky-desktop-top.png' });

    const sectionTop = await page.locator('.tool-detail-body').evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
    await page.evaluate((top) => window.scrollTo(0, top + 320), sectionTop);
    await page.waitForTimeout(700);
    const afterScroll = await sidebar.boundingBox();
    const top = await sidebar.evaluate((el) => getComputedStyle(el).position);
    expect(top).toBe('sticky');
    expect(afterScroll!.y).toBeGreaterThan(95);
    expect(afterScroll!.y).toBeLessThan(125);
    expect(afterScroll!.y).toBeLessThan(initial!.y + 80);

    const mainBox = await main.boundingBox();
    await page.screenshot({ path: 'screenshots/phase01-tools/sticky-desktop-scrolled.png' });

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(700);
    const footer = await page.locator('#footer_section').boundingBox();
    const sidebarBottom = await sidebar.boundingBox();
    expect(sidebarBottom!.y + sidebarBottom!.height).toBeLessThanOrEqual(footer!.y + 2);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await page.screenshot({ path: 'screenshots/phase01-tools/sticky-desktop-footer.png' });
    expect(mainBox).toBeTruthy();
  });

  test('mobile disables sticky and has no horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE}/tools/autocad`, { waitUntil: 'networkidle' });
    const position = await page.locator('.tool-detail-sidebar').evaluate((el) => getComputedStyle(el).position);
    expect(position).toBe('static');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await expect(page.getByText('المواصفات الفنية والمتطلبات')).toBeVisible();
    await expect(page.getByText('تحميل الأداة').first()).toBeVisible();
    await page.screenshot({ path: 'screenshots/phase01-tools/sticky-mobile-top.png', fullPage: true });
  });
});
