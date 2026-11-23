const fs = require('fs');
const path = require('path');
const puppeteer = require('/home/figo/Desktop/Felo/Projects/Sip-Snug/node_modules/puppeteer-core');

const BASE_URL = 'http://127.0.0.1:8089';
const ARTIFACT_DIR = '/home/figo/.gemini/antigravity/brain/20633e55-3d55-4aa9-9d7b-88d9a75f6d65';
const LOCAL_DIR = path.join(__dirname, 'public/screenshots/phase02c1');

[ARTIFACT_DIR, LOCAL_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

async function saveScreenshot(page, filename, options = {}) {
  const artifactPath = path.join(ARTIFACT_DIR, filename);
  const localPath = path.join(LOCAL_DIR, filename);
  await page.screenshot({ path: artifactPath, ...options });
  fs.copyFileSync(artifactPath, localPath);
  console.log(`Saved screenshot: ${filename}`);
}

async function run() {
  console.log('Starting Phase 02C-1 Screenshot Capture...');

  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/brave-browser',
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--window-size=1920,1080'
    ]
  });

  const page = await browser.newPage();

  try {
    // -------------------------------------------------------------
    // 1. Student Views
    // -------------------------------------------------------------
    console.log('Logging in as Student (student@academy.com)...');
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
    await page.type('input[name="email"]', 'student@academy.com');
    await page.type('input[name="password"]', 'password123');
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle2' }),
      page.click('button[type="submit"]')
    ]);

    // 1a. Student Dashboard (Desktop)
    console.log('Capturing Student Dashboard (Desktop)...');
    await page.goto(`${BASE_URL}/user/dashboard`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1200));
    await saveScreenshot(page, '01_student_dashboard_desktop.png', { fullPage: true });

    // 1b. Student Dashboard (Mobile)
    console.log('Capturing Student Dashboard (Mobile)...');
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.goto(`${BASE_URL}/user/dashboard`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1200));
    await saveScreenshot(page, '02_student_dashboard_mobile.png', { fullPage: true });

    // -------------------------------------------------------------
    // 2. Invitation Landing Pages (Using separate contexts)
    // -------------------------------------------------------------
    // 2a. Guest Visitor Landing on Active Round Invitation (Desktop)
    console.log('Capturing Active Round Invitation Landing (Guest, Desktop)...');
    const guestContext = await browser.createBrowserContext();
    const guestPage = await guestContext.newPage();
    await guestPage.setViewport({ width: 1440, height: 900 });
    await guestPage.goto(`${BASE_URL}/invitation/ltoa-demo-spring-2026-invitation-token`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1200));
    await saveScreenshot(guestPage, '03_invitation_landing_active_desktop.png', { fullPage: true });
    await guestContext.close();

    // 2b. New Student (Not Yet Enrolled in Round 2) Landing on Draft Round (Mobile)
    console.log('Capturing Draft Round Invitation Landing with Waiting Notice (Mobile)...');
    const student2Context = await browser.createBrowserContext();
    const student2Page = await student2Context.newPage();
    await student2Page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    // Login as student8@academy.com (who is not enrolled in round 2)
    await student2Page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
    await student2Page.type('input[name="email"]', 'student8@academy.com');
    await student2Page.type('input[name="password"]', 'password123');
    await Promise.all([
      student2Page.waitForNavigation({ waitUntil: 'networkidle2' }),
      student2Page.click('button[type="submit"]')
    ]);
    await student2Page.goto(`${BASE_URL}/invitation/ltoa-demo-summer-2026-draft-token`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1200));
    await saveScreenshot(student2Page, '04_invitation_landing_draft_mobile.png', { fullPage: true });
    await student2Context.close();

    // -------------------------------------------------------------
    // 3. Admin Views (Login as Supervisor)
    // -------------------------------------------------------------
    console.log('Logging in as Supervisor Admin (admin@academy.com)...');
    await page.setViewport({ width: 1440, height: 900 });
    // Logout first
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
    await page.evaluate(() => {
      const logoutForm = document.querySelector('form[action*="logout"]');
      if (logoutForm) logoutForm.submit();
    });
    await new Promise(r => setTimeout(r, 800));

    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
    await page.type('input[name="email"]', 'admin@academy.com');
    await page.type('input[name="password"]', 'password123');
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle2' }),
      page.click('button[type="submit"]')
    ]);

    // 3a. Admin Academy Overview Dashboard (Desktop)
    console.log('Capturing Admin Academy Overview Dashboard (Desktop)...');
    await page.goto(`${BASE_URL}/admin/academy`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1200));
    await saveScreenshot(page, '05_admin_academy_overview_desktop.png', { fullPage: true });

    // Fetch Course & Round UUID dynamically from page or database
    const courseUuid = '91194064-2bd1-4a44-82af-60e914d75017';
    const roundUuid = 'ba947bd7-e1d3-4aa2-8553-1ef2e8ab7df7';

    // 3b. Admin Course Rounds (Desktop)
    console.log('Capturing Admin Course Rounds (Desktop)...');
    await page.goto(`${BASE_URL}/admin/academy/courses/${courseUuid}/rounds`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1200));
    await saveScreenshot(page, '06_admin_course_rounds_desktop.png', { fullPage: true });

    // 3c. Admin Course Rounds (Mobile)
    console.log('Capturing Admin Course Rounds (Mobile)...');
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.goto(`${BASE_URL}/admin/academy/courses/${courseUuid}/rounds`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1200));
    await saveScreenshot(page, '07_admin_course_rounds_mobile.png', { fullPage: true });

    // 3d. Admin Create Round Form (Desktop)
    console.log('Capturing Admin Create Round Form (Desktop)...');
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/admin/academy/courses/${courseUuid}/rounds/create`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1200));
    await saveScreenshot(page, '08_admin_create_round_desktop.png', { fullPage: true });

    // 3e. Admin Round Management Hub (Desktop)
    console.log('Capturing Admin Round Management Hub (Desktop)...');
    await page.goto(`${BASE_URL}/admin/academy/rounds/${roundUuid}`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1200));
    await saveScreenshot(page, '09_admin_show_round_desktop.png', { fullPage: true });

    // 4. Public Certificate Verification (Desktop)
    console.log('Capturing Public Certificate Verification (Desktop)...');
    const certContext = await browser.createBrowserContext();
    const certPage = await certContext.newPage();
    await certPage.setViewport({ width: 1440, height: 900 });
    await certPage.goto(`${BASE_URL}/certificates/verify/f47ac10b-58cc-4372-a567-0e02b2c3d479`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1200));
    await saveScreenshot(certPage, '10_certificate_verify_desktop.png', { fullPage: true });
    await certContext.close();

    console.log('All screenshots captured successfully!');
  } catch (err) {
    console.error('Error during screenshot capture:', err);
  } finally {
    await browser.close();
  }
}

run();
