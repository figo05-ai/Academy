import { test, expect } from '@playwright/test';

import { createHash } from "crypto";

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const supervisor = { email: 'phase01.supervisor@academy.test', password: 'Secret123!' };
const student = { email: 'phase01.student@academy.test', password: 'password123' };

async function loginBff(request: any, base: string, user = supervisor) {
  await request.get(`${base}/signin?redirect=/admin/academy/tools`);
  const res = await request.post(`${base}/api/auth/login`, {
    data: user,
    headers: { Origin: base, Referer: `${base}/signin` },
  });
  expect(res.status()).toBe(200);
}

async function findTool(request: any, base: string, slug: string) {
  const res = await request.get(`${base}/api/v1/admin/tools?search=${encodeURIComponent(slug)}`);
  expect(res.status()).toBe(200);
  return (await res.json()).tools.find((t: any) => t.slug === slug);
}

test.describe.serial('Phase 01 — Real activation providers', () => {
  test.describe.configure({ timeout: 120000 });

  // The isolated local server intentionally uses the production 10/minute
  // pairing throttle. Give the next provider its own window instead of
  // weakening that security control.
  test.afterEach(async () => {
    await new Promise((resolve) => setTimeout(resolve, 61000));
  });
  test('AutoCAD device pairing, approval, token exchange, status and revocation', async ({ request }) => {
    await loginBff(request, BASE);
    const tool = await findTool(request, BASE, 'autocad');
    expect(tool).toBeTruthy();

    const verifier = 'a'.repeat(64);
    const challenge = createHash('sha256').update(verifier).digest('hex');
    const start = await request.post(`${BASE}/api/v1/autocad/auth/device`, { data: { challenge, remember: false } });
    expect(start.status()).toBe(200);
    const pair = await start.json();
    const pending = await request.post(`${BASE}/api/v1/autocad/auth/exchange`, { data: { device_code: pair.device_code, verifier } });
    expect(pending.status()).toBe(202);

    await loginBff(request, BASE, student);
    const verify = await request.get(`${BASE}/api/v1/tools/autocad/activation/device-code/verify?code=${pair.user_code}`);
    expect(verify.status()).toBe(200);
    const approve = await request.post(`${BASE}/api/v1/tools/autocad/activation/approve`, { data: { code: pair.user_code } });
    expect(approve.status()).toBe(200);

    const exchanged = await request.post(`${BASE}/api/v1/autocad/auth/exchange`, { data: { device_code: pair.device_code, verifier } });
    expect(exchanged.status()).toBe(200);
    const bearer = (await exchanged.json()).token;
    const status = await request.get(`${BASE}/api/v1/autocad/license/status`, { headers: { Authorization: `Bearer ${bearer}`, 'X-Device-Code': pair.device_code } });
    expect(status.status()).toBe(200);

    await loginBff(request, BASE);
    const dashboard = await request.get(`${BASE}/api/v1/admin/tools/${tool.uuid}/activation`);
    expect(dashboard.status()).toBe(200);
    const data = await dashboard.json();
    const device = data.devices.find((d: any) => d.user_email === student.email);
    expect(device).toBeTruthy();
    const revoke = await request.post(`${BASE}/api/v1/admin/tools/${tool.uuid}/activation/devices/${device.id}/revoke`);
    expect(revoke.status()).toBe(200);
    const denied = await request.get(`${BASE}/api/v1/autocad/license/status`, { headers: { Authorization: `Bearer ${bearer}`, 'X-Device-Code': pair.device_code } });
    expect([401, 403]).toContain(denied.status());
  });

  test('SketchUp device pairing, approval, token exchange and device-bound status', async ({ request }) => {
    await loginBff(request, BASE);
    const tool = await findTool(request, BASE, 'sketchup');
    expect(tool).toBeTruthy();
    // The SketchUp plugin API requires TLS. Locally the BFF terminates plain
    // HTTP, so the test announces the secure hop a production proxy makes; the
    // app honours it only because the loopback BFF is a trusted proxy.
    const SECURE = { 'X-Forwarded-Proto': 'https' };
    const verifier = 'b'.repeat(64);
    const challenge = createHash('sha256').update(verifier).digest('hex');
    const start = await request.post(`${BASE}/api/v1/sketchup/auth/device`, { data: { challenge, remember: false }, headers: SECURE });
    expect(start.status()).toBe(200);
    const pair = await start.json();
    await loginBff(request, BASE, student);
    const verify = await request.get(`${BASE}/api/v1/tools/sketchup/activation/device-code/verify?code=${pair.user_code}`, { headers: SECURE });
    expect(verify.status()).toBe(200);
    const approve = await request.post(`${BASE}/api/v1/tools/sketchup/activation/approve`, { data: { code: pair.user_code }, headers: SECURE });
    expect(approve.status()).toBe(200);
    const exchanged = await request.post(`${BASE}/api/v1/sketchup/auth/exchange`, { data: { device_code: pair.device_code, verifier }, headers: SECURE });
    expect(exchanged.status()).toBe(200);
    const bearer = (await exchanged.json()).token;
    const status = await request.get(`${BASE}/api/v1/sketchup/license/status`, { headers: { ...SECURE, Authorization: `Bearer ${bearer}`, 'X-Device-Code': pair.device_code } });
    expect(status.status()).toBe(200);

    await loginBff(request, BASE);
    const dashboard = await request.get(`${BASE}/api/v1/admin/tools/${tool.uuid}/activation`);
    expect(dashboard.status()).toBe(200);
    const data = await dashboard.json();
    expect(data.devices.some((d: any) => d.user_email === student.email)).toBe(true);
  });

  test('Maxtree credential activation returns a real scoped token and live license status', async ({ request }) => {
    await loginBff(request, BASE);
    const tool = await findTool(request, BASE, 'maxtree');
    expect(tool).toBeTruthy();
    const login = await request.post(`${BASE}/api/v1/maxtree/auth/login`, { data: student });
    expect(login.status()).toBe(200);
    const body = await login.json();
    expect(body.token).toBeTruthy();
    expect(body.license.is_active).toBe(true);
    const status = await request.get(`${BASE}/api/v1/maxtree/license/status`, { headers: { Authorization: `Bearer ${body.token}` } });
    expect(status.status()).toBe(200);
    const dashboard = await request.get(`${BASE}/api/v1/admin/tools/${tool.uuid}/activation`);
    expect(dashboard.status()).toBe(200);
    const history = (await dashboard.json()).history;
    expect(Array.isArray(history)).toBe(true);
  });
});
