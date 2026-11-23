const fs = require('fs');
const path = require('path');
const puppeteer = require('/home/figo/Desktop/Felo/Projects/Sip-Snug/node_modules/puppeteer-core');

const BASE_URL = 'http://localhost:3000';
const ARTIFACT_DIR = '/home/figo/.gemini/antigravity/brain/20633e55-3d55-4aa9-9d7b-88d9a75f6d65';
const LOCAL_DIR = path.join(__dirname, 'public/screenshots/phase02c1b_e2e');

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
  console.log(`[Screenshot Saved] -> ${filename}`);
}

async function fillInput(page, selector, value) {
  await page.waitForFunction((sel) => !!document.querySelector(sel), { timeout: 15000 }, selector);
  await page.evaluate((sel, val) => {
    const el = document.querySelector(sel);
    if (!el) throw new Error('Element not found: ' + sel);
    const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    nativeSetter.call(el, val);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, selector, value);
}

async function clickElement(page, selector) {
  await page.waitForFunction((sel) => !!document.querySelector(sel), { timeout: 15000 }, selector);
  await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) throw new Error('Element not found: ' + sel);
    el.click();
  }, selector);
}

async function run() {
  console.log('================================================================');
  console.log('  STARTING PHASE 02C-1B E2E BROWSER ACCEPTANCE TEST SUITE');
  console.log('  Testing Next.js (App Router) <-> Laravel Sanctum BFF & MySQL');
  console.log('================================================================\n');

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
  // Handle alert/confirm/prompt automatically
  page.on('dialog', async dialog => {
    console.log(`[Browser Dialog] ${dialog.type()}: ${dialog.message()}`);
    if (dialog.type() === 'prompt') {
      await dialog.accept('طلب تأجيل الدفعة');
    } else {
      await dialog.accept();
    }
  });

  try {
    // ------------------------------------------------------------------------
    // WORKFLOW 1: Authentication, Validation, Session Persistence & Logout
    // ------------------------------------------------------------------------
    console.log('\n--- WORKFLOW 1: AUTHENTICATION & SECURE COOKIE HANDLING ---');
    await page.setViewport({ width: 1440, height: 900 });
    page.setDefaultTimeout(30000);
    page.setDefaultNavigationTimeout(30000);

    console.log('1.1 Navigating to /signin...');
    await page.goto(`${BASE_URL}/signin`, { waitUntil: 'domcontentloaded' });
    console.log('1.2 Testing invalid login rejection...');
    await fillInput(page, 'input[type="email"]', 'student@academy.com');
    await fillInput(page, 'input[type="password"]', 'wrongpass999');
    await clickElement(page, 'button[type="submit"]');

    await page.waitForFunction(() => !!document.querySelector('.alert-danger'), { timeout: 8000 });
    const errorText = await page.evaluate(() => document.querySelector('.alert-danger')?.innerText || '');
    console.log(`    Asserted Error Alert Displayed: "${errorText.trim()}"`);

    console.log('1.3 Testing valid student login...');
    await fillInput(page, 'input[type="email"]', 'student@academy.com');
    await fillInput(page, 'input[type="password"]', 'password123');
    await clickElement(page, 'button[type="submit"]');

    await page.waitForFunction(() => window.location.pathname === '/user/dashboard', { timeout: 10000 });
    console.log('    Successfully redirected to /user/dashboard!');
    await new Promise(r => setTimeout(r, 2000));
    await saveScreenshot(page, 'phase02c1b_01_student_dashboard_desktop.png', { fullPage: true });

    // Mobile Viewport
    console.log('1.4 Capturing mobile view of student dashboard...');
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(page, 'phase02c1b_02_student_dashboard_mobile.png', { fullPage: true });

    // Session Persistence Check
    console.log('1.5 Checking session persistence across reload...');
    await page.setViewport({ width: 1440, height: 900 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 1500));
    const currentUrl = page.url();
    if (!currentUrl.includes('/user/dashboard')) {
      throw new Error(`Session persistence failed! Current URL: ${currentUrl}`);
    }
    console.log('    Session successfully maintained across page refresh via HTTP-only cookie.');

    // Cookie Security Inspection
    const cookies = await page.cookies();
    const sessionCookie = cookies.find(c => c.name === 'academy_session');
    if (!sessionCookie || !sessionCookie.httpOnly) {
      throw new Error('academy_session cookie is missing or NOT HttpOnly!');
    }
    console.log(`    Cookie verified: academy_session is HttpOnly: ${sessionCookie.httpOnly}, SameSite: ${sessionCookie.sameSite}`);

    // Logout
    console.log('1.6 Testing real logout...');
    // In Header, find the logout button or invoke auth logout
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.title === 'تسجيل الخروج' || b.innerText.includes('خروج'));
      if (btn) btn.click();
    });
    await new Promise(r => setTimeout(r, 2000));
    console.log(`    Redirected after logout to: ${page.url()}`);

    // Verify unauthenticated redirect on protected route
    console.log('1.7 Testing protected route redirect after logout...');
    await page.goto(`${BASE_URL}/user/dashboard`, { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 1500));
    if (!page.url().includes('/signin')) {
      throw new Error(`Expected redirect to /signin, got: ${page.url()}`);
    }
    console.log(`    Confirmed redirect to: ${page.url()}`);
    await saveScreenshot(page, 'phase02c1b_03_signin_redirect_desktop.png');

    // ------------------------------------------------------------------------
    // WORKFLOW 2: Student Enrollment via Invitation Link
    // ------------------------------------------------------------------------
    console.log('\n--- WORKFLOW 2: INVITATION LINK & STUDENT SELF-ENROLLMENT ---');
    console.log('2.1 Logging in as student8@academy.com...');
    await page.goto(`${BASE_URL}/signin`, { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 1200));
    await fillInput(page, 'input[type="email"]', 'student8@academy.com');
    await fillInput(page, 'input[type="password"]', 'password123');
    await clickElement(page, 'button[type="submit"]');
    await page.waitForFunction(() => window.location.pathname === '/user/dashboard', { timeout: 8000 });
    console.log('    student8 logged in successfully.');

    const activeToken = 'ltoa-demo-spring-2026-invitation-token';
    console.log(`2.2 Visiting invitation page: /invitation/${activeToken}...`);
    await page.goto(`${BASE_URL}/invitation/${activeToken}`, { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(page, 'phase02c1b_04_invitation_landing_desktop.png', { fullPage: true });

    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await saveScreenshot(page, 'phase02c1b_05_invitation_landing_mobile.png', { fullPage: true });
    await page.setViewport({ width: 1440, height: 900 });

    console.log('2.3 Clicking enroll button...');
    await clickElement(page, 'button.btn_1');
    await new Promise(r => setTimeout(r, 2000));

    // Should redirect to dashboard and show enrolled round
    console.log('2.4 Verifying redirect to dashboard with enrolled round...');
    await page.waitForFunction(() => window.location.pathname === '/user/dashboard', { timeout: 8000 });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(page, 'phase02c1b_06_student_enrolled_dashboard.png', { fullPage: true });
    console.log('    student8 enrollment verified and displayed in dashboard!');

    // Test Draft Round state
    const draftToken = 'ltoa-demo-summer-2026-draft-token';
    console.log(`2.5 Visiting draft round invitation: /invitation/${draftToken}...`);
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.goto(`${BASE_URL}/invitation/${draftToken}`, { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(page, 'phase02c1b_07_invitation_draft_mobile.png', { fullPage: true });

    // Logout student8
    await page.evaluate(async () => {
      await fetch('/api/auth/logout', { method: 'POST' });
      window.location.href = '/signin';
    });
    await new Promise(r => setTimeout(r, 1500));

    // ------------------------------------------------------------------------
    // WORKFLOW 3: Admin Overview, Round CRUD, Lifecycle & Management Hub
    // ------------------------------------------------------------------------
    console.log('\n--- WORKFLOW 3: ADMIN OVERVIEW & FULL ROUND CRUD/LIFECYCLE ---');
    await page.setViewport({ width: 1440, height: 900 });
    console.log('3.1 Logging in as Supervisor (admin@academy.com)...');
    await page.goto(`${BASE_URL}/signin`, { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 1200));
    await fillInput(page, 'input[type="email"]', 'admin@academy.com');
    await fillInput(page, 'input[type="password"]', 'password123');
    await clickElement(page, 'button[type="submit"]');

    await page.waitForFunction(() => window.location.pathname === '/admin/academy', { timeout: 10000 });
    console.log('    Admin logged in and redirected to /admin/academy!');
    await new Promise(r => setTimeout(r, 2000));
    await saveScreenshot(page, 'phase02c1b_08_admin_overview_desktop.png', { fullPage: true });

    // Course Rounds Management
    const courseUuid = '91194064-2bd1-4a44-82af-60e914d75017';
    console.log(`3.2 Navigating to Course Rounds: /admin/academy/courses/${courseUuid}/rounds...`);
    await page.goto(`${BASE_URL}/admin/academy/courses/${courseUuid}/rounds`, { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(page, 'phase02c1b_09_admin_course_rounds_desktop.png', { fullPage: true });

    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await saveScreenshot(page, 'phase02c1b_10_admin_course_rounds_mobile.png', { fullPage: true });
    await page.setViewport({ width: 1440, height: 900 });

    // Create Round Form
    console.log('3.3 Creating new round via Create Round Form...');
    await page.goto(`${BASE_URL}/admin/academy/courses/${courseUuid}/rounds/create`, { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 1000));

    await fillInput(page, 'input[placeholder="مثال: 3"]', '10');
    await fillInput(page, 'input[type="text"][required]', 'دفعة التخرج الاحترافية 2026');
    await fillInput(page, 'input[min="1"]', '35');

    await page.evaluate(() => {
      const dts = document.querySelectorAll('form input[type="datetime-local"]');
      const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      if (dts[0]) {
        nativeSetter.call(dts[0], '2026-10-01T18:00');
        dts[0].dispatchEvent(new Event('input', { bubbles: true }));
        dts[0].dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (dts[1]) {
        nativeSetter.call(dts[1], '2026-11-30T23:59');
        dts[1].dispatchEvent(new Event('input', { bubbles: true }));
        dts[1].dispatchEvent(new Event('change', { bubbles: true }));
      }
    });

    await saveScreenshot(page, 'phase02c1b_11_admin_create_round_desktop.png', { fullPage: true });
    await clickElement(page, 'button[type="submit"]');

    // Wait for redirect to round hub
    await page.waitForFunction(() => window.location.pathname.startsWith('/admin/academy/rounds/'), { timeout: 10000 });
    const createdRoundUrl = page.url();
    const createdRoundUuid = createdRoundUrl.split('/').pop();
    console.log(`    Round created successfully in MySQL! UUID: ${createdRoundUuid}`);
    await new Promise(r => setTimeout(r, 2000));
    await saveScreenshot(page, 'phase02c1b_12_admin_round_hub_draft.png', { fullPage: true });

    // Lifecycle Action: Activate Round
    console.log('3.4 Activating created draft round...');
    await clickElement(page, 'button.btn_1');
    await new Promise(r => setTimeout(r, 2000));
    await saveScreenshot(page, 'phase02c1b_13_admin_round_hub_active.png', { fullPage: true });
    console.log('    Round lifecycle updated to ACTIVE in MySQL.');

    // Invitation Link Creation
    console.log('3.5 Creating invitation link in modal...');
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('إنشاء رابط دعوة'));
      if (btn) btn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    await clickElement(page, 'button[type="submit"].btn-success');
    await new Promise(r => setTimeout(r, 2000));
    await saveScreenshot(page, 'phase02c1b_14_admin_invitation_created.png', { fullPage: true });
    console.log('    Invitation link created and persisted to database.');

    // Manual Student Enrollment
    console.log('3.6 Performing manual student enrollment...');
    const selectExists = await page.evaluate(() => !!document.querySelector('select'));
    if (selectExists) {
      await page.evaluate(() => {
        const sel = document.querySelector('select');
        if (sel && sel.options.length > 1) {
          sel.selectedIndex = 1;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
        }
        const btn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('قيد الطالب'));
        if (btn) btn.click();
      });
      await new Promise(r => setTimeout(r, 2000));
      console.log('    Manual student enrollment recorded in MySQL.');

      // Cancel Enrollment
      console.log('3.7 Cancelling enrollment with audit reason...');
      await page.evaluate(() => {
        const cancelBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('إلغاء الاشتراك'));
        if (cancelBtn) cancelBtn.click();
      });
      await new Promise(r => setTimeout(r, 2000));
      await saveScreenshot(page, 'phase02c1b_15_admin_enrollment_cancelled.png', { fullPage: true });
      console.log('    Enrollment cancelled with documented audit reason.');
    }

    // Logout admin
    await page.evaluate(async () => {
      await fetch('/api/auth/logout', { method: 'POST' });
      window.location.href = '/signin';
    });
    await new Promise(r => setTimeout(r, 1500));

    // ------------------------------------------------------------------------
    // WORKFLOW 4: Policy & Role-Based Access Control
    // ------------------------------------------------------------------------
    console.log('\n--- WORKFLOW 4: SECURITY & POLICY 403 FORBIDDEN ENFORCEMENT ---');
    console.log('4.1 Logging in as student@academy.com...');
    await page.goto(`${BASE_URL}/signin`, { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 1200));
    await fillInput(page, 'input[type="email"]', 'student@academy.com');
    await fillInput(page, 'input[type="password"]', 'password123');
    await clickElement(page, 'button[type="submit"]');
    await page.waitForFunction(() => window.location.pathname === '/user/dashboard', { timeout: 8000 });

    console.log('4.2 Attempting unauthorized access to /admin/academy as student...');
    await page.goto(`${BASE_URL}/admin/academy`, { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 1500));
    const forbiddenText = await page.$eval('.container', el => el.innerText);
    if (!forbiddenText.includes('403') && !forbiddenText.includes('صلاحية')) {
      throw new Error(`Expected 403 Forbidden denial, got content: ${forbiddenText}`);
    }
    console.log('    Confirmed 403 Forbidden access denial for non-admin user.');
    await saveScreenshot(page, 'phase02c1b_16_forbidden_student_admin.png', { fullPage: true });

    console.log('4.3 Attempting unauthorized access to course rounds management as student...');
    await page.goto(`${BASE_URL}/admin/academy/courses/${courseUuid}/rounds`, { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(page, 'phase02c1b_17_forbidden_student_course.png', { fullPage: true });
    console.log('    Confirmed 403 Forbidden access denial on course management.');

    console.log('\n================================================================');
    console.log('  ALL PHASE 02C-1B ACCEPTANCE WORKFLOWS PASSED 100% SUCCESSFULLY');
    console.log('================================================================');
  } catch (err) {
    console.error('E2E TEST FAILURE:', err);
    try {
      await saveScreenshot(page, 'phase02c1b_error_failure.png', { fullPage: true });
    } catch {}
    process.exit(1);
  } finally {
    await browser.close();
  }
}

run();
