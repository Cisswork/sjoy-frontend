'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { send } from '@/lib/api';
import type { ActionState } from '@/lib/types';

const IDS = { call: /^call_[1-9]\d{0,14}$/, room: /^room_[1-9]\d{0,14}$/ } as const;

// Ends a call or a voice room. Both apps are told at once; minutes already charged stay charged.
export async function endLive(kind: 'call' | 'room', id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  if (!(kind in IDS) || !IDS[kind].test(id)) return { error: `Unknown ${kind}.` };
  const reason = String(form.get('reason') ?? '').trim();
  if (reason.length < 3) return { error: 'Write why you are ending it (at least 3 characters).', fields: { reason } };
  const r = await send('POST', `/${kind === 'call' ? 'calls' : 'rooms'}/${id}/end`, { reason });
  if (!r.ok) return { error: r.message, fields: { reason } };
  revalidatePath('/live');
  revalidatePath('/');
  redirect(`/live?ended=${id}`);
}
