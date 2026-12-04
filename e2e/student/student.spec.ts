import { test, expect } from '@playwright/test';
import { TEST_USERS, loginViaUi } from '../helpers/auth';
import { queryDbSql, queryDbTinker } from '../helpers/db';

test.describe('Student E2E Suite', () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
  });

  test('1 & 2: Student Login and Dashboard Overview', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password);
    await expect(page).toHaveURL(/\/user\/dashboard/);

    // Welcome greeting
    await expect(page.locator('h1').filter({ hasText: 'لوحة المتابعة الأكاديمية' })).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=مرحباً بك').first()).toBeVisible();

    // 3-Column Metrics Grid
    await expect(page.locator('text=كورس مفعل بالحساب')).toBeVisible();
    await expect(page.locator('text=دفعة مسجل بها')).toBeVisible();
    await expect(page.locator('text=مستوى الإنجاز العام')).toBeVisible();

    // Navigation links in dashboard cards
    await expect(page.getByRole('link', { name: 'الملف الشخصي' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'شهاداتي المعتمدة' })).toBeVisible();
  });

  test('6 & 7: Student Profile Management and Data Updates', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password, '/user/profile');
    await expect(page).toHaveURL(/\/user\/profile/);

    // Identity Card
    await expect(page.locator('h4').filter({ hasText: 'البيانات الشخصية' })).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.badge').filter({ hasText: 'طالب' })).toBeVisible();
    await expect(page.locator('input[type="email"]')).toHaveValue(TEST_USERS.student.email);

    // Update name
    const updatedName = 'Authorized Test Student Playwright';
    const nameInput = page.locator('input[type="text"]').first();
    await nameInput.fill(updatedName);

    // Submit profile update
    await page.locator('button[type="submit"]').filter({ hasText: 'حفظ التعديلات' }).click();

    // Verify success message
    await expect(page.locator('.ui-toast-success')).toBeVisible({ timeout: 15000 });

    // Verify Database
    const dbUser = queryDbSql(`SELECT id, name FROM users WHERE email = '${TEST_USERS.student.email}'`);
    expect(dbUser[0].name).toBe(updatedName);

    // Revert name back
    await nameInput.fill('Authorized Test Student');
    await page.locator('button[type="submit"]').filter({ hasText: 'حفظ التعديلات' }).click();
    await expect(page.locator('.ui-toast-success')).toBeVisible();
  });

  test('8 & 9: Official English Name for Certificate and Lock Verification', async ({ page }) => {
    // Ensure English name is locked for test student to test the immutability policy
    queryDbTinker(`
      $u = App\\Models\\User::where('email', '${TEST_USERS.student.email}')->first();
      $u->official_english_name = 'Authorized Test Student';
      $u->is_english_name_locked = true;
      $u->save();
      return true;
    `);

    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password, '/user/profile');

    // Verify badge shows locked
    await expect(page.locator('text=معتمد ومقفل')).toBeVisible({ timeout: 10000 });

    // Verify the input is disabled
    const engNameInput = page.locator('input[dir="ltr"]').first();
    await expect(engNameInput).toBeDisabled();
    await expect(engNameInput).toHaveValue('Authorized Test Student');

    // Verify security message
    await expect(page.locator('text=تم اعتماد وتثبيت هذا الاسم بعد إصدار شهادتك الرسمية')).toBeVisible();
  });

  test('14: Join Round via Invitation Link and Dashboard Reflection', async ({ page }) => {
    // 1. Create a fresh invitation link for Round 1
    const rawToken = queryDbTinker<string>(`
      $round = App\\Models\\Round::first();
      $res = App\\Models\\RoundInvitationLink::createWithRawToken([
          'round_id' => $round->id,
          'name' => 'E2E Playwright Invite',
          'max_uses' => 10,
          'expires_at' => now()->addDays(7),
          'created_by_admin_id' => 1,
      ]);
      return $res['raw_token'];
    `).trim();

    expect(rawToken.length).toBeGreaterThan(10);

    // Ensure the student is not already enrolled in Round 1. Cancellation goes
    // through EnrollmentService so seats and link quotas are released exactly
    // as in production, then the derived seat counter is reconciled with the
    // actual enrollment records (repairs drift from earlier fixture runs).
    queryDbTinker(`
      $student = App\\Models\\User::where('email', '${TEST_USERS.student.email}')->first();
      // A cancelled enrollment cannot re-enroll itself via a link (the app
      // requires admin reactivation), so a repeatable fixture must start from a
      // truly clean slate.
      App\\Models\\RoundEnrollment::where('user_id', $student->id)->where('round_id', 1)->delete();
      $round = App\\Models\\Round::find(1);
      $active = App\\Models\\RoundEnrollment::where('round_id', 1)->where('status', 'active')->count();
      if ($round && (int) $round->enrolled_count !== $active) {
          $round->forceFill(['enrolled_count' => $active])->save();
      }
      return true;
    `);

    // 2. Student logs in first
    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password);

    // 3. Navigate to invitation page
    await page.goto(`/invitation/${rawToken}`, { waitUntil: 'domcontentloaded' });

    // Verify invitation details
    await expect(page.locator('text=المكتب الفني لأعمال اللاندسكيب • دعوة رسمية معتمدة')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('h2').filter({ hasText: 'photoshop+ ai course' })).toBeVisible();
    await expect(page.locator('text=Photoshop + AI Spring 2026')).toBeVisible();

    // 4. Click join button
    const joinBtn = page.locator('button').filter({ hasText: 'تأكيد الانضمام وحجز مقعدك بالدفعة' });
    await expect(joinBtn).toBeVisible();
    await joinBtn.click();

    // 5. The invitation page shows its success alert and then redirects to the
    // dashboard; either settled outcome confirms the enrollment.
    await expect
      .poll(
        async () =>
          (await page.locator('.alert.alert-success').count()) > 0 ||
          page.url().includes('/user/dashboard'),
        { timeout: 15000 }
      )
      .toBe(true);

    // 6. Verify in Database
    const dbEnroll = queryDbSql(`
      SELECT re.id, re.status, r.title as round_title 
      FROM round_enrollments re 
      JOIN users u ON u.id = re.user_id 
      JOIN rounds r ON r.id = re.round_id 
      WHERE u.email = '${TEST_USERS.student.email}' AND re.round_id = 1
    `);
    expect(dbEnroll.length).toBe(1);
    expect(['active', 'enrolled']).toContain(dbEnroll[0].status);

    // 7. Verify dashboard reflects enrolled round
    await page.goto('/user/dashboard', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('text=Photoshop + AI Spring 2026')).toBeVisible({ timeout: 10000 });
  });

  test('4 & 15: Course Content and Graduation Project Submission Interface', async ({ page }) => {
    // Ensure student is enrolled in Round 1
    const roundUuid = queryDbTinker<string>(`
      $student = App\\Models\\User::where('email', '${TEST_USERS.student.email}')->first();
      App\\Models\\RoundEnrollment::firstOrCreate([
          'round_id' => 1,
          'user_id' => $student->id,
      ], [
          'status' => 'active',
          'enrolled_at' => now(),
      ]);
      $round = App\\Models\\Round::find(1);
      return $round->uuid;
    `).trim();

    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password, `/user/rounds/${roundUuid}/project`);

    // Verify project page header
    await expect(page.locator('text=مشروع التخرج:').first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Photoshop + AI Spring 2026')).toBeVisible();
  });

  test('11 & 12: Certificates View and Historical Claim Modal', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password, '/user/certificates');

    // Page header
    await expect(page.locator('h1:visible').filter({ hasText: 'سجل شهاداتي المعتمدة' })).toBeVisible({ timeout: 15000 });

    // Open claim modal
    const claimBtn = page.getByRole('button', { name: /إثبات ملكية شهادة سابقة/ }).first();
    await expect(claimBtn).toBeVisible();
    await claimBtn.click();

    // Modal opens
    await expect(page.locator('text=إثبات ملكية شهادة تاريخية سابقة')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.modal.show input[dir="ltr"]')).toBeVisible();
    await expect(page.locator('.modal.show textarea')).toBeVisible();

    // Close modal
    await page.locator('.modal.show .btn-close').first().click();
  });
});
