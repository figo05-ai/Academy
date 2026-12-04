import { APIRequestContext, expect } from '@playwright/test';

export interface ApiResult<T = any> {
  status: number;
  body: T;
}

export async function api<T = any>(
  request: APIRequestContext,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  url: string,
  data?: unknown,
  token?: string
): Promise<ApiResult<T>> {
  const headers: Record<string, string> = {
    Origin: 'http://localhost:3000',
    Accept: 'application/json',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await request.fetch(url, {
    method,
    data: data as any,
    headers,
  });
  const contentType = response.headers()['content-type'] || '';
  const body = contentType.includes('application/json') ? await response.json() : await response.text();
  return { status: response.status(), body };
}

export async function bffLogin(
  request: APIRequestContext,
  email: string,
  password: string
): Promise<ApiResult<any>> {
  return api<any>(request, 'POST', '/api/auth/login', { email, password });
}

export function futureIso(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

export async function createCourse(
  request: APIRequestContext,
  runId: string,
  overrides: Record<string, unknown> = {}
): Promise<{ uuid: string; title: string; price: number; description: string }> {
  const title = `E2E Acceptance ${runId} Course`;
  const description = `Synthetic acceptance course ${runId}`;
  const price = 321;
  const result = await api<any>(request, 'POST', '/api/v1/admin/courses', { title, description, price, ...overrides });
  expect(result.status, JSON.stringify(result.body)).toBe(201);
  expect(result.body?.data?.uuid).toMatch(/^[0-9a-f-]{36}$/i);
  return { uuid: result.body.data.uuid, title, price, description };
}

export async function createRound(
  request: APIRequestContext,
  runId: string,
  courseUuid: string,
  overrides: Record<string, unknown> = {},
  token?: string
): Promise<{ uuid: string; title: string }> {
  const payload = {
    title: `E2E Acceptance ${runId} Round`,
    type: 'online',
    capacity: 20,
    is_project_required: false,
    start_date: futureIso(-1),
    end_date: futureIso(30),
    ...overrides,
  };
  const result = await api<any>(request, 'POST', `/api/v1/admin/courses/${courseUuid}/rounds`, payload, token);
  expect(result.status, JSON.stringify(result.body)).toBe(201);
  expect(result.body?.data?.uuid).toMatch(/^[0-9a-f-]{36}$/i);
  return { uuid: result.body.data.uuid, title: String(payload.title) };
}

