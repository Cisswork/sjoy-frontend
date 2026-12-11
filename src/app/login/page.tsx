import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { request } from '@/lib/api';
import { getToken, safeNext } from '@/lib/session';
import { param } from '@/lib/format';
import type { Me } from '@/lib/types';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = { title: 'Log in' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const next = safeNext(param(sp, 'next'));
  // Already logged in: go straight in. (A dead cookie just shows the form.)
  if (await getToken()) {
    const me = await request<Me>('GET', '/auth/me');
    if (me.ok) redirect(next);
  }
  const expired = param(sp, 'expired') === '1';

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-lg bg-brand-600 text-lg font-bold text-white">S</span>
          <div>
            <h1 className="text-lg font-semibold text-gray-900">SJoy Admin</h1>
            <p className="text-sm text-gray-500">Log in with your admin account</p>
          </div>
        </div>
        <div className="card p-6">
          {expired && (
            <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-600/25 ring-inset">
              Your session ended. Please log in again.
            </p>
          )}
          <LoginForm next={next} />
        </div>
        <p className="mt-4 text-center text-xs text-gray-500">No account or forgot the password? Ask a Super Admin.</p>
      </div>
    </main>
  );
}
