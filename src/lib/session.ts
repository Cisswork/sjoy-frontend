import 'server-only';
import { cookies } from 'next/headers';

// The backend's admin token lives only in this httpOnly cookie; the browser's JavaScript never sees it.
export const SESSION_COOKIE = 'sjoy_admin_session';

const secure = process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE !== 'false' : process.env.NODE_ENV === 'production';

export async function getToken(): Promise<string | null> {
  return (await cookies()).get(SESSION_COOKIE)?.value ?? null;
}

// Only from a server action or route handler.
export async function setToken(token: string, expiresAt: string) {
  const seconds = Math.max(60, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: seconds,
  });
}

export async function clearToken() {
  (await cookies()).delete(SESSION_COOKIE);
}

// A same-site path to go back to after login, never another site.
export function safeNext(value: unknown): string {
  const s = typeof value === 'string' ? value : '';
  return s.startsWith('/') && !s.startsWith('//') && !s.startsWith('/\\') && !s.startsWith('/login') ? s : '/';
}
