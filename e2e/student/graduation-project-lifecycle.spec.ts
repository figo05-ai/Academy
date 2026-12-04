import { test, expect, request as playwrightRequest } from '@playwright/test';
import { TEST_USERS, loginViaUi } from '../helpers/auth';
import { api } from '../helpers/fixtures';
import { cleanupRun, queryDbSql, scalar } from '../helpers/db';
import { expectBrowserClean, expectNoBrokenImages, observeBrowser } from '../helpers/errors';

const RUN_ID = `project-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
const FIXTURES = '/mnt/Felo/Projects/Academy/e2e/fixtures';

test.describe.serial('Graduation project lifecycle', () => {
  let courseUuid = '';
  let roundUuid = '';
  let submissionUuid = '';
  let coverFileUuid = '';
  let adminToken = '';
  let studentToken = '';

  test.beforeAll(async ({ playwright }) => {
    const backend = await playwright.request.newContext({ baseURL: 'http://127.0.0.1:8000' });
    const admin = await backend.post('/api/v1/auth/login', {
      data: { email: TEST_USERS.supervisor.email, password: TEST_USERS.supervisor.password },
    });
    expect(admin.status()).toBe(200);
    adminToken = (await admin.json()).token;
    const student = await backend.post('/api/v1/auth/login', {
      data: { email: TEST_USERS.student.email, password: TEST_USERS.student.password },
    });
    expect(student.status()).toBe(200);
    studentToken = (await student.json()).token;
    await backend.dispose();
  });

  test.afterAll(async () => {
    if (process.env.E2E_KEEP_FIXTURES !== '1') cleanupRun(RUN_ID);
  });

  test('student page validates, previews, removes and submits project images', async ({ page, request }) => {
    const health = observeBrowser(page);
    const adminHeaders = {
      Authorization: `Bearer ${adminToken}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Origin: 'http://localhost:3000',
    };
    const course = await request.post('http://127.0.0.1:8000/api/v1/admin/courses', {
      headers: adminHeaders,
      data: { title: `E2E Project ${RUN_ID} Course`, description: 'Synthetic project course', price: 10 },
    });
    expect(course.status()).toBe(201);
    courseUuid = (await course.json()).data.uuid;

    const round = await request.post(`http://127.0.0.1:8000/api/v1/admin/courses/${courseUuid}/rounds`, {
      headers: adminHeaders,
      data: {
        title: `E2E Project ${RUN_ID} Round`,
        type: 'online',
        capacity: 10,
        is_project_required: true,
        start_date: new Date(Date.now() - 86400000).toISOString(),
        end_date: new Date(Date.now() + 30 * 86400000).toISOString(),
        project_requirements: {
          title: `E2E Project ${RUN_ID} Requirement`,
          description: 'Upload two required and up to two optional renders.',
          required_images_count: 2,
          max_optional_images_count: 2,
          max_resubmissions: 2,
          grace_period_days: 0,
          submissions_open_at: new Date(Date.now() - 86400000).toISOString(),
          submissions_close_at: new Date(Date.now() + 20 * 86400000).toISOString(),
        },
      },
    });
    expect(round.status(), await round.text()).toBe(201);
    roundUuid = (await round.json()).data.uuid;

    const activate = await request.post(`http://127.0.0.1:8000/api/v1/admin/rounds/${roundUuid}/activate`, { headers: adminHeaders });
    expect(activate.status()).toBe(200);

    const studentMe = await api<any>(request, 'GET', '/api/v1/auth/me');
    expect(studentMe.status).not.toBe(200); // independent request context has no browser cookie
    const student = await request.get('http://127.0.0.1:8000/api/v1/auth/me', {
      headers: { Authorization: `Bearer ${studentToken}`, Accept: 'application/json' },
    });
    expect(student.status()).toBe(200);
    const studentUuid = (await student.json()).user.uuid;

    const enroll = await request.post(`http://127.0.0.1:8000/api/v1/admin/rounds/${roundUuid}/enrollments`, {
      headers: adminHeaders,
      data: { user_uuid: studentUuid },
    });
    expect(enroll.status(), await enroll.text()).toBe(201);

    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password, `/user/rounds/${roundUuid}/project`);
    await expect(page.locator('h1, h2, h3').filter({ hasText: /مشروع التخرج/ }).first()).toBeVisible({ timeout: 15000 });
    const input = page.locator('input[type="file"]');
    await input.setInputFiles([
      `${FIXTURES}/project-1.jpg`,
      `${FIXTURES}/project-2.jpg`,
      `${FIXTURES}/project-3.jpg`,
      `${FIXTURES}/project-4.jpg`,
    ]);
    await expect(page.getByText(/project-1.jpg/)).toBeVisible();
    await expect(page.getByText(/project-4.jpg/)).toBeVisible();
    await expect(page.getByText(/اختيارية/).first()).toBeVisible();

    // Removing one preview must leave the other files selected.
    const firstRemove = page.getByTitle('إزالة الملف').first();
    await firstRemove.click();
    await expect(page.getByText(/project-1.jpg/)).not.toBeVisible();
    await expect(page.getByText(/project-2.jpg/)).toBeVisible();

    // Re-add the removed file so the submission still has the required count.
    await input.setInputFiles(`${FIXTURES}/project-1.jpg`);
    await expect(page.getByText(/project-1.jpg/)).toBeVisible();
    const projectTitle = `E2E Student Project ${RUN_ID}`;
    const titleField = page.getByPlaceholder('مثال: مشروع تصميم حديقة سكنية متكاملة');
    await titleField.fill(projectTitle);
    await page.getByRole('button', { name: /تأكيد تسليم المشروع نهائياً/ }).click();
    await expect(page.getByRole('heading', { name: 'مشروعك قيد مراجعة المشرف الأكاديمي' })).toBeVisible({ timeout: 30000 });

    const db = queryDbSql(`SELECT s.uuid, s.status, s.current_revision_number FROM student_project_submissions s JOIN rounds r ON r.id=s.round_id WHERE r.uuid='${roundUuid}' AND s.user_id=(SELECT id FROM users WHERE email='${TEST_USERS.student.email}')`)[0];
    expect(db?.status).toBe('submitted');
    expect(db?.current_revision_number).toBe('1');
    submissionUuid = db.uuid!;
    expect(scalar(`SELECT COUNT(*) FROM project_submission_files WHERE revision_id IN (SELECT id FROM project_submission_revisions WHERE submission_id=(SELECT id FROM student_project_submissions WHERE uuid='${submissionUuid}'))`)).toBe('4');

    // Pending review must block another submission.
    const retry = await api(page.request, 'POST', `/api/v1/rounds/${roundUuid}/projects`, { project_title: 'blocked retry', images: [] });
    expect(retry.status).toBe(422);
    expectBrowserClean(health);
  });

  test('course admin views, rejects with feedback, and student resubmits a new revision', async ({ page, request }) => {
    expect(submissionUuid).toBeTruthy();
    const adminHeaders = {
      Authorization: `Bearer ${adminToken}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Origin: 'http://localhost:3000',
    };

    await loginViaUi(page, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password, `/admin/academy/rounds/${roundUuid}/projects/${submissionUuid}`);
    await expect(page.getByRole('heading', { name: /مراجعة مشروع التخرج|تفاصيل المشروع|مشروع/ }).first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(`E2E Project ${RUN_ID} Course`).first()).toBeVisible();
    await expect(page.getByRole('img', { name: /project-1.jpg/ }).first()).toBeVisible();

    const reject = await request.post(`http://127.0.0.1:8000/api/v1/admin/submissions/${submissionUuid}/review`, {
      headers: adminHeaders,
      data: { decision: 'reject', admin_feedback: `Please improve composition ${RUN_ID}` },
    });
    expect(reject.status(), await reject.text()).toBe(200);
    expect(queryDbSql(`SELECT status FROM student_project_submissions WHERE uuid='${submissionUuid}'`)[0].status).toBe('rejected');
    expect(scalar(`SELECT COUNT(*) FROM project_review_logs WHERE submission_id=(SELECT id FROM student_project_submissions WHERE uuid='${submissionUuid}') AND decision='reject'`)).toBe('1');

    // Student sees feedback and resubmits revision 2 through the real browser UI.
    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password, `/user/rounds/${roundUuid}/project`);
    await expect(page.getByText(`Please improve composition ${RUN_ID}`)).toBeVisible({ timeout: 15000 });
    const retryInput = page.locator('input[type="file"]');
    await retryInput.setInputFiles([`${FIXTURES}/project-2.jpg`, `${FIXTURES}/project-3.jpg`]);
    await page.getByRole('button', { name: /تأكيد تسليم المشروع نهائياً/ }).click();
    await expect(page.getByRole('heading', { name: 'مشروعك قيد مراجعة المشرف الأكاديمي' })).toBeVisible({ timeout: 30000 });
    const submission = queryDbSql(`SELECT status, current_revision_number FROM student_project_submissions WHERE uuid='${submissionUuid}'`)[0];
    expect(submission.status).toBe('resubmitted');
    expect(submission.current_revision_number).toBe('2');
  });

  test('supervisor approves, publishes, gallery reflects it, and unpublish removes it', async ({ page, request }) => {
    expect(submissionUuid).toBeTruthy();
    const adminHeaders = {
      Authorization: `Bearer ${adminToken}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Origin: 'http://localhost:3000',
    };

    const files = queryDbSql(`SELECT f.uuid FROM project_submission_files f JOIN project_submission_revisions r ON r.id = f.revision_id JOIN student_project_submissions s ON s.id = r.submission_id WHERE s.uuid='${submissionUuid}' AND r.revision_number = s.current_revision_number ORDER BY f.display_order LIMIT 1`);
    expect(files[0]?.uuid).toBeTruthy();
    coverFileUuid = files[0].uuid!;

    // A pending/rejected submission cannot be published directly.
    const notApproved = await request.post(`http://127.0.0.1:8000/api/v1/admin/submissions/${submissionUuid}/toggle-publication`, {
      headers: adminHeaders,
      data: { is_published: true },
    });
    expect(notApproved.status()).toBe(422);

    const approve = await request.post(`http://127.0.0.1:8000/api/v1/admin/submissions/${submissionUuid}/review`, {
      headers: adminHeaders,
      data: { decision: 'approve_and_publish', admin_feedback: `Approved ${RUN_ID}`, cover_file_uuid: coverFileUuid },
    });
    expect(approve.status(), await approve.text()).toBe(200);
    expect(queryDbSql(`SELECT status, is_published_to_works FROM student_project_submissions WHERE uuid='${submissionUuid}'`)[0]).toMatchObject({ status: 'approved', is_published_to_works: '1' });
    expect(scalar(`SELECT COUNT(*) FROM project_submission_files WHERE revision_id IN (SELECT id FROM project_submission_revisions WHERE submission_id=(SELECT id FROM student_project_submissions WHERE uuid='${submissionUuid}')) AND is_approved_for_public=1`)).not.toBe('0');

    const gallery = await api<any>(request, 'GET', '/api/v1/gallery/projects');
    expect(gallery.status).toBe(200);
    const galleryUuids = (gallery.body.data || []).map((p: any) => p.uuid);
    expect(galleryUuids).toContain(submissionUuid);

    await page.goto('/gallery', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(`E2E Student Project ${RUN_ID}`).first()).toBeVisible({ timeout: 15000 });

    const unpublish = await request.post(`http://127.0.0.1:8000/api/v1/admin/submissions/${submissionUuid}/toggle-publication`, {
      headers: adminHeaders,
      data: { is_published: false },
    });
    expect(unpublish.status(), await unpublish.text()).toBe(200);
    expect(queryDbSql(`SELECT is_published_to_works FROM student_project_submissions WHERE uuid='${submissionUuid}'`)[0].is_published_to_works).toBe('0');
    const galleryAfter = await api<any>(request, 'GET', '/api/v1/gallery/projects');
    expect((galleryAfter.body.data || []).map((p: any) => p.uuid)).not.toContain(submissionUuid);
    await page.goto('/gallery', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(`E2E Student Project ${RUN_ID}`)).not.toBeVisible();
  });

  test('unauthorized users cannot review or moderate a project', async ({ page, request }) => {
    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password, '/user/dashboard');
    const student = await api<any>(page.request, 'POST', `/api/v1/admin/submissions/${submissionUuid}/review`, {
      decision: 'approve_only',
    });
    expect(student.status).toBe(403);
    const anon = await playwrightRequest.newContext({ baseURL: 'http://localhost:3000' });
    try {
      const res = await anon.post(`/api/v1/admin/submissions/${submissionUuid}/toggle-publication`, {
        data: { is_published: true },
        headers: { Origin: 'http://localhost:3000' },
      });
      expect(res.status()).toBe(401);
    } finally {
      await anon.dispose();
    }
  });
});

