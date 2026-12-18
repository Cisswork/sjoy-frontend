'use server';

import { revalidatePath } from 'next/cache';
import { send } from '@/lib/api';
import type { ActionState, LegalPageDetail, LegalSlug } from '@/lib/types';

const SLUGS: LegalSlug[] = ['terms', 'privacy', 'guidelines', 'host-agreement', 'delete-account'];

export async function savePage(slug: LegalSlug, _prev: ActionState, form: FormData): Promise<ActionState> {
  if (!SLUGS.includes(slug)) return { error: 'Unknown page.' };
  const title = String(form.get('title') ?? '').trim();
  const content = String(form.get('content') ?? '');
  const newVersion = form.get('newVersion') === 'on';
  const r = await send<LegalPageDetail>('PUT', `/pages/${slug}`, { title, content, ...(newVersion ? { newVersion: true } : {}) });
  if (!r.ok) return { error: r.message };
  revalidatePath('/legal');
  revalidatePath(`/legal/${slug}`);
  return {
    ok: newVersion
      ? `Saved as version ${r.data.version}. The app asks everyone to accept it the next time they open it.`
      : 'Saved. The app shows the new text now.',
  };
}
