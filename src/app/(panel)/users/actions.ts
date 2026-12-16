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

// Turns VIP on (free days, added to a running membership) or off now. Not a payment.
export async function setUserVip(userId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  if (!USER_ID.test(userId)) return { error: 'Unknown user.' };
  const action = String(form.get('action') ?? '');
  const daysRaw = String(form.get('days') ?? '').trim();
  const reason = String(form.get('reason') ?? '').trim();
  const fields = { reason, days: daysRaw };
  if (action !== 'activate' && action !== 'deactivate') return { error: 'Choose what to do.', fields };
  if (action === 'activate' && daysRaw && !/^\d{1,4}$/.test(daysRaw)) return { error: 'Enter the days as a whole number.', fields };
  const body = { action, reason, ...(action === 'activate' && daysRaw ? { days: Number(daysRaw) } : {}) };
  const r = await send<UserView>('POST', `/users/${userId}/vip`, body);
  if (!r.ok) return { error: r.message, fields };
  revalidatePath(`/users/${userId}`);
  const until = r.data.user.vipExpiresAt;
  return {
    ok:
      action === 'activate' && until
        ? `VIP is on until ${new Date(until).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })}.`
        : 'VIP is off now.',
  };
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
