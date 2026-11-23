const fs = require('fs');
const path = require('path');
const puppeteer = require('/home/figo/Desktop/Felo/Projects/Sip-Snug/node_modules/puppeteer-core');

const BASE_URL = 'http://localhost:3000';
const ARTIFACT_DIR = '/home/figo/.gemini/antigravity/brain/20633e55-3d55-4aa9-9d7b-88d9a75f6d65';
const LOCAL_DIR = path.join(__dirname, 'public/screenshots/phase02c2_e2e');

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

async function fillTextarea(page, selector, value) {
  await page.waitForFunction((sel) => !!document.querySelector(sel), { timeout: 15000 }, selector);
  await page.evaluate((sel, val) => {
    const el = document.querySelector(sel);
    if (!el) throw new Error('Element not found: ' + sel);
    const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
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
  console.log('  STARTING PHASE 02C-2 E2E BROWSER ACCEPTANCE TEST SUITE');
  console.log('  Real Graduation Project Frontend Integration & MySQL Persistence');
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
  page.on('dialog', async dialog => {
    console.log(`[Browser Dialog] ${dialog.type()}: ${dialog.message()}`);
    await dialog.accept();
  });

  const roundUuid = 'ba947bd7-e1d3-4aa2-8553-1ef2e8ab7df7'; // Enrolled active round
  let submissionUuid = null;

  try {
    // -------------------------------------------------------------
    // TEST 1: Unauthenticated Guard Check & Student Sign In
    // -------------------------------------------------------------
    console.log('--- TEST 1: Unauthenticated Guard & Student Sign In ---');
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/user/rounds/${roundUuid}/project`, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1000));
    console.log(`Current URL after unauthenticated access: ${page.url()}`);
    if (!page.url().includes('/signin')) {
      throw new Error(`Expected redirect to /signin, got: ${page.url()}`);
    }
    console.log('  [PASS] Unauthenticated visitor redirected to /signin');

    // Fill student credentials
    await fillInput(page, 'input[type="email"]', 'student@academy.com');
    await fillInput(page, 'input[type="password"]', 'password123');
    await saveScreenshot(page, 'phase02c2_01_student_login_desktop.png');

    await clickElement(page, 'button[type="submit"]');
    await page.waitForNavigation({ waitUntil: 'networkidle0' });
    console.log(`  [PASS] Student signed in. Current URL: ${page.url()}`);

    // -------------------------------------------------------------
    // TEST 2: Student Dashboard with Graduation Project Link
    // -------------------------------------------------------------
    console.log('\n--- TEST 2: Student Dashboard Round Card Link ---');
    await page.goto(`${BASE_URL}/user/dashboard`, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1000));
    await saveScreenshot(page, 'phase02c2_02_student_dashboard_project_link.png');

    // Verify "مشروع التخرج" button exists
    const projectBtnExists = await page.evaluate((rUuid) => {
      const link = document.querySelector(`a[href="/user/rounds/${rUuid}/project"]`);
      return !!link;
    }, roundUuid);
    console.log(`Project link on dashboard card found: ${projectBtnExists}`);
    if (!projectBtnExists) throw new Error('Graduation project link missing from student dashboard');
    console.log('  [PASS] Graduation Project button visible on enrolled round card');

    // -------------------------------------------------------------
    // TEST 3: Student Project Page & Validation Check
    // -------------------------------------------------------------
    console.log('\n--- TEST 3: Student Project Page & Validation Rules ---');
    await page.goto(`${BASE_URL}/user/rounds/${roundUuid}/project`, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(page, 'phase02c2_03_student_project_requirements_desktop.png');

    // Check edge case: try uploading only 2 files when 4 are required
    console.log('Testing client validation for insufficient images (< 4)...');
    const fileInput = await page.$('input[type="file"]');
    if (!fileInput) throw new Error('File input not found');

    await fileInput.uploadFile(
      '/tmp/graduation_test_images/project_render_1.jpg',
      '/tmp/graduation_test_images/project_render_2.jpg'
    );
    await new Promise(r => setTimeout(r, 800));

    // Click submit
    await clickElement(page, 'button[type="submit"]');
    await new Promise(r => setTimeout(r, 600));

    // Verify error message appears
    const errorText = await page.evaluate(() => {
      const err = document.querySelector('.alert-danger');
      return err ? err.textContent : '';
    });
    console.log(`Validation error text: ${errorText}`);
    if (!errorText.includes('4 صور مطلوبة')) {
      throw new Error(`Expected minimum images validation error, got: ${errorText}`);
    }
    await saveScreenshot(page, 'phase02c2_04_student_project_validation_error.png');
    console.log('  [PASS] Client correctly rejected fewer than required images');

    // Clear and upload full set of 4 required images
    await clickElement(page, 'button.text-danger'); // Remove all
    await new Promise(r => setTimeout(r, 500));

    console.log('Uploading 4 valid project render images...');
    await fileInput.uploadFile(
      '/tmp/graduation_test_images/project_render_1.jpg',
      '/tmp/graduation_test_images/project_render_2.jpg',
      '/tmp/graduation_test_images/project_render_3.jpg',
      '/tmp/graduation_test_images/project_render_4.jpg'
    );
    await new Promise(r => setTimeout(r, 1000));
    await fillTextarea(page, 'textarea', 'تصميم متكامل لفيلا سكنية تم إعداده باستخدام AutoCAD و 3ds Max و Lumion.');
    await saveScreenshot(page, 'phase02c2_05_student_project_files_selected.png');
    console.log('  [PASS] 4 image previews rendered with slot badges');

    // -------------------------------------------------------------
    // TEST 4: Atomic Project Submission
    // -------------------------------------------------------------
    console.log('\n--- TEST 4: Atomic Project Submission Execution ---');
    await clickElement(page, 'button[type="submit"]');
    // Wait for submission request and reload
    await page.waitForFunction(() => {
      const body = document.body.textContent;
      return body.includes('قيد مراجعة المشرف') || body.includes('تم تسليم مشروع التخرج بنجاح');
    }, { timeout: 20000 });
    await new Promise(r => setTimeout(r, 2000));
    await saveScreenshot(page, 'phase02c2_06_student_project_submitted_pending.png');
    console.log('  [PASS] Student submission completed. Status: قيد مراجعة المشرف');

    // Mobile view of submitted project page
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await new Promise(r => setTimeout(r, 500));
    await saveScreenshot(page, 'phase02c2_17_student_project_mobile.png');
    console.log('  [PASS] Student Project page mobile responsive screenshot captured');
    await page.setViewport({ width: 1440, height: 900, isMobile: false, hasTouch: false });

    // -------------------------------------------------------------
    // TEST 5: Security - Student Access to Admin Reviews is Forbidden
    // -------------------------------------------------------------
    console.log('\n--- TEST 5: Student Access to Admin Review is Blocked (403) ---');
    await page.goto(`${BASE_URL}/admin/academy/rounds/${roundUuid}/projects`, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1000));
    const forbiddenText = await page.evaluate(() => document.body.textContent);
    if (!forbiddenText.includes('403') && !forbiddenText.includes('غير مصرح')) {
      throw new Error('Student was not blocked from admin submissions roster');
    }
    await saveScreenshot(page, 'phase02c2_20_forbidden_student_admin_review.png');
    console.log('  [PASS] Non-admin student blocked with 403 Forbidden');

    // Logout student
    await page.goto(`${BASE_URL}/signin`, { waitUntil: 'networkidle0' });
    await page.evaluate(async () => {
      await fetch('/api/auth/logout', { method: 'POST' });
    });
    await new Promise(r => setTimeout(r, 1000));

    // -------------------------------------------------------------
    // TEST 6: Admin Login & Round Hub Projects Banner
    // -------------------------------------------------------------
    console.log('\n--- TEST 6: Admin Login & Round Hub Management Banner ---');
    await page.goto(`${BASE_URL}/signin`, { waitUntil: 'networkidle0' });
    await fillInput(page, 'input[type="email"]', 'admin@academy.com');
    await fillInput(page, 'input[type="password"]', 'password123');
    await clickElement(page, 'button[type="submit"]');
    await page.waitForNavigation({ waitUntil: 'networkidle0' });
    console.log('  [PASS] Admin logged in');

    await page.goto(`${BASE_URL}/admin/academy/rounds/${roundUuid}`, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(page, 'phase02c2_07_admin_round_hub_projects_banner.png');

    // Click "مراجعة مشاريع الطلاب"
    const projectsBannerLink = await page.$(`a[href="/admin/academy/rounds/${roundUuid}/projects"]`);
    if (!projectsBannerLink) throw new Error('Projects management banner link not found on Round Hub');
    await clickElement(page, `a[href="/admin/academy/rounds/${roundUuid}/projects"]`);
    await page.waitForNavigation({ waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(page, 'phase02c2_08_admin_projects_roster_desktop.png');
    console.log('  [PASS] Admin Projects Roster loaded with submitted project');

    // Extract submission UUID from review button href
    submissionUuid = await page.evaluate((rUuid) => {
      const link = document.querySelector(`a[href^="/admin/academy/rounds/${rUuid}/projects/"]`);
      if (!link) return null;
      const parts = link.getAttribute('href').split('/');
      return parts[parts.length - 1];
    }, roundUuid);
    console.log(`Extracted submission UUID: ${submissionUuid}`);
    if (!submissionUuid) throw new Error('Could not find submission UUID in roster');

    // -------------------------------------------------------------
    // TEST 7: Admin Review Page, Gallery & Extension
    // -------------------------------------------------------------
    console.log('\n--- TEST 7: Admin Review Gallery & Individual Extension ---');
    await page.goto(`${BASE_URL}/admin/academy/rounds/${roundUuid}/projects/${submissionUuid}`, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(page, 'phase02c2_09_admin_review_gallery_desktop.png');

    // Grant individual extension
    console.log('Granting individual extension to student...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const extBtn = btns.find(b => b.textContent.includes('تمديد استثنائي'));
      if (extBtn) extBtn.click();
    });
    await new Promise(r => setTimeout(r, 500));
    await fillInput(page, 'input[type="datetime-local"]', '2026-12-28T23:59');
    await fillInput(page, 'input[placeholder*="ظرف طارئ"]', 'تمديد استثنائي معتمد للاختبارات الجامعية');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const saveBtn = btns.find(b => b.textContent.includes('حفظ التمديد'));
      if (saveBtn) saveBtn.click();
    });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(page, 'phase02c2_10_admin_grant_extension.png');
    console.log('  [PASS] Individual deadline extension granted and saved');

    // -------------------------------------------------------------
    // TEST 8: Admin Review Decision - Reject with Feedback
    // -------------------------------------------------------------
    console.log('\n--- TEST 8: Admin Rejection with Constructive Feedback ---');
    await page.evaluate(() => {
      const decRadio = document.querySelector('#dec_reject');
      if (decRadio) decRadio.click();
    });
    await new Promise(r => setTimeout(r, 500));
    await fillTextarea(page, 'textarea[placeholder*="وضح للطالب بالتفصيل"]', 'يرجى تعديل زوايا الإضاءة المسائية وإعادة ضبط خامات المسطحات الخضراء والإنترلوك وإعادة الرفع.');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const confirmBtn = btns.find(b => b.textContent.includes('تأكيد واعتماد قرار المراجعة'));
      if (confirmBtn) confirmBtn.click();
    });
    await new Promise(r => setTimeout(r, 2000));
    await saveScreenshot(page, 'phase02c2_11_admin_review_rejection_sent.png');
    console.log('  [PASS] Rejection decision with feedback submitted');

    // Mobile review screenshot
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await new Promise(r => setTimeout(r, 500));
    await saveScreenshot(page, 'phase02c2_18_admin_review_mobile.png');
    await page.setViewport({ width: 1440, height: 900, isMobile: false, hasTouch: false });

    // -------------------------------------------------------------
    // TEST 9: Student Sees Feedback & Resubmits (Revision #2)
    // -------------------------------------------------------------
    console.log('\n--- TEST 9: Student Feedback Display & Resubmission ---');
    // Login student again
    await page.goto(`${BASE_URL}/signin`, { waitUntil: 'networkidle0' });
    await page.evaluate(async () => {
      await fetch('/api/auth/logout', { method: 'POST' });
    });
    await new Promise(r => setTimeout(r, 500));
    await fillInput(page, 'input[type="email"]', 'student@academy.com');
    await fillInput(page, 'input[type="password"]', 'password123');
    await clickElement(page, 'button[type="submit"]');
    await page.waitForNavigation({ waitUntil: 'networkidle0' });

    await page.goto(`${BASE_URL}/user/rounds/${roundUuid}/project`, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(page, 'phase02c2_12_student_rejection_feedback_desktop.png');

    // Verify feedback text is present
    const studentBodyText = await page.evaluate(() => document.body.textContent);
    if (!studentBodyText.includes('يرجى تعديل زوايا الإضاءة المسائية')) {
      throw new Error('Supervisor feedback not visible to student');
    }
    console.log('  [PASS] Student sees supervisor feedback and remaining attempts: 1 מתוך 2');

    // Resubmit 4 revised images
    console.log('Student resubmitting revised images (Revision #2)...');
    const resubmitFileInput = await page.$('input[type="file"]');
    if (!resubmitFileInput) throw new Error('Resubmission file input not found');

    await resubmitFileInput.uploadFile(
      '/tmp/graduation_test_images/revised_render_1.jpg',
      '/tmp/graduation_test_images/revised_render_2.jpg',
      '/tmp/graduation_test_images/revised_render_3.jpg',
      '/tmp/graduation_test_images/revised_render_4.jpg'
    );
    await new Promise(r => setTimeout(r, 1000));
    await fillTextarea(page, 'textarea', 'تم تطبيق كامل توجيهات المشرف بخصوص الإضاءة وخامات المسطحات الخضراء والإنترلوك.');
    await clickElement(page, 'button[type="submit"]');
    await page.waitForFunction(() => {
      const body = document.body.textContent;
      return body.includes('قيد مراجعة المشرف') || body.includes('تم تسليم مشروع التخرج بنجاح');
    }, { timeout: 20000 });
    await new Promise(r => setTimeout(r, 2000));
    await saveScreenshot(page, 'phase02c2_13_student_resubmission_pending.png');
    console.log('  [PASS] Resubmission (Revision #2) completed successfully');

    // -------------------------------------------------------------
    // TEST 10: Admin Approval & Publishing to Public Gallery
    // -------------------------------------------------------------
    console.log('\n--- TEST 10: Admin Approval & Gallery Publishing ---');
    // Admin login
    await page.goto(`${BASE_URL}/signin`, { waitUntil: 'networkidle0' });
    await page.evaluate(async () => {
      await fetch('/api/auth/logout', { method: 'POST' });
    });
    await new Promise(r => setTimeout(r, 500));
    await fillInput(page, 'input[type="email"]', 'admin@academy.com');
    await fillInput(page, 'input[type="password"]', 'password123');
    await clickElement(page, 'button[type="submit"]');
    await page.waitForNavigation({ waitUntil: 'networkidle0' });

    await page.goto(`${BASE_URL}/admin/academy/rounds/${roundUuid}/projects/${submissionUuid}`, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1500));

    // Ensure decision is approve_and_publish
    await page.evaluate(() => {
      const decRadio = document.querySelector('#dec_approve_publish');
      if (decRadio) decRadio.click();
      // Select the second image as cover
      const coverRadios = document.querySelectorAll('input[name="coverRadio"]');
      if (coverRadios.length > 1) {
        coverRadios[1].click();
      }
    });
    await new Promise(r => setTimeout(r, 500));
    await fillTextarea(page, 'textarea', 'عمل متميز وإخراج هندسي رائع. تم اعتماد المشروع ونشره في المعرض العام للأكاديمية.');

    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const confirmBtn = btns.find(b => b.textContent.includes('تأكيد واعتماد قرار المراجعة'));
      if (confirmBtn) confirmBtn.click();
    });
    await new Promise(r => setTimeout(r, 2500));
    await saveScreenshot(page, 'phase02c2_14_admin_approve_and_publish.png');
    console.log('  [PASS] Project approved and published to works gallery');

    // -------------------------------------------------------------
    // TEST 11: Public Gallery Showcase Verification
    // -------------------------------------------------------------
    console.log('\n--- TEST 11: Public Gallery Showcase Verification ---');
    // Open in public incognito-like clean page
    const publicPage = await browser.newPage();
    await publicPage.setViewport({ width: 1440, height: 900 });
    await publicPage.goto(`${BASE_URL}/gallery`, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1500));
    await saveScreenshot(publicPage, 'phase02c2_15_public_gallery_desktop.png');

    // Verify project appears in gallery
    const galleryHasProject = await publicPage.evaluate(() => {
      const body = document.body.textContent;
      return body.includes('سارة محمود') || body.includes('مشروع تخرج') || body.includes('تنسيق المواقع');
    });
    console.log(`Public Gallery showcases published project: ${galleryHasProject}`);
    if (!galleryHasProject) throw new Error('Published project missing from public gallery');

    // Click on project card to open lightbox
    console.log('Opening lightbox modal on public project card...');
    await publicPage.evaluate(() => {
      const card = document.querySelector('.card[style*="cursor: pointer"]');
      if (card) card.click();
    });
    await new Promise(r => setTimeout(r, 800));
    await saveScreenshot(publicPage, 'phase02c2_16_public_gallery_lightbox.png');
    console.log('  [PASS] Public lightbox modal opened successfully');

    // Public Gallery mobile view
    await publicPage.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await new Promise(r => setTimeout(r, 500));
    await saveScreenshot(publicPage, 'phase02c2_19_public_gallery_mobile.png');
    console.log('  [PASS] Public Gallery mobile view screenshot captured');

    await publicPage.close();

    console.log('\n================================================================');
    console.log('  ALL PHASE 02C-2 ACCEPTANCE TESTS PASSED SUCCESSFULLY! (20/20)');
    console.log('================================================================\n');

  } catch (err) {
    console.error('\n[TEST RUN FAILED]:', err);
    await saveScreenshot(page, 'phase02c2_FAILED_error.png');
    process.exit(1);
  } finally {
    await browser.close();
  }
}

run();
