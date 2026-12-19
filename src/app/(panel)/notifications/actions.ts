'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { request, send } from '@/lib/api';
import type { ActionState, AdminUser, BroadcastView, Page } from '@/lib/types';
import { MAX_CHOSEN, MESSAGE_MAX, TITLE_MAX, USER_ID, toPerson, type Person } from './labels';

// The people picker: users and hosts by name, phone or usr_ id. Deleted accounts cannot get it.
export async function searchPeople(q: string): Promise<{ people: Person[]; error?: string }> {
  const text = String(q ?? '').trim().slice(0, 80);
  if (!text) return { people: [] };
  const r = await request<Page<AdminUser>>('GET', '/users', { query: { q: text, limit: 8 } });
  if (!r.ok) return { people: [], error: r.message };
  return { people: r.data.items.map(toPerson).filter((p): p is Person => p !== null) };
}

export async function sendNotification(_prev: ActionState, form: FormData): Promise<ActionState> {
  const audience = String(form.get('audience') ?? '');
  const userIds = form.getAll('userIds').map(String).filter((id) => USER_ID.test(id));
  const title = String(form.get('title') ?? '').trim();
  const message = String(form.get('message') ?? '').trim();
  if (!['chosen', 'hosts', 'users', 'everyone'].includes(audience)) return { error: 'Choose who gets it.' };
  if (audience === 'chosen' && !userIds.length) return { error: 'Add at least one user or host.' };
  if (audience === 'chosen' && userIds.length > MAX_CHOSEN) return { error: `Choose at most ${MAX_CHOSEN} people, or send to a group.` };
  if (!title) return { error: 'Write a subject.' };
  if (title.length > TITLE_MAX) return { error: `The subject can be at most ${TITLE_MAX} characters.` };
  if (!message) return { error: 'Write a message.' };
  if (message.length > MESSAGE_MAX) return { error: `The message can be at most ${MESSAGE_MAX} characters.` };
  const group = audience !== 'chosen';
  if (group && form.get('confirm') !== 'yes') return { error: 'Tick the box to confirm sending to the whole group.' };

  const r = await send<BroadcastView>('POST', '/notifications', {
    audience,
    title,
    message,
    ...(group ? { confirm: true } : { userIds }),
  });
  if (!r.ok) return { error: r.message };
  revalidatePath('/notifications');
  redirect(`/notifications/${r.data.notification.id}?sent=1`);
}
