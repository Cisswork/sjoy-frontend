'use client';

import { useActionState, useState } from 'react';
import { Check, X } from 'lucide-react';
import { FormError, Modal, SubmitButton } from '@/components/forms';
import { fmtNumber } from '@/lib/format';
import type { ActionState } from '@/lib/types';
import { markPayoutPaid, rejectPayout } from '../actions';

const REASONS = [
  'UPI ID is wrong or not active',
  'Bank details do not match the account holder',
  'Name does not match the host',
  'Please contact support',
];

export function PayoutActions({ payoutId, coins, hostName }: { payoutId: string; coins: number; hostName: string }) {
  const [open, setOpen] = useState<'paid' | 'reject' | null>(null);
  const [paidState, paid] = useActionState<ActionState, FormData>(markPayoutPaid.bind(null, payoutId), {});
  const [rejectState, reject] = useActionState<ActionState, FormData>(rejectPayout.bind(null, payoutId), {});
  const [reason, setReason] = useState('');
  const keep = (s: ActionState, k: string) => (s.error ? s.fields?.[k] : undefined);

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-good" onClick={() => setOpen('paid')}>
          <Check className="size-4" aria-hidden />
          Mark as paid
        </button>
        <button type="button" className="btn btn-danger" onClick={() => setOpen('reject')}>
          <X className="size-4" aria-hidden />
          Reject
        </button>
      </div>

      <Modal open={open === 'paid'} onClose={() => setOpen(null)} title={`Record payout to ${hostName}`}>
        <form action={paid} className="space-y-4">
          <p className="text-sm text-gray-600">
            Send the money first (bank or UPI), then record it here. The host asked for {fmtNumber(coins)} coins; enter the rupees
            you actually sent.
          </p>
          <div>
            <label htmlFor="reference" className="label">
              UTR / transaction reference
            </label>
            <input
              id="reference"
              name="reference"
              required
              minLength={4}
              maxLength={100}
              pattern="[A-Za-z0-9 .\/_\-]+"
              title="Letters, digits, spaces and . / _ -"
              autoComplete="off"
              defaultValue={keep(paidState, 'reference')}
              className="input font-mono"
            />
          </div>
          <div>
            <label htmlFor="amountInr" className="label">
              Rupees sent
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-gray-500" aria-hidden>
                ₹
              </span>
              <input
                id="amountInr"
                name="amountInr"
                type="number"
                inputMode="numeric"
                required
                min={1}
                max={10000000}
                step={1}
                defaultValue={keep(paidState, 'amountInr')}
                className="input pl-7 tabular-nums"
              />
            </div>
          </div>
          <div>
            <label htmlFor="note" className="label">
              Note (optional, for the audit log)
            </label>
            <input id="note" name="note" maxLength={500} defaultValue={keep(paidState, 'note')} className="input" placeholder="e.g. Paid by IMPS" />
          </div>
          {paidState.error && <FormError>{paidState.error}</FormError>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(null)}>
              Cancel
            </button>
            <SubmitButton className="btn btn-good" pendingText="Saving…">
              Mark as paid
            </SubmitButton>
          </div>
        </form>
      </Modal>

      <Modal open={open === 'reject'} onClose={() => setOpen(null)} title="Reject this payout?">
        <form action={reject} className="space-y-4">
          <p className="text-sm text-gray-600">
            The {fmtNumber(coins)} coins go back to {hostName}&apos;s earnings, so they can ask again.
          </p>
          <div>
            <label htmlFor="payout-reason" className="label">
              Reason (the host sees this)
            </label>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {REASONS.map((r) => (
                <button key={r} type="button" onClick={() => setReason(r)} className="rounded-md bg-gray-100 px-2 py-1 text-xs text-gray-700 hover:bg-gray-200">
                  {r}
                </button>
              ))}
            </div>
            <textarea
              id="payout-reason"
              name="reason"
              rows={3}
              required
              minLength={3}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="input"
            />
          </div>
          {rejectState.error && <FormError>{rejectState.error}</FormError>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(null)}>
              Cancel
            </button>
            <SubmitButton className="btn btn-danger" pendingText="Rejecting…">
              Reject payout
            </SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}
