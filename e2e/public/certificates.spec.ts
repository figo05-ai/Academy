import { test, expect } from '@playwright/test';
import { TEST_USERS, loginViaUi } from '../helpers/auth';
import { scalar } from '../helpers/db';

/**
 * Certificate section acceptance (runs on Chromium desktop and mobile).
 *
 * Covers: guest gating, backend-driven navbar visibility for an eligible student,
 * the claim page cards, the public number lookup (valid / unknown / inactive),
 * and the QR UUID verification page.
 */

const activeCertificateNumber = () => {
  const value = scalar(
    'SELECT certificate_number FROM certificates WHERE is_active = 1 ORDER BY id LIMIT 1'
  );
  if (!value) throw new Error('E2E requires at least one active certificate.');
  return value;
};

const fillCertificateNumber = async (page: import('@playwright/test').Page, value: string) => {
  const form = page.locator('main form').filter({ visible: true }).first();
  await expect(form).toBeVisible({ timeout: 15000 });

  // Wait for React hydration so the form submit handler is attached.
  await page.waitForFunction(() => {
    const candidate = Array.from(document.querySelectorAll('main form')).find((node) =>
      node.querySelector('button[type="submit"]')
    );
    return Boolean(candidate && Object.keys(candidate).some((key) => key.startsWith('__reactProps')));
  });

  const input = form.locator('input').first();
  // The input is server-rendered and becomes controlled after hydration; retry
  // until our value survives the hydration pass instead of racing it.
  await expect(async () => {
    await input.fill(value);
    await expect(input).toHaveValue(value, { timeout: 1000 });
  }).toPass({ timeout: 15000 });

  await form.getByRole('button', { name: 'تحقق من الشهادة' }).click();
};

const activeCertificateUuid = () => {
  const value = scalar('SELECT uuid FROM certificates WHERE is_active = 1 ORDER BY id LIMIT 1');
  if (!value) throw new Error('E2E requires at least one active certificate.');
  return value;
};

test.describe('Certificates: guest and public verification', () => {
  test('guest can verify publicly, has no claim entry, and cannot open the claim page', async ({
    page,
  }, testInfo) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    // Public certificate verification stays available, but the student-only
    // claim entry must not be rendered for guests.
    if (testInfo.project.name === 'chromium-desktop') {
      await expect(
        page.locator('header').getByText('الشهادات', { exact: true }).first()
      ).toBeVisible();
    }
    await expect(page.locator('header a[href="/certificates/claim"]')).toHaveCount(0);

    await page.goto('/certificates/claim', { waitUntil: 'domcontentloaded' });
    await page.waitForURL(/\/signin/, { timeout: 15000 });
  });

  test('public lookup verifies an active certificate without login', async ({ page }) => {
    const number = activeCertificateNumber();

    await page.goto('/certificates/verify', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'التحقق من صحة الشهادة' })).toBeVisible();

    await fillCertificateNumber(page, number);

    await expect(
      page.getByText('شهادة معتمدة وصالحة').filter({ visible: true }).first()
    ).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(number).filter({ visible: true }).first()).toBeVisible();
  });

  test('public lookup reports an unknown number in Arabic', async ({ page }) => {
    await page.goto('/certificates/verify', { waitUntil: 'domcontentloaded' });
    await fillCertificateNumber(page, 'LTO-9999-999999');

    await expect(
      page
        .getByText('لم يتم العثور على شهادة مطابقة لهذا الرقم', { exact: false })
        .filter({ visible: true })
        .first()
    ).toBeVisible({ timeout: 15000 });
  });

  test('QR uuid page verifies the certificate publicly', async ({ page }) => {
    await page.goto(`/certificates/verify/${activeCertificateUuid()}`, {
      waitUntil: 'domcontentloaded',
    });

    await expect(
      page.getByText('شهادة رسمية معتمدة وموثقة').filter({ visible: true }).first()
    ).toBeVisible({ timeout: 15000 });
    await expect(
      page.getByText(activeCertificateNumber()).filter({ visible: true }).first()
    ).toBeVisible();
  });
});

