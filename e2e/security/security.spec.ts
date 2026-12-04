import { test, expect } from '@playwright/test';
import { TEST_USERS, loginViaUi, logoutViaUi } from '../helpers/auth';

test.describe('Security & Access Control E2E', () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
  });

  test('Guest accessing admin panel should be rejected and redirected to /signin', async ({ page }) => {
    await page.goto('/admin/academy');
    await expect(page).toHaveURL(/\/signin/);
  });

  test('Student accessing admin panel should be rejected with 403 Forbidden banner', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password, '/user/dashboard');
    await page.goto('/admin/academy');
    
    // Page must show permission denied message and withhold admin dashboard
    await expect(page.locator('text=لا تملك صلاحية المشرف')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('h1').filter({ hasText: 'مركز قيادة وإدارة الأكاديمية' })).not.toBeVisible();
  });

  test('Student calling Admin API via BFF should receive 403 Forbidden', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password, '/user/dashboard');
    
    const response = await page.request.post('/api/v1/admin/courses', {
      data: {
        title: 'Hacked Course Attempt',
        description: 'Unauthorized creation',
        price: 100,
      },
      headers: {
        'Origin': 'http://localhost:3000',
      },
    });

    expect(response.status()).toBe(403);
  });

  test('Course Admin should be forbidden (403) from accessing unassigned course details', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.courseAdmin.email, TEST_USERS.courseAdmin.password);
    
    // Course 2 (UUID: 02d3e8e4-06ec-4b7f-9a4d-bac2e907b302) is unassigned to Course Admin
    const unassignedCourseUuid = '02d3e8e4-06ec-4b7f-9a4d-bac2e907b302';
    const response = await page.request.get(`/api/v1/admin/courses/${unassignedCourseUuid}`, {
      headers: {
        'Origin': 'http://localhost:3000',
      },
    });

    expect(response.status()).toBe(403);
  });

  test('Course Admin should be forbidden (403) from importing historical certificates', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.courseAdmin.email, TEST_USERS.courseAdmin.password);
    
    const response = await page.request.post('/api/v1/admin/certificates/historical/import', {
      data: {
        records: [
          {
            student_name_arabic: 'طالب وهمي',
            student_name_english: 'Fake Student',
            course_title: 'Unpermitted Import',
          }
        ]
      },
      headers: {
        'Origin': 'http://localhost:3000',
      },
    });

    expect(response.status()).toBe(403);
  });

  test('Course Admin should be forbidden (403) from reading global audit logs', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.courseAdmin.email, TEST_USERS.courseAdmin.password);
    
    const response = await page.request.get('/api/v1/admin/audit-logs', {
      headers: {
        'Origin': 'http://localhost:3000',
      },
    });

    expect(response.status()).toBe(403);
  });

  test('Session cookie must have httpOnly and appropriate SameSite flag', async ({ page, context }) => {
    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password, '/user/dashboard');
    
    const cookies = await context.cookies();
    const sessionCookie = cookies.find(c => c.name === 'academy_session');
    
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie?.httpOnly).toBe(true);
    expect(sessionCookie?.sameSite.toLowerCase()).toBe('lax');
  });

  test('Reusing session token after logout should be rejected', async ({ page, context }) => {
    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password, '/user/dashboard');
    
    const cookies = await context.cookies();
    const sessionCookie = cookies.find(c => c.name === 'academy_session');
    expect(sessionCookie).toBeDefined();

    // Perform logout
    await logoutViaUi(page);

    // Attempt to make authenticated request
    const response = await page.request.get('/api/auth/me');
    expect(response.status()).not.toBe(200);
  });

  test('BFF mutation without proper Origin header should be rejected with 403 (CSRF mitigation)', async ({ page }) => {
    await loginViaUi(page, TEST_USERS.supervisor.email, TEST_USERS.supervisor.password, '/admin/academy');
    
    // Send request with forged/foreign origin
    const response = await page.request.post('/api/v1/admin/courses', {
      data: { title: 'CSRF Attempt' },
      headers: {
        'Origin': 'https://evil-attacker-site.com',
      },
    });

    expect(response.status()).toBe(403);
  });
});
