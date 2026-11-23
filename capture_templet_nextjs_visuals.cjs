const fs = require('fs');
const path = require('path');
const puppeteer = require('/home/figo/Desktop/Felo/Projects/Sip-Snug/node_modules/puppeteer-core');

const BASE_URL = 'http://localhost:3000';
const ARTIFACT_DIR = '/home/figo/.gemini/antigravity/brain/20633e55-3d55-4aa9-9d7b-88d9a75f6d65';
const LOCAL_DIR = path.join(__dirname, 'public/screenshots/phase02c1_nextjs');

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
  console.log('Starting Phase 02C-1 Next.js Screenshot Capture on http://localhost:3000...');

  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/brave-browser',
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--window-size=1440,900'
    ]
  });

  const page = await browser.newPage();

  try {
    // 1. Student Dashboard (Desktop)
    console.log('1. Capturing Next.js Student Dashboard (Desktop)...');
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/user/dashboard`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(page, 'nextjs_01_student_dashboard_desktop.png', { fullPage: true });

    // 2. Student Dashboard (Mobile)
    console.log('2. Capturing Next.js Student Dashboard (Mobile)...');
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.goto(`${BASE_URL}/user/dashboard`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(page, 'nextjs_02_student_dashboard_mobile.png', { fullPage: true });

    // 3. Active Round Invitation (Desktop)
    console.log('3. Capturing Next.js Active Round Invitation Landing (Desktop)...');
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/invitation/ltoa-demo-spring-2026-invitation-token`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(page, 'nextjs_03_invitation_active_desktop.png', { fullPage: true });

    // 4. Draft Round Invitation (Mobile)
    console.log('4. Capturing Next.js Draft Round Invitation (Mobile)...');
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.goto(`${BASE_URL}/invitation/ltoa-demo-summer-2026-draft-token`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(page, 'nextjs_04_invitation_draft_mobile.png', { fullPage: true });

    // 5. Public Certificate Verification (Desktop)
    console.log('5. Capturing Next.js Public Certificate Verification (Desktop)...');
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/certificates/verify/f47ac10b-58cc-4372-a567-0e02b2c3d479`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(page, 'nextjs_05_certificate_verify_desktop.png', { fullPage: true });

    // 6. Admin Academy Overview Dashboard (Desktop)
    console.log('6. Capturing Next.js Admin Academy Overview (Desktop)...');
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/admin/academy`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(page, 'nextjs_06_admin_academy_overview_desktop.png', { fullPage: true });

    const courseUuid = '91194064-2bd1-4a44-82af-60e914d75017';
    const roundUuid = 'ba947bd7-e1d3-4aa2-8553-1ef2e8ab7df7';

    // 7. Admin Course Rounds (Desktop)
    console.log('7. Capturing Next.js Course Rounds Management (Desktop)...');
    await page.goto(`${BASE_URL}/admin/academy/courses/${courseUuid}/rounds`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(page, 'nextjs_07_admin_course_rounds_desktop.png', { fullPage: true });

    // 8. Admin Course Rounds (Mobile)
    console.log('8. Capturing Next.js Course Rounds Management (Mobile)...');
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.goto(`${BASE_URL}/admin/academy/courses/${courseUuid}/rounds`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(page, 'nextjs_08_admin_course_rounds_mobile.png', { fullPage: true });

    // 9. Admin Create Round Form (Desktop)
    console.log('9. Capturing Next.js Admin Create Round Form (Desktop)...');
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/admin/academy/courses/${courseUuid}/rounds/create`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(page, 'nextjs_09_admin_create_round_desktop.png', { fullPage: true });

    // 10. Admin Round Hub (Desktop)
    console.log('10. Capturing Next.js Admin Round Hub (Desktop)...');
    await page.goto(`${BASE_URL}/admin/academy/rounds/${roundUuid}`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(page, 'nextjs_10_admin_show_round_desktop.png', { fullPage: true });

    console.log('All Next.js screenshots captured successfully!');
  } catch (err) {
    console.error('Error during Next.js screenshot capture:', err);
  } finally {
    await browser.close();
  }
}

run();
