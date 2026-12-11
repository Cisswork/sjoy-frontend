'use server';

import { send } from '@/lib/api';
import type { ActionState } from '@/lib/types';

export async function changePassword(_prev: ActionState, form: FormData): Promise<ActionState> {
  const currentPassword = String(form.get('currentPassword') ?? '');
  const newPassword = String(form.get('newPassword') ?? '');
  const confirm = String(form.get('confirmPassword') ?? '');
  if (!currentPassword || !newPassword) return { error: 'Fill in all fields.' };
  if (newPassword !== confirm) return { error: 'The two new passwords do not match.' };
  const r = await send('POST', '/auth/password', { currentPassword, newPassword });
  if (!r.ok) return { error: r.message };
  return { ok: 'Password changed. Your other sessions were logged out.' };
}
