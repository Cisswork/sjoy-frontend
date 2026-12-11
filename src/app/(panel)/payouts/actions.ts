'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { send } from '@/lib/api';
import type { ActionState, Payout } from '@/lib/types';

const PAYOUT_ID = /^pay_[1-9]\d{0,14}$/;

function refresh(payoutId: string) {
  revalidatePath(`/payouts/${payoutId}`);
  revalidatePath('/payouts');
  revalidatePath('/');
}

export async function markPayoutPaid(payoutId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  if (!PAYOUT_ID.test(payoutId)) return { error: 'Unknown payout.' };
  const reference = String(form.get('reference') ?? '').trim();
  const amount = String(form.get('amountInr') ?? '').trim();
  const note = String(form.get('note') ?? '').trim();
  const fields = { reference, amountInr: amount, note };
  if (!/^\d{1,8}$/.test(amount) || Number(amount) < 1) return { error: 'Enter the rupees you sent, as a whole number.', fields };
  const r = await send<{ payout: Payout }>('POST', `/payouts/${payoutId}/paid`, {
    reference,
    amountInr: Number(amount),
    ...(note ? { note } : {}),
  });
  if (!r.ok) return { error: r.message, fields };
  refresh(payoutId);
  redirect(`/payouts/${payoutId}?done=paid`);
}

export async function rejectPayout(payoutId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  if (!PAYOUT_ID.test(payoutId)) return { error: 'Unknown payout.' };
  const reason = String(form.get('reason') ?? '').trim();
  const r = await send<{ payout: Payout }>('POST', `/payouts/${payoutId}/reject`, { reason });
  if (!r.ok) return { error: r.message, fields: { reason } };
  refresh(payoutId);
  redirect(`/payouts/${payoutId}?done=rejected`);
}
