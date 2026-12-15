'use server';

import { revalidatePath } from 'next/cache';
import { send } from '@/lib/api';
import type { ActionState, CoinAdjustment, UserView } from '@/lib/types';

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

export async function adjustUserCoins(userId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  if (!USER_ID.test(userId)) return { error: 'Unknown user.' };
  const direction = String(form.get('direction') ?? '');
  const kind = String(form.get('kind') ?? 'correction');
  const coins = String(form.get('coins') ?? '').trim();
  const reason = String(form.get('reason') ?? '').trim();
  const fields = { reason };
  if (!/^\d{1,6}$/.test(coins) || Number(coins) < 1) return { error: 'Enter the coins as a whole number.', fields };
  const r = await send<{ adjustment: CoinAdjustment }>('POST', `/users/${userId}/coins`, { direction, kind, coins: Number(coins), reason });
  if (!r.ok) return { error: r.message, fields };
  revalidatePath(`/users/${userId}`);
  const a = r.data.adjustment;
  const n = a.coins.toLocaleString('en-IN');
  return { ok: `${a.direction === 'credit' ? `Added ${n}` : `Removed ${n}`} coins. New balance ${a.balanceAfter.toLocaleString('en-IN')}.` };
}
