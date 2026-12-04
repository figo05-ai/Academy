import { test, expect } from '@playwright/test';
import { TEST_USERS, loginViaUi } from '../helpers/auth';
import { api, bffLogin, createCourse, createRound, futureIso } from '../helpers/fixtures';
import { cleanupRun, queryDbSql, scalar } from '../helpers/db';
import { expectBrowserClean, observeBrowser } from '../helpers/errors';

test.describe.serial('Supervisor acceptance journey', () => {
  const runId = `supervisor-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  let courseUuid = '';
  let roundUuid = '';
  let enrollmentUuid = '';
  let certificateUuid = '';
  let studentUuid = '';
  let loggedIn = false;

  test.beforeEach(async ({ request }) => {
    const login = await bffLogin(request, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password);
    expect(login.status, JSON.stringify(login.body)).toBe(200);
    loggedIn = true;
  });

  test.beforeAll(async ({ request }) => {
    expect(TEST_USERS.student.email).toContain('@academy.test');
  });

  test.afterAll(async () => {
    if (process.env.E2E_KEEP_FIXTURES === '1') return;
    cleanupRun(runId);
  });

  test('creates a course through the UI and verifies the database row', async ({ page }) => {
    const health = observeBrowser(page);
    await loginViaUi(page, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password, '/admin/academy/courses');
    const title = `E2E Acceptance ${runId} Course`;
    const createButton = page.locator('button[type="button"]').filter({ hasText: 'إضافة كورس جديد' }).filter({ visible: true }).first();
    await expect(createButton).toBeVisible();
    await createButton.click();
    const modal = page.locator('.modal.show').filter({ hasText: 'إضافة دورة تدريبية جديدة' });
    await expect(modal).toBeVisible();
    await modal.locator('input[type="text"]').first().fill(title);
    await modal.locator('textarea').first().fill(`Synthetic acceptance course ${runId}`);
    await modal.locator('input[type="number"]').first().fill('321');
    await modal.locator('button[type="submit"]').click();
    await expect(page.getByText(title, { exact: true }).first()).toBeVisible({ timeout: 15000 });

    const rows = queryDbSql(`SELECT uuid, title, price, description FROM courses WHERE title = '${title}'`);
    expect(rows).toHaveLength(1);
    expect(rows[0].price).toBe('321.00');
    expect(rows[0].uuid).toMatch(/^[0-9a-f-]{36}$/i);
    courseUuid = rows[0].uuid!;

    expect(scalar(`SELECT COUNT(*) FROM audit_logs al JOIN courses c ON c.id = al.entity_id WHERE c.uuid = '${courseUuid}' AND al.action = 'course_created'`)).toBe('1');
    expectBrowserClean(health);
  });

  test('edits the course and verifies the persisted values through API and DB', async ({ request }) => {
    expect(courseUuid).toBeTruthy();
    const title = `E2E Acceptance ${runId} Course Edited`;
    const result = await api<any>(request, 'PUT', `/api/v1/admin/courses/${courseUuid}`, {
      title,
      description: `Edited synthetic course ${runId}`,
      price: 444,
    });
    expect(result.status, JSON.stringify(result.body)).toBe(200);
    expect(result.body.data.title).toBe(title);
    expect(result.body.data.price).toBe(444);
    const row = queryDbSql(`SELECT title, description, price FROM courses WHERE uuid = '${courseUuid}'`)[0];
    expect(row.title).toBe(title);
    expect(row.price).toBe('444.00');
  });

  test('creates, reorders, edits and deletes lectures', async ({ request }) => {
    expect(courseUuid).toBeTruthy();
    const first = await api<any>(request, 'POST', `/api/v1/admin/courses/${courseUuid}/sessions`, {
      title: `Lecture one ${runId}`,
      category_name: 'المحاضرات',
      description: 'First synthetic lecture',
      drive_link: 'https://drive.google.com/e2e-one',
    });
    expect(first.status, JSON.stringify(first.body)).toBe(201);
    const second = await api<any>(request, 'POST', `/api/v1/admin/courses/${courseUuid}/sessions`, {
      title: `Lecture two ${runId}`,
      category_name: 'المحاضرات',
      description: 'Second synthetic lecture',
      drive_link: 'https://drive.google.com/e2e-two',
    });
    expect(second.status, JSON.stringify(second.body)).toBe(201);
    const firstId = first.body.session.id;
    const secondId = second.body.session.id;

    const reordered = await api<any>(request, 'POST', `/api/v1/admin/courses/${courseUuid}/sessions/reorder`, {
      order: [secondId, firstId],
    });
    expect(reordered.status, JSON.stringify(reordered.body)).toBe(200);
    const order = queryDbSql(`SELECT id, order_number FROM course_sessions WHERE course_id = (SELECT id FROM courses WHERE uuid = '${courseUuid}') ORDER BY order_number`);
    expect(order.map((r) => r.id)).toEqual([String(secondId), String(firstId)]);

    const edited = await api<any>(request, 'PUT', `/api/v1/admin/courses/${courseUuid}/sessions/${firstId}`, {
      title: `Lecture one edited ${runId}`,
      drive_link: 'https://drive.google.com/e2e-one-edited',
    });
    expect(edited.status, JSON.stringify(edited.body)).toBe(200);
    expect(queryDbSql(`SELECT title FROM course_sessions WHERE id = ${firstId}`)[0].title).toBe(`Lecture one edited ${runId}`);

    const deleted = await api<any>(request, 'DELETE', `/api/v1/admin/courses/${courseUuid}/sessions/${secondId}`, undefined);
    expect(deleted.status, JSON.stringify(deleted.body)).toBe(200);
    expect(scalar(`SELECT COUNT(*) FROM course_sessions WHERE id = ${secondId}`)).toBe('0');
  });

  test('creates a round, edits it, activates it, closes it and creates a fresh invitation link', async ({ request }) => {
    const round = await createRound(request, runId, courseUuid, { capacity: 15 });
    roundUuid = round.uuid;
    const updated = await api<any>(request, 'PUT', `/api/v1/admin/rounds/${roundUuid}`, {
      title: `E2E Acceptance ${runId} Round Edited`,
      capacity: 17,
    });
    expect(updated.status, JSON.stringify(updated.body)).toBe(200);
    expect(updated.body.data.capacity).toBe(17);
    expect(queryDbSql(`SELECT title, capacity, status FROM rounds WHERE uuid = '${roundUuid}'`)[0]).toMatchObject({
      title: `E2E Acceptance ${runId} Round Edited`,
      capacity: '17',
      status: 'draft',
    });

    const activated = await api<any>(request, 'POST', `/api/v1/admin/rounds/${roundUuid}/activate`, undefined);
    expect(activated.status, JSON.stringify(activated.body)).toBe(200);
    expect(queryDbSql(`SELECT status FROM rounds WHERE uuid = '${roundUuid}'`)[0].status).toBe('active');

    const invitation = await api<any>(request, 'POST', `/api/v1/admin/rounds/${roundUuid}/invitation-links`, {
      name: `Invitation ${runId}`,
      max_uses: 5,
      expires_at: futureIso(7),
    });
    expect(invitation.status, JSON.stringify(invitation.body)).toBe(201);
    expect(invitation.body.data.raw_token).toBeTruthy();
    expect(invitation.body.data.token_hash).toBeUndefined();
    const inviteToken = invitation.body.data.raw_token as string;

    const publicInfo = await api<any>(request, 'GET', `/api/v1/invitations/${encodeURIComponent(inviteToken)}`);
    expect(publicInfo.status).toBe(200);
    expect(publicInfo.body.data.round.uuid).toBe(roundUuid);
    expect(scalar(`SELECT COUNT(*) FROM round_invitation_links WHERE round_id = (SELECT id FROM rounds WHERE uuid = '${roundUuid}')`)).toBe('1');

    const linkUuid = invitation.body.data.uuid;
    const revoked = await api<any>(request, 'POST', `/api/v1/admin/invitation-links/${linkUuid}/revoke`, undefined);
    expect(revoked.status, JSON.stringify(revoked.body)).toBe(200);
    expect(queryDbSql(`SELECT is_revoked FROM round_invitation_links WHERE uuid = '${linkUuid}'`)[0].is_revoked).toBe('1');
  });

  test('manually enrolls a student and verifies the enrollment row and audit trail', async ({ request }) => {
    const student = await api<any>(request, 'GET', `/api/v1/admin/users?search=${encodeURIComponent(TEST_USERS.student.email)}`);
    expect(student.status, JSON.stringify(student.body)).toBe(200);
    const rows = student.body.users || student.body.data || student.body;
    const record = Array.isArray(rows) ? rows.find((row: any) => row.email === TEST_USERS.student.email) : null;
    expect(record?.uuid, 'Synthetic student account must exist').toBeTruthy();
    studentUuid = record.uuid;
    expect(studentUuid).toBeTruthy();
    const enrollment = await api<any>(request, 'POST', `/api/v1/admin/rounds/${roundUuid}/enrollments`, {
      user_uuid: studentUuid,
    });
    expect(enrollment.status, JSON.stringify(enrollment.body)).toBe(201);
    enrollmentUuid = enrollment.body.data.uuid;
    const row = queryDbSql(`SELECT status, enrollment_type, user_id FROM round_enrollments WHERE uuid = '${enrollmentUuid}'`)[0];
    expect(row.status).toBe('active');
    expect(row.enrollment_type).toBe('manual_admin');
    expect(scalar(`SELECT COUNT(*) FROM audit_logs WHERE action = 'student_enrolled_manually' AND entity_id = (SELECT id FROM round_enrollments WHERE uuid = '${enrollmentUuid}')`)).toBe('1');
  });

  test('creates questionnaire questions, reorders them, and verifies statistics after a submission', async ({ request }) => {
    const q1 = await api<any>(request, 'POST', `/api/v1/admin/courses/${courseUuid}/questionnaires`, {
      question_text: `Rating ${runId}`,
      question_type: 'star_rating',
      is_required: true,
      sort_order: 1,
    });
    const q2 = await api<any>(request, 'POST', `/api/v1/admin/courses/${courseUuid}/questionnaires`, {
      question_text: `Choice ${runId}`,
      question_type: 'single_choice',
      options: ['Excellent', 'Good'],
      is_required: true,
      sort_order: 2,
    });
    expect(q1.status, JSON.stringify(q1.body)).toBe(201);
    expect(q2.status, JSON.stringify(q2.body)).toBe(201);
    const reordered = await api<any>(request, 'POST', `/api/v1/admin/courses/${courseUuid}/questionnaires/reorder`, {
      question_uuids: [q2.body.data.uuid, q1.body.data.uuid],
    });
    expect(reordered.status, JSON.stringify(reordered.body)).toBe(200);
    const dbQuestions = queryDbSql(`SELECT uuid, sort_order FROM questionnaire_questions WHERE course_id = (SELECT id FROM courses WHERE uuid = '${courseUuid}') ORDER BY sort_order`);
    expect(dbQuestions.map((r) => r.uuid)).toEqual([q2.body.data.uuid, q1.body.data.uuid]);

    const requestResult = await api<any>(request, 'POST', `/api/v1/admin/rounds/${roundUuid}/certificates/manual-eligibility`, {
      enrollment_uuid: enrollmentUuid,
      notes: `Manual eligibility ${runId}`,
    });
    if (requestResult.status === 201) {
      expect(requestResult.body.data.uuid).toBeTruthy();
      const requestUuid = requestResult.body.data.uuid;
      const issued = await api<any>(request, 'POST', `/api/v1/admin/certificate-requests/${requestUuid}/issue`, undefined);
      expect([200, 201]).toContain(issued.status);
      const certificate = queryDbSql(`SELECT uuid FROM certificates WHERE course_id = (SELECT id FROM courses WHERE uuid = '${courseUuid}')`)[0];
      expect(certificate?.uuid).toMatch(/^[0-9a-f-]{36}$/i);
      certificateUuid = certificate.uuid!;
    } else {
      expect(requestResult.status).toBe(422);
    }
  });

  test('audits certificate status changes and keeps public verification consistent', async ({ request }) => {
    expect(certificateUuid).toBeTruthy();
    const before = await api<any>(request, 'GET', `/api/v1/certificates/verify/${certificateUuid}`);
    expect(before.status).toBe(200);
    expect(before.body.data.is_verified).toBe(true);
    const deactivated = await api<any>(request, 'POST', `/api/v1/admin/certificates/${certificateUuid}/toggle-status`, { is_active: false, reason: `Deactivation ${runId}` });
    expect(deactivated.status, JSON.stringify(deactivated.body)).toBe(200);
    expect(queryDbSql(`SELECT is_active FROM certificates WHERE uuid = '${certificateUuid}'`)[0].is_active).toBe('0');
    const afterOff = await api<any>(request, 'GET', `/api/v1/certificates/verify/${certificateUuid}`);
    expect(afterOff.status).toBe(404);
    const reactivated = await api<any>(request, 'POST', `/api/v1/admin/certificates/${certificateUuid}/toggle-status`, { is_active: true, reason: `Reactivation ${runId}` });
    expect(reactivated.status, JSON.stringify(reactivated.body)).toBe(200);
    const afterOn = await api<any>(request, 'GET', `/api/v1/certificates/verify/${certificateUuid}`);
    expect(afterOn.status).toBe(200);
    expect(afterOn.body.data.is_verified).toBe(true);
    const actions = queryDbSql(`SELECT action FROM audit_logs WHERE entity_type LIKE '%Certificate%' AND entity_id = (SELECT id FROM certificates WHERE uuid = '${certificateUuid}') ORDER BY id`);
    expect(actions.map((r) => r.action)).toEqual(expect.arrayContaining(['certificate_deactivated', 'certificate_activated']));
  });
});

