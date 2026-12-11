'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { send } from '@/lib/api';
import type { ActionState, HostDetail } from '@/lib/types';

const USER_ID = /^usr_[1-9]\d{0,14}$/;

function refresh(userId: string) {
  revalidatePath(`/hosts/${userId}`);
  revalidatePath('/hosts');
  revalidatePath(`/users/${userId}`);
}

export async function approveHost(userId: string, _prev: ActionState): Promise<ActionState> {
  if (!USER_ID.test(userId)) return { error: 'Unknown user.' };
  const r = await send<HostDetail>('POST', `/hosts/${userId}/approve`);
  if (!r.ok) return { error: r.message };
  refresh(userId);
  // The review box disappears once decided, so the page shows the result from ?done=.
  redirect(`/hosts/${userId}?done=approved`);
}

export async function rejectHost(userId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  if (!USER_ID.test(userId)) return { error: 'Unknown user.' };
  const reason = String(form.get('reason') ?? '').trim();
  const r = await send<HostDetail>('POST', `/hosts/${userId}/reject`, { reason });
  if (!r.ok) return { error: r.message, fields: { reason } };
  refresh(userId);
  redirect(`/hosts/${userId}?done=rejected`);
}
