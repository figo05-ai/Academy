import { Page, expect } from '@playwright/test';

export const TEST_USERS = {
  supervisor: {
    email: 'test-admin@academy.test',
    password: 'password123',
    name: 'Authorized Test Admin',
    role: 'supervisor',
  },
  courseAdmin: {
    email: 'test-course-admin@academy.test',
    password: 'password123',
    name: 'Course Admin User',
    role: 'course-admin',
  },
  student: {
    email: 'test-student@academy.test',
    password: 'password123',
    name: 'Authorized Test Student',
    role: 'student',
  },
};

/**
 * Log in via UI form at /signin
 */
export async function loginViaUi(
  page: Page,
  email: string,
  password: string,
  expectedPath?: string
) {
  await page.context().clearCookies();
  await page.goto('/signin', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('input[type="email"]');
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');

  // Wait for initial dashboard redirect
  await page.waitForURL(/\/(admin\/academy|user\/dashboard)/, { timeout: 15000 });

  if (expectedPath && !page.url().includes(expectedPath)) {
    await page.goto(expectedPath, { waitUntil: 'domcontentloaded' });
  }
}

/**
 * Log out via UI
 */
export async function logoutViaUi(page: Page) {
  await page.evaluate(async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
  });
  await page.context().clearCookies();
  await page.goto('/signin');
}
