import 'server-only';
import { cache } from 'react';
import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { getToken, safeNext } from './session';
import { PATH_HEADER } from './request-path';
import type { Me } from './types';

// Server-side client for sjoy-backend /v1/admin. Pages and server actions call it; the browser never does.
export const API_URL = (process.env.SJOY_API_URL || 'http://localhost:3115').replace(/\/+$/, '');

type QueryValue = string | number | undefined | null;
export type Query = Record<string, QueryValue>;

export type Result<T> = { ok: true; data: T } | { ok: false; status: number; code: string; message: string };

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

// The admin's IP and browser for the backend's rate limits and audit log. Behind nginx the
// client IP is X-Real-IP, or the last X-Forwarded-For entry (the one nginx added).
async function forwardHeaders(): Promise<Record<string, string>> {
  const h = await headers();
  const out: Record<string, string> = {};
  const ip = h.get('x-real-ip')?.trim() || h.get('x-forwarded-for')?.split(',').pop()?.trim();
  if (ip && /^[0-9a-fA-F:.]{2,45}$/.test(ip)) out['x-forwarded-for'] = ip;
  const ua = h.get('user-agent');
  if (ua) out['user-agent'] = ua.slice(0, 255);
  return out;
}

export function buildUrl(path: string, query?: Query) {
  const url = new URL(`${API_URL}/v1/admin${path}`);
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  }
  return url;
}

export async function rawRequest(
  method: string,
  path: string,
  { query, body, token }: { query?: Query; body?: unknown; token?: string | null } = {},
): Promise<Response> {
  const h: Record<string, string> = { accept: 'application/json', ...(await forwardHeaders()) };
  if (token) h.authorization = `Bearer ${token}`;
  if (body !== undefined) h['content-type'] = 'application/json';
  return fetch(buildUrl(path, query), {
    method,
    headers: h,
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  });
}

export async function request<T>(
  method: string,
  path: string,
  opts: { query?: Query; body?: unknown; auth?: boolean } = {},
): Promise<Result<T>> {
  const token = opts.auth === false ? null : await getToken();
  let res: Response;
  try {
    res = await rawRequest(method, path, { ...opts, token });
  } catch {
    return { ok: false, status: 503, code: 'UNREACHABLE', message: 'The API server is not reachable. Try again in a minute.' };
  }
  const json = await res.json().catch(() => null);
  if (res.ok) return { ok: true, data: json as T };
  return {
    ok: false,
    status: res.status,
    code: json?.error?.code ?? 'INTERNAL',
    message: json?.error?.message ?? 'Something went wrong',
  };
}

// To the login page, which brings the admin back to this page afterwards.
async function toLogin(expired: boolean): Promise<never> {
  const q = new URLSearchParams();
  if (expired) q.set('expired', '1');
  const next = safeNext((await headers()).get(PATH_HEADER));
  if (next !== '/') q.set('next', next);
  const qs = q.toString();
  redirect(qs ? `/login?${qs}` : '/login');
}

// For pages: no session -> login; 404 -> the not-found page; anything else -> the error page.
export async function get<T>(path: string, query?: Query): Promise<T> {
  if (!(await getToken())) return toLogin(false);
  const r = await request<T>('GET', path, { query });
  if (r.ok) return r.data;
  if (r.status === 401) return toLogin(true);
  if (r.status === 404) notFound();
  throw new ApiError(r.status, r.code, r.message);
}

// For server actions: returns the error for the form instead of throwing; 401 -> login.
export async function send<T>(method: 'POST' | 'PATCH' | 'PUT' | 'DELETE', path: string, body: unknown = {}): Promise<Result<T>> {
  const r = await request<T>(method, path, { body });
  if (!r.ok && r.status === 401) return toLogin(true);
  return r;
}

// Once per request, shared by the layout and the page.
export const getMe = cache(() => get<Me>('/auth/me'));
