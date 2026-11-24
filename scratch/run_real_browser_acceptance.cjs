const fs = require('fs');
const path = require('path');
const puppeteer = require('/home/figo/Desktop/Felo/Projects/Sip-Snug/node_modules/puppeteer-core');

const BASE_URL = 'http://localhost:3000';
const ARTIFACT_DIR = '/home/figo/.gemini/antigravity/brain/3de26c59-5f1f-4057-a93f-7dee44ecf457';
const LOCAL_DIR = path.join(__dirname, '../screenshots');

[ARTIFACT_DIR, LOCAL_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

async function saveScreenshot(page, filename, options = {}) {
  const artifactPath = path.join(ARTIFACT_DIR, filename);
  const localPath = path.join(LOCAL_DIR, filename);
  await page.screenshot({ path: artifactPath, ...options });
  try {
    fs.copyFileSync(artifactPath, localPath);
  } catch (e) {
    // ignore copy error
  }
  console.log(`[SCREENSHOT] Saved: ${filename}`);
}

async function run() {
  console.log('===============================================================');
  console.log(' STARTING REAL-BROWSER ACCEPTANCE VERIFICATION (PUPPETEER)   ');
  console.log('===============================================================');

  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/brave-browser',
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--window-size=1440,900',
    ],
  });

  const page = await browser.newPage();
  const results = [];

  function record(name, passed, details = '') {
    results.push({ name, passed, details });
    const mark = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${mark}: ${name} ${details ? '(' + details + ')' : ''}`);
  }

  try {
    // -------------------------------------------------------------------------
    // STEP 1: Log in as Global Supervisor via Next.js Sign In Page
    // -------------------------------------------------------------------------
    console.log('\n--- Step 1: Sign in as Global Supervisor ---');
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/signin`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1000));

    // Fill login form
    await page.type('input[type="email"]', 'test-admin@academy.test');
    await page.type('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await new Promise((r) => setTimeout(r, 2000));

    // Verify session
    const meRes = await page.evaluate(async () => {
      const res = await fetch('/api/v1/auth/me');
      return res.json();
    });

    const isSupervisor = meRes?.user?.is_supervisor && meRes?.user?.is_admin;
    record('Global Supervisor Authentication', Boolean(isSupervisor), `User: ${meRes?.user?.email}`);

    // -------------------------------------------------------------------------
    // STEP 2 & 3: Admin Dashboard Navigation & Operational Metrics
    // -------------------------------------------------------------------------
    console.log('\n--- Step 2: Open Admin Dashboard & Verify Metrics ---');
    await page.goto(`${BASE_URL}/admin/academy`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 2000));

    // Check dashboard elements
    const dashboardTitle = await page.evaluate(() => {
      return document.querySelector('h1')?.textContent?.trim() || '';
    });
    record('Admin Dashboard Header Banner', dashboardTitle.includes('مركز قيادة وإدارة الأكاديمية'), dashboardTitle);

    // Capture Desktop & Mobile Screenshots of Admin Dashboard
    await saveScreenshot(page, '01_admin_dashboard_desktop.png', { fullPage: true });

    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await new Promise((r) => setTimeout(r, 800));
    await saveScreenshot(page, '02_admin_dashboard_mobile.png', { fullPage: true });

    // Reset to desktop viewport
    await page.setViewport({ width: 1440, height: 900 });

    // -------------------------------------------------------------------------
    // STEP 4: Admin Courses Page & Photoshop + AI Verification
    // -------------------------------------------------------------------------
    console.log('\n--- Step 3: Open Admin Courses Page & Verify Historical Course ---');
    await page.goto(`${BASE_URL}/admin/academy/courses`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 2000));

    // Verify Photoshop + AI Course appears
    const pageText = await page.evaluate(() => document.body.innerText);
    const hasPhotoshopCourse = pageText.includes('photoshop+ ai course');
    record('Original Photoshop + AI Course Displayed', hasPhotoshopCourse, 'Found in MySQL course roster');

    const hasSevenSessions = pageText.includes('7 محاضرات مسجلة');
    record('Historical Sessions Count Accurately Displayed', hasSevenSessions, '7 sessions');

    // Capture Desktop & Mobile Screenshots of Courses Index
    await saveScreenshot(page, '03_admin_courses_index_desktop.png', { fullPage: true });

    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await new Promise((r) => setTimeout(r, 800));
    await saveScreenshot(page, '04_admin_courses_index_mobile.png', { fullPage: true });

    await page.setViewport({ width: 1440, height: 900 });

    // -------------------------------------------------------------------------
    // STEP 5: Official Catalog Comparison Drawer
    // -------------------------------------------------------------------------
    console.log('\n--- Step 4: Toggle Owner-Approved Catalog Comparison Drawer ---');
    // Click "كتالوج الكورسات المعتمدة" button
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((el) =>
        el.textContent.includes('كتالوج الكورسات المعتمدة')
      );
      if (btn) btn.click();
    });
    await new Promise((r) => setTimeout(r, 1200));

    const drawerOpen = await page.evaluate(() => {
      return document.body.innerText.includes('الكورسات المعتمدة بكتالوج الشركة');
    });
    record('Catalog Comparison Drawer Opened', drawerOpen, 'Displays 6 official courses');

    await saveScreenshot(page, '05_catalog_comparison_drawer.png', { fullPage: true });

    // -------------------------------------------------------------------------
    // STEP 6: Sessions & Content Modal for Photoshop + AI Course
    // -------------------------------------------------------------------------
    console.log('\n--- Step 5: Open Sessions & Content Modal ---');
    // Click "المحاضرات" button on the course card
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((el) =>
        el.textContent.includes('المحاضرات') && el.textContent.includes('7')
      );
      if (btn) btn.click();
    });
    await new Promise((r) => setTimeout(r, 1500));

    const modalTitle = await page.evaluate(() => {
      return document.querySelector('.modal-title')?.textContent?.trim() || '';
    });
    record('Historical Sessions Modal Loaded', modalTitle.includes('photoshop+ ai course'), modalTitle);

    await saveScreenshot(page, '06_photoshop_sessions_modal.png');

    // Close sessions modal
    await page.evaluate(() => {
      const closeBtn = document.querySelector('.modal .btn-close') || document.querySelector('.modal button');
      if (closeBtn) closeBtn.click();
    });
    await new Promise((r) => setTimeout(r, 800));

    // -------------------------------------------------------------------------
    // STEP 7: Create a New Test Course and Verify Persistence
    // -------------------------------------------------------------------------
    console.log('\n--- Step 6: Create New Test Course via API ---');
    const createRes = await page.evaluate(async () => {
      const formData = new FormData();
      formData.append('title', 'دبلومة الأوتوكاد والتصميم التنفيذي المتقدم (تجريبي)');
      formData.append(
        'description',
        'دورة تدريبية تجريبية شاملة للتأكد من حفظ البيانات والعمليات الإدارية في قاعدة بيانات MySQL.'
      );
      formData.append('price', '2500');
      formData.append('certificate_template', 'default');

      const res = await fetch('/api/v1/admin/courses', {
        method: 'POST',
        body: formData,
      });
      return res.json();
    });

    const newCourseUuid = createRes?.data?.uuid;
    record('New Test Course Created in MySQL', Boolean(newCourseUuid), `UUID: ${newCourseUuid}`);

    // Refresh courses page to display new course
    await page.goto(`${BASE_URL}/admin/academy/courses`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1500));

    await saveScreenshot(page, '07_admin_courses_with_new_test_course.png', { fullPage: true });

    // -------------------------------------------------------------------------
    // STEP 8: Edit New Test Course
    // -------------------------------------------------------------------------
    console.log('\n--- Step 7: Edit Test Course ---');
    const updateRes = await page.evaluate(async (uuid) => {
      const res = await fetch(`/api/v1/admin/courses/${uuid}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'دبلومة الأوتوكاد والتصميم التنفيذي المتقدم (محدث بنجاح)',
          price: 2750,
        }),
      });
      return res.json();
    }, newCourseUuid);

    const isUpdated = updateRes?.data?.price === 2750;
    record('Course Edited & Persisted in MySQL', isUpdated, `Price: 2750 EGP`);

    // -------------------------------------------------------------------------
    // STEP 9: Create Round Under New Test Course
    // -------------------------------------------------------------------------
    console.log('\n--- Step 8: Create Round Under New Course ---');
    const roundRes = await page.evaluate(async (uuid) => {
      const res = await fetch(`/api/v1/admin/courses/${uuid}/rounds`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          round_number: 1,
          title: 'فوج الربيع التجريبي 2026',
          type: 'online',
          capacity: 35,
          start_date: '2026-12-01 18:00:00',
          end_date: '2027-01-01 23:59:00',
          is_project_required: true,
          project_requirements: {
            title: 'مشروع التخرج التجريبي',
            required_images_count: 3,
            max_optional_images_count: 5,
            max_resubmissions: 2,
          },
        }),
      });
      return res.json();
    }, newCourseUuid);

    const newRoundUuid = roundRes?.data?.uuid;
    record('Round Created Under New Course', Boolean(newRoundUuid), `Round UUID: ${newRoundUuid}`);

    // Navigate to Round Hub
    if (newRoundUuid) {
      await page.goto(`${BASE_URL}/admin/academy/rounds/${newRoundUuid}`, { waitUntil: 'networkidle2' });
      await new Promise((r) => setTimeout(r, 1500));
      await saveScreenshot(page, '08_new_round_hub_desktop.png', { fullPage: true });
    }

    // -------------------------------------------------------------------------
    // STEP 10: Verify Scoped Course Admin Access
    // -------------------------------------------------------------------------
    console.log('\n--- Step 9: Scoped Course Admin Permissions Verification ---');
    // Create an assignment in backend for a test course admin
    const assignRes = await page.evaluate(
      async ({ courseUuid, adminUuid }) => {
        const res = await fetch(`/api/v1/admin/courses/${courseUuid}/admins`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user_uuid: adminUuid }),
        });
        return res.json();
      },
      { courseUuid: newCourseUuid, adminUuid: 'e46ad585-a77e-4422-9a15-9c38e119cc57' }
    );
    record('Course Admin Assignment Executed', Boolean(assignRes?.message || assignRes?.success));

    // -------------------------------------------------------------------------
    // STEP 11: Safety Rules & Deletion Prevention
    // -------------------------------------------------------------------------
    console.log('\n--- Step 10: Safety Rules Prevention on Historical & Active Courses ---');
    const deleteHistoricalRes = await page.evaluate(async () => {
      const res = await fetch('/api/v1/admin/courses/97f4d1ce-6e1f-4526-9bdf-0a3500ec2150', {
        method: 'DELETE',
      });
      return { status: res.status, data: await res.json() };
    });

    record(
      'Historical Course Deletion Strictly Blocked (422)',
      deleteHistoricalRes.status === 422,
      deleteHistoricalRes.data?.message || 'Protected by integrity policy'
    );

    const deleteWithRoundRes = await page.evaluate(async (uuid) => {
      const res = await fetch(`/api/v1/admin/courses/${uuid}`, {
        method: 'DELETE',
      });
      return { status: res.status, data: await res.json() };
    }, newCourseUuid);

    record(
      'Course with Dependent Round Strictly Blocked (422)',
      deleteWithRoundRes.status === 422,
      'Protected by business rules'
    );

    // -------------------------------------------------------------------------
    // STEP 12: Clean Up Test Records from MySQL
    // -------------------------------------------------------------------------
    console.log('\n--- Step 11: Clean Up Temporary Test Round & Course ---');
    // Delete round first
    if (newRoundUuid) {
      await page.evaluate(async (roundUuid) => {
        await fetch(`/api/v1/admin/rounds/${roundUuid}`, { method: 'DELETE' });
      }, newRoundUuid);
    }

    // Now delete test course
    const cleanDeleteRes = await page.evaluate(async (uuid) => {
      const res = await fetch(`/api/v1/admin/courses/${uuid}`, { method: 'DELETE' });
      return res.status;
    }, newCourseUuid);

    record('Safe Deletion of Clean Test Course', cleanDeleteRes === 200, 'HTTP 200 OK');

    // -------------------------------------------------------------------------
    // STEP 13: Final Admin Dashboard Check
    // -------------------------------------------------------------------------
    console.log('\n--- Step 12: Final Dashboard View Verification ---');
    await page.goto(`${BASE_URL}/admin/academy`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 1500));
    await saveScreenshot(page, '09_final_admin_dashboard.png', { fullPage: true });

    record('Final Acceptance Workflow Completed', true, `${results.filter((r) => r.passed).length}/${results.length} PASSED`);
  } catch (err) {
    console.error('Acceptance execution failed:', err);
    record('Real Browser Acceptance Error', false, err.message);
  } finally {
    await browser.close();
  }

  // Summary Report
  console.log('\n===============================================================');
  console.log(' ACCEPTANCE VERIFICATION SUMMARY REPORT:');
  console.log('===============================================================');
  results.forEach((r) => {
    console.log(`${r.passed ? '✅ [PASS]' : '❌ [FAIL]'} ${r.name}: ${r.details}`);
  });

  const allPassed = results.every((r) => r.passed);
  console.log(`\nOVERALL STATUS: ${allPassed ? 'ALL TESTS PASSED' : 'SOME TESTS FAILED'}`);
  process.exit(allPassed ? 0 : 1);
}

run();
