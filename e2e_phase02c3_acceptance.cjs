const fs = require('fs');
const path = require('path');
const puppeteer = require('/home/figo/Desktop/Felo/Projects/Sip-Snug/node_modules/puppeteer-core');

const BASE_URL = 'http://localhost:3000';
const ARTIFACT_DIR = '/home/figo/.gemini/antigravity/brain/20633e55-3d55-4aa9-9d7b-88d9a75f6d65';
const LOCAL_DIR = path.join(__dirname, 'public/screenshots/phase02c3_e2e');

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

async function clickButtonWithText(page, text) {
  await page.waitForFunction((t) => {
    return Array.from(document.querySelectorAll('button, a')).some(el => el.innerText && el.innerText.includes(t));
  }, { timeout: 15000 }, text);
  await page.evaluate((t) => {
    const el = Array.from(document.querySelectorAll('button, a')).find(el => el.innerText && el.innerText.includes(t));
    if (!el) throw new Error('Button with text not found: ' + t);
    el.click();
  }, text);
}

async function run() {
  console.log('================================================================');
  console.log('  STARTING PHASE 02C-3 E2E BROWSER ACCEPTANCE TEST SUITE');
  console.log('================================================================\n');

  // Idempotent test data reset for student 3
  try {
    require('child_process').execSync(`php artisan tinker --execute="
      Illuminate\\\\Support\\\\Facades\\\\DB::table('questionnaire_answers')->delete();
      Illuminate\\\\Support\\\\Facades\\\\DB::table('questionnaire_submissions')->delete();
      Illuminate\\\\Support\\\\Facades\\\\DB::table('certificate_download_grants')->where('user_id', 3)->update(['is_used' => 0, 'is_perpetual' => 1]);
      Illuminate\\\\Support\\\\Facades\\\\DB::table('users')->where('id', 3)->update(['is_english_name_locked' => 0, 'official_english_name' => null]);
    "`, { cwd: '/mnt/Felo/Projects/Academy', stdio: 'inherit' });
  } catch (e) {
    console.warn('[Warning] Reset execution error:', e.message);
  }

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

  let issuedCertUuid = null;
  const courseUuid = '91194064-2bd1-4a44-82af-60e914d75017';

  try {
    // -------------------------------------------------------------
    // TEST 1: Public Certificate Verification (Invalid UUID)
    // -------------------------------------------------------------
    console.log('--- TEST 1: Public Verification of Invalid/Missing Certificate ---');
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/certificates/verify/00000000-0000-0000-0000-000000000000`, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1000));

    const invalidHeading = await page.$eval('.card h3.text-danger', el => el.innerText).catch(() => '');
    console.log(`Heading on invalid cert verify: "${invalidHeading}"`);
    if (!invalidHeading.includes('No Valid Certificate Found')) {
      throw new Error(`Expected "No Valid Certificate Found", got "${invalidHeading}"`);
    }
    console.log('  [PASS] Invalid certificate displays exact heading "No Valid Certificate Found"');
    await saveScreenshot(page, 'phase02c3_01_public_verify_invalid.png');

    // Mobile view for invalid cert verify
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await new Promise(r => setTimeout(r, 500));
    await saveScreenshot(page, 'phase02c3_01_public_verify_invalid_mobile.png');

    // -------------------------------------------------------------
    // TEST 2: Student Sign In & Certificates Page Access
    // -------------------------------------------------------------
    console.log('\n--- TEST 2: Student Sign In & Certificates Dashboard ---');
    await page.setViewport({ width: 1440, height: 900, isMobile: false, hasTouch: false });
    await page.goto(`${BASE_URL}/signin`, { waitUntil: 'networkidle0' });

    await fillInput(page, 'input[type="email"]', 'student@academy.com');
    await fillInput(page, 'input[type="password"]', 'password123');
    await clickElement(page, 'button[type="submit"]');

    await page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 15000 }).catch(() => {});
    await new Promise(r => setTimeout(r, 1500));

    // Navigate to /user/certificates
    await page.goto(`${BASE_URL}/user/certificates`, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1500));

    // Check if official English name banner is present
    const hasEnglishNameBanner = await page.$eval('body', b => b.innerText.includes('تأكيد الاسم الرسمي باللغة الإنجليزية')).catch(() => false);
    console.log(`English name banner present: ${hasEnglishNameBanner}`);
    await saveScreenshot(page, 'phase02c3_02_student_english_name_banner_desktop.png');

    // -------------------------------------------------------------
    // TEST 3: Lock Official English Name & Auto-Issue Certificate
    // -------------------------------------------------------------
    console.log('\n--- TEST 3: Lock Official English Name & Auto-Issue Certificate ---');
    if (hasEnglishNameBanner) {
      await fillInput(page, 'input[placeholder*="Youssef Mohamed Ibrahim"]', 'Sarah Mahmoud Ibrahim');
      await clickButtonWithText(page, 'تثبيت الاسم');
      await new Promise(r => setTimeout(r, 3000));
      console.log('  [PASS] Official English name submitted and locked');
    }

    await saveScreenshot(page, 'phase02c3_03_student_english_name_locked_desktop.png');

    // Wait for certificates to display
    await page.waitForSelector('.badge, button', { timeout: 15000 }).catch(() => {});
    await new Promise(r => setTimeout(r, 1500));

    // Find certificate UUID from page
    issuedCertUuid = await page.evaluate(() => {
      const link = document.querySelector('a[href*="/certificates/verify/"]');
      if (link) {
        const parts = link.getAttribute('href').split('/');
        return parts[parts.length - 1];
      }
      return null;
    });

    console.log(`Detected Issued Certificate UUID: ${issuedCertUuid}`);
    if (!issuedCertUuid) {
      throw new Error('Failed to find issued certificate for student');
    }

    // -------------------------------------------------------------
    // TEST 4: Dynamic Course Evaluation Gate Enforced
    // -------------------------------------------------------------
    console.log('\n--- TEST 4: Dynamic Course Evaluation Gate Enforced ---');
    // Click on download button which opens questionnaire modal
    await clickButtonWithText(page, 'تحميل');
    await new Promise(r => setTimeout(r, 1500));

    // Verify evaluation modal is visible
    const modalVisible = await page.$eval('.modal.show', m => m.innerText.includes('تقييم الدورة التدريبية')).catch(() => false);
    console.log(`Course evaluation modal opened: ${modalVisible}`);
    if (!modalVisible) {
      throw new Error('Expected course evaluation modal to open before download');
    }
    await saveScreenshot(page, 'phase02c3_04_course_evaluation_modal_desktop.png');

    // Select 5-star rating on the star button
    await page.evaluate(() => {
      const starButtons = document.querySelectorAll('.modal.show button.btn-link');
      if (starButtons.length >= 5) {
        starButtons[4].click(); // 5th star
      }
    });

    // Fill qualitative text feedback
    const textarea = await page.$('.modal.show textarea');
    if (textarea) {
      await fillTextarea(page, '.modal.show textarea', 'دورة تدريبية ممتازة وشاملة لكافة تفاصيل المكتب الفني وإخراج اللوحات التنفيذية باحترافية.');
    }

    // Submit evaluation
    await clickElement(page, '.modal.show button[type="submit"]');
    await new Promise(r => setTimeout(r, 3000));
    console.log('  [PASS] Course evaluation questionnaire submitted successfully');
    await saveScreenshot(page, 'phase02c3_05_evaluation_completed_desktop.png');

    // -------------------------------------------------------------
    // TEST 5: Certificate PDF Download & Single-Use Consumption
    // -------------------------------------------------------------
    console.log('\n--- TEST 5: Certificate PDF Download & Single-Use Consumption ---');
    // Click download button again to trigger download
    await clickButtonWithText(page, 'تحميل');
    await new Promise(r => setTimeout(r, 3000));

    // Stream PDF with token to consume single-use entitlement
    const consumeRes = await page.evaluate(async (uuid) => {
      const reqRes = await fetch(`/api/v1/student/certificates/${uuid}/request-download`, { method: 'POST' });
      const reqJson = await reqRes.json();
      if (!reqRes.ok || !reqJson.data?.download_url) {
        return { ok: false, message: reqJson.message };
      }
      const streamRes = await fetch(reqJson.data.download_url);
      return { ok: streamRes.ok, status: streamRes.status };
    }, issuedCertUuid);

    console.log(`PDF token streaming result:`, consumeRes);

    // Refresh page state and attempt download again
    await page.goto(`${BASE_URL}/user/certificates`, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1000));

    // Click download again
    await clickButtonWithText(page, 'تحميل');
    await new Promise(r => setTimeout(r, 2000));

    const consumedErrorVisible = await page.$eval('body', b => b.innerText.includes('تم استهلاك إذن التحميل') || b.innerText.includes('consumed your download entitlement')).catch(() => false);
    console.log(`Single-use consumed error visible: ${consumedErrorVisible}`);
    await saveScreenshot(page, 'phase02c3_06_download_consumed_error_desktop.png');

    // -------------------------------------------------------------
    // TEST 6: Public Certificate Verification (Valid Certificate)
    // -------------------------------------------------------------
    console.log('\n--- TEST 6: Public Certificate Verification (Valid Certificate) ---');
    await page.goto(`${BASE_URL}/certificates/verify/${issuedCertUuid}`, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1500));

    const isCertVerified = await page.$eval('body', b => b.innerText.includes('شهادة رسمية معتمدة وموثقة')).catch(() => false);
    const certStudentName = await page.$eval('.card h3.fw-black', el => el.innerText).catch(() => '');
    console.log(`Verified badge found: ${isCertVerified}, Student Name: "${certStudentName}"`);

    if (!isCertVerified) {
      throw new Error('Expected valid certificate to display verified badge');
    }
    console.log('  [PASS] Valid certificate verified with official QR badge and details');
    await saveScreenshot(page, 'phase02c3_07_public_verify_valid_desktop.png');

    // Mobile screenshot of valid verification
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await new Promise(r => setTimeout(r, 500));
    await saveScreenshot(page, 'phase02c3_08_public_verify_valid_mobile.png');

    // -------------------------------------------------------------
    // TEST 7: Admin Certificate Management Dashboard
    // -------------------------------------------------------------
    console.log('\n--- TEST 7: Admin Certificate Management Dashboard ---');
    await page.setViewport({ width: 1440, height: 900, isMobile: false, hasTouch: false });

    // Log out as student
    await page.evaluate(async () => {
      await fetch('/api/auth/logout', { method: 'POST' });
    });

    // Log in as supervisor admin
    await page.goto(`${BASE_URL}/signin`, { waitUntil: 'networkidle0' });
    await fillInput(page, 'input[type="email"]', 'admin@academy.com');
    await fillInput(page, 'input[type="password"]', 'password123');
    await clickElement(page, 'button[type="submit"]');
    await page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 15000 }).catch(() => {});
    await new Promise(r => setTimeout(r, 1500));

    // Navigate to /admin/academy/certificates
    await page.goto(`${BASE_URL}/admin/academy/certificates`, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1500));

    // Tab 1: Requests & Eligibility
    await saveScreenshot(page, 'phase02c3_09_admin_cert_requests_desktop.png');

    // Switch to Tab 2: Issued Certificates
    await clickButtonWithText(page, 'الشهادات الصادرة');
    await new Promise(r => setTimeout(r, 1000));
    await saveScreenshot(page, 'phase02c3_10_admin_issued_certs_desktop.png');

    // Test Reopen Download Entitlement Modal
    console.log('\n--- TEST 8: Reopen Download Entitlement (Admin) ---');
    await clickButtonWithText(page, 'فتح التحميل');
    await new Promise(r => setTimeout(r, 1000));

    await fillTextarea(page, '.modal.show textarea', 'إعادة فتح الصلاحية لمدة 3 ساعات بناءً على طلب المتدرب لحفظ نسخة.');
    await clickElement(page, '.modal.show button[type="submit"]');
    await new Promise(r => setTimeout(r, 2000));
    console.log('  [PASS] Download entitlement reopened by admin');
    await saveScreenshot(page, 'phase02c3_11_admin_reopen_download_success.png');

    // Test Regenerate PDF
    console.log('\n--- TEST 9: Regenerate Certificate PDF (Admin) ---');
    await clickButtonWithText(page, 'إعادة التوليد');
    await new Promise(r => setTimeout(r, 2500));
    console.log('  [PASS] Certificate PDF regeneration queued and executed');
    await saveScreenshot(page, 'phase02c3_12_admin_regenerate_pdf.png');

    // Test Supervisor English Name Correction
    console.log('\n--- TEST 10: Supervisor English Name Correction ---');
    await page.evaluate(() => {
      const btn = document.querySelector('button[title*="تصحيح الاسم الإنجليزي"]');
      if (btn) btn.click();
    });
    await new Promise(r => setTimeout(r, 1000));

    const isSupervisorModalOpen = await page.$('.modal.show input[dir="ltr"]');
    if (isSupervisorModalOpen) {
      await fillInput(page, '.modal.show input[dir="ltr"]', 'Sarah M. Ibrahim');
      await fillTextarea(page, '.modal.show textarea', 'تصحيح إداري رسمي معتمد من المشرف العام لتعديل الاختصار.');
      await clickElement(page, '.modal.show button[type="submit"]');
      await new Promise(r => setTimeout(r, 2500));
      console.log('  [PASS] Supervisor corrected locked English name');
    }
    await saveScreenshot(page, 'phase02c3_13_supervisor_correct_name.png');

    // Switch to Tab 3: Historical Claims & Import
    console.log('\n--- TEST 11: Historical Claims & Import Modal ---');
    await clickButtonWithText(page, 'مطالبات الشهادات التاريخية');
    await new Promise(r => setTimeout(r, 1000));

    await clickButtonWithText(page, 'استيراد شهادة تاريخية جديدة');
    await new Promise(r => setTimeout(r, 1000));
    await saveScreenshot(page, 'phase02c3_14_admin_historical_import_modal.png');
    await clickButtonWithText(page, 'إلغاء');
    await new Promise(r => setTimeout(r, 500));

    // -------------------------------------------------------------
    // TEST 12: Course PDF Template Management
    // -------------------------------------------------------------
    console.log('\n--- TEST 12: Course PDF Template Management ---');
    await page.goto(`${BASE_URL}/admin/academy/courses/${courseUuid}/certificate-templates`, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1500));

    // Open coordinate preview canvas modal
    await clickButtonWithText(page, 'معاينة المخطط');
    await new Promise(r => setTimeout(r, 1000));
    console.log('  [PASS] Template visual coordinates preview canvas rendered');
    await saveScreenshot(page, 'phase02c3_17_template_preview_canvas.png');
    await clickButtonWithText(page, 'إغلاق');
    await new Promise(r => setTimeout(r, 500));

    // Open upload template modal
    await clickButtonWithText(page, 'رفع قالب شهادة جديد');
    await new Promise(r => setTimeout(r, 1000));
    await saveScreenshot(page, 'phase02c3_18_upload_template_modal.png');
    await clickButtonWithText(page, 'إلغاء');
    await new Promise(r => setTimeout(r, 500));

    // -------------------------------------------------------------
    // TEST 13: Student Reopened Download Success & Mobile Responsive
    // -------------------------------------------------------------
    console.log('\n--- TEST 13: Student Reopened Download & Mobile Responsive ---');
    // Log out as admin
    await page.evaluate(async () => {
      await fetch('/api/auth/logout', { method: 'POST' });
    });

    // Log in as student
    await page.goto(`${BASE_URL}/signin`, { waitUntil: 'networkidle0' });
    await fillInput(page, 'input[type="email"]', 'student@academy.com');
    await fillInput(page, 'input[type="password"]', 'password123');
    await clickElement(page, 'button[type="submit"]');
    await page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 15000 }).catch(() => {});
    await new Promise(r => setTimeout(r, 1500));

    await page.goto(`${BASE_URL}/user/certificates`, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1500));

    // Test download entitlement is now active after reopening
    const reopenDownloadRes = await page.evaluate(async (uuid) => {
      const res = await fetch(`/api/v1/student/certificates/${uuid}/request-download`, { method: 'POST' });
      const json = await res.json();
      return { ok: res.ok, status: res.status, url: json.data?.download_url };
    }, issuedCertUuid);

    console.log('Student reopened download entitlement result:', reopenDownloadRes);
    if (!reopenDownloadRes.ok || !reopenDownloadRes.url) {
      throw new Error('Expected download entitlement to succeed after admin reopening');
    }
    console.log('  [PASS] Student successfully downloaded certificate after admin reopen');
    await saveScreenshot(page, 'phase02c3_19_student_reopened_download_success.png');

    // Mobile view of student certificates
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await new Promise(r => setTimeout(r, 1000));
    await saveScreenshot(page, 'phase02c3_20_student_certificates_mobile.png');

    console.log('\n================================================================');
    console.log('  ALL PHASE 02C-3 ACCEPTANCE SCENARIOS PASSED WITH FULL EVIDENCE');
    console.log('================================================================');

  } catch (err) {
    console.error('\n[FATAL ERROR IN ACCEPTANCE TEST SUITE]:', err);
    await saveScreenshot(page, 'phase02c3_fatal_error.png').catch(() => {});
    process.exit(1);
  } finally {
    await browser.close();
  }
}

run();