test.describe('Certificates: eligible student', () => {
  test('section appears from backend eligibility and claim cards match the API', async ({
    page,
  }, testInfo) => {
    await loginViaUi(page, TEST_USERS.student.email, TEST_USERS.student.password, '/user/dashboard');

    const eligibility = await page.request.get('/api/v1/student/certificates/eligibility');
    expect(eligibility.status()).toBe(200);
    const payload = await eligibility.json();
    expect(payload.data.has_certificate_access).toBe(true);
    expect(payload.data.items.length).toBeGreaterThan(0);

    if (testInfo.project.name === 'chromium-desktop') {
      await expect(
        page.locator('header .ab-nav-list').getByText('الشهادات', { exact: true })
      ).toBeVisible({ timeout: 15000 });
    } else {
      await page.locator('.ab-hamburger-toogle').click();
      await expect(
        page.locator('.ab-hamburger').getByText('الشهادات', { exact: true })
      ).toBeVisible({ timeout: 15000 });
      await page.locator('.ab-hamburger .ab-hamburger-close-toggle').click();
    }

    // In-app notifications: the bell reflects the backend registry and is readable.
    const notificationsResponse = await page.request.get('/api/v1/notifications');
    expect(notificationsResponse.status()).toBe(200);
    const notificationsPayload = await notificationsResponse.json();

    // On mobile the bell lives inside the hamburger drawer.
    if (testInfo.project.name !== 'chromium-desktop') {
      await page.locator('.ab-hamburger-toogle').click();
    }

    const bell = page
      .locator('button[aria-label^="الإشعارات"]')
      .filter({ visible: true })
      .first();
    await expect(bell).toBeVisible({ timeout: 15000 });
    await bell.click();
    await expect(page.getByText('الإشعارات', { exact: true }).filter({ visible: true }).first()).toBeVisible();

    // The panel must stay inside the viewport (it used to open off the left edge).
    const panel = page.getByTestId('notifications-panel');
    const panelBox = await panel.boundingBox();
    const viewport = page.viewportSize();
    expect(panelBox).not.toBeNull();
    expect(viewport).not.toBeNull();
    expect(panelBox!.x).toBeGreaterThanOrEqual(0);
    expect(panelBox!.x + panelBox!.width).toBeLessThanOrEqual(viewport!.width + 1);
    await expect(panel).toHaveCSS('direction', 'rtl');
    if ((notificationsPayload.data ?? []).length > 0) {
      await expect(
        page.getByText(notificationsPayload.data[0].title).filter({ visible: true }).first()
      ).toBeVisible();
    } else {
      await expect(
        page.getByText('لا توجد إشعارات حالياً.').filter({ visible: true }).first()
      ).toBeVisible();
    }
    await page.keyboard.press('Escape');

    await page.goto('/certificates/claim', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'استلام الشهادة' })).toBeVisible({
      timeout: 15000,
    });
    await expect(page.locator('article')).toHaveCount(payload.data.items.length, {
      timeout: 15000,
    });

    // A deactivated certificate is reported as inactive by the public lookup.
    const certificateUuid = payload.data.items
      .map((item: { certificate: { uuid: string } | null }) => item.certificate?.uuid)
      .find(Boolean);
    const certificateNumber = payload.data.items
      .map((item: { certificate: { certificate_number: string } | null }) =>
        item.certificate?.certificate_number
      )
      .find(Boolean);

    if (certificateUuid && certificateNumber) {
      await page.request.post('/api/auth/logout');
      await loginViaUi(
        page,
        TEST_USERS.supervisor.email,
        TEST_USERS.supervisor.password,
        '/admin/academy'
      );

      const toggled = await page.request.post(
        `/api/v1/admin/certificates/${certificateUuid}/toggle-status`,
        { data: { is_active: false, reason: 'E2E certificate verification check' } }
      );
      expect(toggled.status()).toBe(200);

      try {
        await page.goto('/certificates/verify', { waitUntil: 'domcontentloaded' });
        await fillCertificateNumber(page, certificateNumber);
        await expect(
          page.getByText('الشهادة غير مفعّلة').filter({ visible: true }).first()
        ).toBeVisible({ timeout: 15000 });
        await expect(
          page
            .getByText('هذه الشهادة غير مفعّلة حاليًا، ولا يمكن اعتمادها كشهادة سارية.')
            .filter({ visible: true })
            .first()
        ).toBeVisible();
      } finally {
        const restored = await page.request.post(
          `/api/v1/admin/certificates/${certificateUuid}/toggle-status`,
          { data: { is_active: true, reason: 'E2E restore certificate state' } }
        );
        expect(restored.status()).toBe(200);
      }

      await page.goto('/certificates/verify', { waitUntil: 'domcontentloaded' });
      await fillCertificateNumber(page, certificateNumber);
      await expect(
        page.getByText('شهادة معتمدة وصالحة').filter({ visible: true }).first()
      ).toBeVisible({ timeout: 15000 });
    }
  });
});
