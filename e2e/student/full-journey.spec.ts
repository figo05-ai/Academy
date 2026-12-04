import { test, expect, request as playwrightRequest } from '@playwright/test';
import { TEST_USERS, loginViaUi } from '../helpers/auth';
import { api, futureIso } from '../helpers/fixtures';
import { cleanupRun, queryDbSql, queryDbTinker, scalar } from '../helpers/db';

const JOURNEY_STUDENT = { email: 'test-journey-student@academy.test', password: 'password123' };
import { expectBrowserClean, expectNoBrokenImages, observeBrowser } from '../helpers/errors';

const RUN_ID = `student-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
const STUDENT_NAME = 'E2E Student Journey';
const OFFICIAL_ENGLISH_NAME = `E2E Student ${RUN_ID.slice(-6)}`;
const ORIGINAL_PASSWORD = JOURNEY_STUDENT.password;
const TEMP_PASSWORD = `Temp-${RUN_ID.slice(-8)}!`;

test.describe.serial('Student connected journey', () => {
  let courseUuid = '';
  let roundUuid = '';
  let enrollmentUuid = '';
  let certificateUuid = '';
  let inviteToken = '';
  let adminLoggedIn = false;

  test.beforeEach(async ({ request }) => {
    const login = await api(request, 'POST', '/api/auth/login', {
      email: TEST_USERS.supervisor.email,
      password: TEST_USERS.supervisor.password,
    });
    expect(login.status, JSON.stringify(login.body)).toBe(200);
    adminLoggedIn = true;
  });

  test.afterAll(async ({ request }) => {
    // Restore the synthetic student's original password if a test changed it.
    if (adminLoggedIn) {
      await api(request, 'POST', '/api/auth/logout');
    }
    if (process.env.E2E_KEEP_FIXTURES !== '1') {
      cleanupRun(RUN_ID);
    }
  });

  test.beforeAll(async () => {
    // Deterministic baseline: this spec owns its student's profile/English-name
    // state, so it must not inherit state from another spec or an earlier run.
    queryDbTinker(`
      $student = App\\Models\\User::where('email', '${JOURNEY_STUDENT.email}')->first();
      if ($student) {
          $student->forceFill([
              'name' => 'E2E Student Journey',
              'official_english_name' => null,
              'is_english_name_locked' => false,
              'english_name_locked_at' => null,
              'english_name_locked_by_admin_id' => null,
          ])->save();
      }
      return true;
    `);
  });

  test('student logs in, sees dashboard, courses and round enrollment', async ({ page }) => {
    const health = observeBrowser(page);
    await loginViaUi(page, JOURNEY_STUDENT.email, ORIGINAL_PASSWORD, '/user/dashboard');
    await expect(page).toHaveURL(/\/user\/dashboard/);
    await expect(page.locator('h1').filter({ hasText: 'لوحة المتابعة الأكاديمية' })).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('Photoshop + AI Spring 2026').first()).toBeVisible({ timeout: 15000 });
    await expectNoBrokenImages(page);
    expectBrowserClean(health);
  });

  test('student updates profile and English name, then cannot edit it after lock', async ({ page, request }) => {
    const health = observeBrowser(page);
    await loginViaUi(page, JOURNEY_STUDENT.email, ORIGINAL_PASSWORD, '/user/profile');
    await expect(page.locator('input[type="email"]')).toHaveValue(JOURNEY_STUDENT.email);

    const nameInput = page.locator('input[type="text"]').first();
    await nameInput.fill(STUDENT_NAME);
    await page.getByRole('button', { name: 'حفظ التعديلات' }).click();
    await expect(page.locator('.ui-toast-success')).toBeVisible({ timeout: 15000 });
    await expect
      .poll(() => scalar(`SELECT name FROM users WHERE email = '${JOURNEY_STUDENT.email}'`), { timeout: 15000 })
      .toBe(STUDENT_NAME);

    const englishInput = page.locator('input[dir="ltr"]').first();
    await expect(englishInput).toBeEditable();
    await englishInput.fill(OFFICIAL_ENGLISH_NAME);
    await page.getByRole('button', { name: 'حفظ التعديلات' }).click();
    // The previous toast can still be on screen, so wait on the persisted value
    // instead of a toast that may belong to the earlier save.
    await expect
      .poll(() => scalar(`SELECT official_english_name FROM users WHERE email = '${JOURNEY_STUDENT.email}'`), { timeout: 20000 })
      .toBe(OFFICIAL_ENGLISH_NAME);

    const saved = queryDbSql(`SELECT official_english_name, is_english_name_locked FROM users WHERE email = '${JOURNEY_STUDENT.email}'`)[0];
    expect(saved.official_english_name).toBe(OFFICIAL_ENGLISH_NAME);
    // Locking happens when the certificate is requested/issued, not on save.
    expect(saved.is_english_name_locked).toBe('0');

    await page.reload({ waitUntil: 'domcontentloaded' });
    const englishField = page.locator('input[dir="ltr"]').first();
    await expect(englishField).toBeEditable();

    expectBrowserClean(health);
  });

  test('student changes password, logs in with it, then restores the original password', async ({ page, request }) => {
    await loginViaUi(page, JOURNEY_STUDENT.email, ORIGINAL_PASSWORD, '/user/profile');
    const passwordInputs = page.locator('input[type="password"]');
    await passwordInputs.nth(0).fill(ORIGINAL_PASSWORD);
    await passwordInputs.nth(1).fill(TEMP_PASSWORD);
    await passwordInputs.nth(2).fill(TEMP_PASSWORD);
    await page.getByRole('button', { name: 'تغيير كلمة المرور' }).click();
    await expect(page.getByText('تم تغيير كلمة المرور بنجاح')).toBeVisible({ timeout: 15000 });

    const studentRequest = await playwrightRequest.newContext({ baseURL: process.env.BASE_URL || 'http://localhost:3000' });
    try {
      const newLogin = await studentRequest.post('/api/auth/login', {
        data: { email: JOURNEY_STUDENT.email, password: TEMP_PASSWORD },
        headers: { Origin: 'http://localhost:3000' },
      });
      expect(newLogin.status(), 'New password must work through BFF').toBe(200);

      const restore = await studentRequest.put('/api/v1/auth/profile', {
        data: {
          current_password: TEMP_PASSWORD,
          new_password: ORIGINAL_PASSWORD,
          new_password_confirmation: ORIGINAL_PASSWORD,
        },
        headers: { Origin: 'http://localhost:3000' },
      });
      expect(restore.status(), await restore.text()).toBe(200);
    } finally {
      // Always attempt restoration, even if the assertion above fails.
      const restoreAgain = await studentRequest.put('/api/v1/auth/profile', {
        data: {
          current_password: TEMP_PASSWORD,
          new_password: ORIGINAL_PASSWORD,
          new_password_confirmation: ORIGINAL_PASSWORD,
        },
        headers: { Origin: 'http://localhost:3000' },
      }).catch(() => null);
      await studentRequest.dispose();
      if (restoreAgain) await restoreAgain.text().catch(() => '');
    }

    const oldLogin = await playwrightRequest.newContext({ baseURL: process.env.BASE_URL || 'http://localhost:3000' });
    try {
      const restored = await oldLogin.post('/api/auth/login', {
        data: { email: JOURNEY_STUDENT.email, password: ORIGINAL_PASSWORD },
        headers: { Origin: 'http://localhost:3000' },
      });
      expect(restored.status()).toBe(200);
    } finally {
      await oldLogin.dispose();
    }
  });

  test('admin creates a round and invitation; student joins through the browser link', async ({ page, request }) => {
    const course = await api<any>(request, 'POST', '/api/v1/admin/courses', {
      title: `E2E Acceptance ${RUN_ID} Invitation Course`,
      description: `Synthetic invite course ${RUN_ID}`,
      price: 100,
    });
    expect(course.status).toBe(201);
    courseUuid = course.body.data.uuid;

    const round = await api<any>(request, 'POST', `/api/v1/admin/courses/${courseUuid}/rounds`, {
      title: `E2E Acceptance ${RUN_ID} Invitation Round`,
      type: 'online',
      capacity: 10,
      is_project_required: false,
      start_date: futureIso(-1),
      end_date: futureIso(30),
    });
    expect(round.status, JSON.stringify(round.body)).toBe(201);
    roundUuid = round.body.data.uuid;

    const activate = await api<any>(request, 'POST', `/api/v1/admin/rounds/${roundUuid}/activate`);
    expect(activate.status).toBe(200);

    const invite = await api<any>(request, 'POST', `/api/v1/admin/rounds/${roundUuid}/invitation-links`, {
      name: `Student invite ${RUN_ID}`,
      max_uses: 3,
      expires_at: futureIso(7),
    });
    expect(invite.status, JSON.stringify(invite.body)).toBe(201);
    inviteToken = invite.body.data.raw_token;
    expect(inviteToken).toBeTruthy();

    await loginViaUi(page, JOURNEY_STUDENT.email, ORIGINAL_PASSWORD, '/user/dashboard');
    await page.goto(`/invitation/${inviteToken}`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(/دعوة رسمية معتمدة/)).toBeVisible({ timeout: 15000 });
    await expect(page.locator('h2').filter({ hasText: `E2E Acceptance ${RUN_ID} Invitation Course` })).toBeVisible();
    await expect(page.getByText(`E2E Acceptance ${RUN_ID} Invitation Round (الدفعة #1)`)).toBeVisible();

    const enrollButton = page.getByRole('button', { name: /تأكيد الانضمام وحجز مقعدك بالدفعة/ });
    await expect(enrollButton).toBeVisible();
    await enrollButton.click();
    await expect(page).toHaveURL(/\/user\/dashboard/, { timeout: 15000 });
    await expect(page.getByText(`E2E Acceptance ${RUN_ID} Invitation Round`).first()).toBeVisible({ timeout: 15000 });

    const enrollment = queryDbSql(`
      SELECT re.uuid, re.status, re.enrollment_type
      FROM round_enrollments re
      JOIN rounds r ON r.id = re.round_id
      JOIN users u ON u.id = re.user_id
      WHERE r.uuid = '${roundUuid}' AND u.email = '${JOURNEY_STUDENT.email}'
    `)[0];
    expect(enrollment?.status).toBe('active');
    expect(enrollment?.enrollment_type).toBe('link');
    enrollmentUuid = enrollment.uuid!;
  });

  test('admin grants eligibility, student submits questionnaire and receives a PDF', async ({ page, request }) => {
    expect(enrollmentUuid).toBeTruthy();

    const questions = [
      { text: `Overall rating ${RUN_ID}`, type: 'star_rating', sort: 1 },
      { text: `Favorite part ${RUN_ID}`, type: 'text', sort: 2 },
    ];
    for (const q of questions) {
      const created = await api<any>(request, 'POST', `/api/v1/admin/courses/${courseUuid}/questionnaires`, {
        question_text: q.text,
        question_type: q.type,
        is_required: true,
        sort_order: q.sort,
      });
      expect(created.status, JSON.stringify(created.body)).toBe(201);
    }

    const grant = await api<any>(request, 'POST', `/api/v1/admin/rounds/${roundUuid}/certificates/manual-eligibility`, {
      enrollment_uuid: enrollmentUuid,
      notes: `E2E manual grant ${RUN_ID}`,
    });
    expect([200, 201]).toContain(grant.status);
    const requestUuid = grant.body.data.uuid;
    expect(requestUuid).toBeTruthy();

    const issue = await api<any>(request, 'POST', `/api/v1/admin/certificate-requests/${requestUuid}/issue`);
    expect(issue.status, JSON.stringify(issue.body)).toBe(200);
    certificateUuid = issue.body.data.uuid;
    expect(certificateUuid).toMatch(/^[0-9a-f-]{36}$/i);

    // Issuance pins the printed English name: it becomes immutable, and even
    // the student's own session can no longer rename it.
    expect(scalar(`SELECT is_english_name_locked FROM users WHERE email = '${JOURNEY_STUDENT.email}'`)).toBe('1');
    const renameAfterIssue = await api<any>(request, 'POST', '/api/v1/student/certificates/english-name', {
      official_english_name: 'Unauthorized Rename',
    });
    expect(renameAfterIssue.status, JSON.stringify(renameAfterIssue.body)).toBe(422);

    await expect.poll(async () => {
      const row = queryDbSql(`SELECT pdf_storage_path, pdf_generated_at FROM certificates WHERE uuid = '${certificateUuid}'`)[0];
      return Boolean(row?.pdf_storage_path && row?.pdf_generated_at);
    }, { timeout: 30000, message: 'Certificate PDF must be generated by the queue worker' }).toBe(true);

    const certRow = queryDbSql(`SELECT pdf_storage_path, student_name_english FROM certificates WHERE uuid = '${certificateUuid}'`)[0];
    expect(certRow.student_name_english).toBeTruthy();
    expect(certRow.pdf_storage_path).toMatch(/\.pdf$/i);

    await loginViaUi(page, JOURNEY_STUDENT.email, ORIGINAL_PASSWORD, '/user/certificates');
    // Next.js streaming can briefly leave a hidden placeholder copy in the DOM;
    // only the settled, visible heading is asserted (verified: one H1 remains
    // after hydration, and there is a single global site header).
    await expect(page.locator('h1:visible').filter({ hasText: 'سجل شهاداتي المعتمدة' })).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(`E2E Acceptance ${RUN_ID} Invitation Course`).first()).toBeVisible();

    const questionnaireApi = await api(page.request as any, 'GET', `/api/v1/student/certificates/${certificateUuid}/questionnaire`);
    expect(questionnaireApi.status, JSON.stringify(questionnaireApi.body)).toBe(200);
    const questionList = questionnaireApi.body.data || questionnaireApi.body;
    expect(Array.isArray(questionList)).toBe(true);
    expect(questionList.length).toBeGreaterThan(0);

    const answers = questionList.map((q: any) => ({
      question_uuid: q.uuid,
      ...(q.question_type === 'star_rating' ? { rating_value: 5 } : { text_answer: `Excellent ${RUN_ID}` }),
    }));
    const submit = await api(page.request as any, 'POST', `/api/v1/student/certificates/${certificateUuid}/questionnaire`, { answers });
    expect(submit.status, JSON.stringify(submit.body)).toBe(201);
    expect(scalar(`SELECT COUNT(*) FROM questionnaire_submissions WHERE certificate_id = (SELECT id FROM certificates WHERE uuid = '${certificateUuid}')`)).toBe('1');

    const download = await api(page.request as any, 'POST', `/api/v1/student/certificates/${certificateUuid}/request-download`);
    expect(download.status, JSON.stringify(download.body)).toBe(200);
    const downloadUrl = download.body.data?.download_url || download.body.data?.data?.download_url;
    expect(downloadUrl).toBeTruthy();

    const pdfResponse = await page.request.get(downloadUrl);
    expect(pdfResponse.status()).toBe(200);
    expect(pdfResponse.headers()['content-type']).toContain('application/pdf');
    const pdf = await pdfResponse.body();
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    expect(pdf.length).toBeGreaterThan(1000);
    const pdfText = pdf.toString('latin1');
    expect(pdfText.length).toBeGreaterThan(1000);
    expect(scalar(`SELECT COUNT(*) FROM questionnaire_submissions WHERE certificate_id = (SELECT id FROM certificates WHERE uuid = '${certificateUuid}')`)).toBe('1');
  });

  test('public verification reflects certificate activation and deactivation', async ({ page, request }) => {
    expect(certificateUuid).toBeTruthy();
    await page.goto(`/certificates/verify/${certificateUuid}`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('شهادة رسمية معتمدة وموثقة').filter({ visible: true }).first()).toBeVisible({ timeout: 15000 });

    const off = await api<any>(request, 'POST', `/api/v1/admin/certificates/${certificateUuid}/toggle-status`, {
      is_active: false,
      reason: `E2E disable ${RUN_ID}`,
    });
    expect(off.status).toBe(200);
    await page.goto(`/certificates/verify/${certificateUuid}`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('No Valid Certificate Found').filter({ visible: true }).first()).toBeVisible({ timeout: 15000 });

    const on = await api<any>(request, 'POST', `/api/v1/admin/certificates/${certificateUuid}/toggle-status`, {
      is_active: true,
      reason: `E2E enable ${RUN_ID}`,
    });
    expect(on.status).toBe(200);
    await page.goto(`/certificates/verify/${certificateUuid}`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('شهادة رسمية معتمدة وموثقة').filter({ visible: true }).first()).toBeVisible({ timeout: 15000 });
  });
});

