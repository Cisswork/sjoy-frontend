'use server';

import { revalidatePath } from 'next/cache';
import { send } from '@/lib/api';
import type { ActionState, UserView } from '@/lib/types';

const USER_ID = /^usr_[1-9]\d{0,14}$/;
const LABEL: Record<string, string> = { active: 'active again', suspended: 'suspended', blocked: 'blocked' };

export async function changeUserStatus(userId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  if (!USER_ID.test(userId)) return { error: 'Unknown user.' };
  const status = String(form.get('status') ?? '');
  const reason = String(form.get('reason') ?? '').trim();
  const r = await send<UserView>('POST', `/users/${userId}/status`, { status, ...(reason ? { reason } : {}) });
  if (!r.ok) return { error: r.message, fields: { reason } };
  revalidatePath(`/users/${userId}`);
  revalidatePath(`/hosts/${userId}`);
  return { ok: `The account is now ${LABEL[status] ?? status}.` };
}
