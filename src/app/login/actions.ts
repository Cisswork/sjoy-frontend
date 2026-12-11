'use server';

import { redirect } from 'next/navigation';
import { request } from '@/lib/api';
import { safeNext, setToken } from '@/lib/session';
import type { ActionState, LoginResult } from '@/lib/types';

export async function login(_prev: ActionState, form: FormData): Promise<ActionState> {
  const email = String(form.get('email') ?? '').trim();
  const password = String(form.get('password') ?? '');
  const fields = { email };
  if (!email || !password) return { error: 'Enter your email and password.', fields };

  const r = await request<LoginResult>('POST', '/auth/login', { body: { email, password }, auth: false });
  if (!r.ok) return { error: r.message, fields };

  await setToken(r.data.token, r.data.expiresAt);
  redirect(safeNext(form.get('next')));
}
