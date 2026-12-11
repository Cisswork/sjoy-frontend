import type { Metadata } from 'next';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { Activity, ScrollText, ShieldCheck } from 'lucide-react';
import { request } from '@/lib/api';
import { getToken, safeNext } from '@/lib/session';
import { param } from '@/lib/format';
import type { Me } from '@/lib/types';
import logo from '@/assets/sjoy-logo.png';
import mark from '@/assets/sjoy-mark.png';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = { title: 'Log in' };

const FEATURES = [
  { icon: Activity, title: 'Live dashboard', text: 'Calls, rooms, revenue and new users as they happen' },
  { icon: ShieldCheck, title: 'Host KYC review', text: 'Check ID documents, then approve or reject with a reason' },
  { icon: ScrollText, title: 'Audit log', text: 'Every admin action is recorded with who, when and why' },
];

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
    <main className="grid min-h-screen lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      {/* Brand panel */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-night-900 p-12 text-white lg:flex xl:p-16">
        <div aria-hidden className="pointer-events-none absolute -top-32 -left-24 size-[28rem] rounded-full bg-fuchsia-600/30 blur-[110px]" />
        <div aria-hidden className="pointer-events-none absolute -right-24 -bottom-40 size-[30rem] rounded-full bg-violet-600/30 blur-[110px]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgb(255_255_255/0.06)_1px,transparent_0)] [background-size:24px_24px]" />

        <div className="relative flex items-center gap-3">
          <Image src={mark} alt="" width={40} height={40} unoptimized className="rounded-xl" />
          <span className="text-lg font-bold tracking-tight">SJoy Admin</span>
        </div>

        <div className="relative max-w-lg">
          <Image
            src={logo}
            alt="SJoy, 1 to 1 video calling"
            width={208}
            height={208}
            unoptimized
            priority
            className="drop-shadow-[0_20px_45px_rgba(192,38,211,0.35)]"
          />
          <h2 className="mt-10 text-4xl leading-tight font-bold tracking-tight xl:text-[44px]">
            Everything SJoy, <span className="text-gradient-brand">in one place.</span>
          </h2>
          <p className="mt-4 text-base text-white/60">Watch the app live, review new hosts and keep every action on record.</p>
          <ul className="mt-10 space-y-5">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/[0.07] ring-1 ring-white/10" aria-hidden>
                  <Icon className="size-5 text-fuchsia-300" />
                </span>
                <span>
                  <span className="block font-semibold">{title}</span>
                  <span className="block text-sm text-white/55">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/40">© {new Date().getFullYear()} SJoy · For authorised admins only</p>
      </section>

      {/* Form */}
      <section className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex justify-center lg:hidden">
            <Image src={logo} alt="SJoy, 1 to 1 video calling" width={112} height={112} unoptimized priority />
          </div>
          <div className="card p-7 sm:p-9">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">Welcome back</h1>
            <p className="mt-1 text-sm text-gray-500">Log in with your SJoy admin account</p>
            {expired && (
              <p className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-600/25 ring-inset">
                Your session ended. Please log in again.
              </p>
            )}
            <div className="mt-7">
              <LoginForm next={next} />
            </div>
          </div>
          <p className="mt-6 text-center text-xs text-gray-500">No account or forgot the password? Ask a Super Admin.</p>
        </div>
      </section>
    </main>
  );
}
