'use server';

import { redirect } from 'next/navigation';
import { request } from '@/lib/api';
import { clearToken } from '@/lib/session';

export async function logout() {
  await request('POST', '/auth/logout'); // ends the session on the server; ignore if it already ended
  await clearToken();
  redirect('/login');
}
