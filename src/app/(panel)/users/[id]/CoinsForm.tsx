'use client';

import { useActionState, useEffect, useState } from 'react';
import { FormError, Modal, SubmitButton } from '@/components/forms';
import type { ActionState } from '@/lib/types';
import { adjustUserCoins } from '../actions';

const MAX = 100000;
const num = new Intl.NumberFormat('en-IN');

// Add or remove coins by hand: a refund for a failed call, or fixing a mistake.
export function CoinsForm({ userId, name, balance }: { userId: string; name: string; balance: number }) {
  const [open, setOpen] = useState(false);
  const [direction, setDirection] = useState<'credit' | 'debit'>('credit');
  const [kind, setKind] = useState<'refund' | 'correction'>('refund');
  const [coins, setCoins] = useState('');
  const [state, action] = useActionState<ActionState, FormData>(adjustUserCoins.bind(null, userId), {});

  useEffect(() => {
    if (state.ok) {
      setOpen(false);
      setCoins('');
    }
  }, [state]);

  const n = /^\d+$/.test(coins) ? Number(coins) : 0;
  const after = direction === 'credit' ? balance + n : balance - n;
  const tooMany = direction === 'debit' && n > balance;

  const choose = (d: 'credit' | 'debit') => {
    setDirection(d);
    if (d === 'debit') setKind('correction');
  };

  return (
    <div className="mt-2">
      <button type="button" className="text-sm font-semibold text-brand-700 hover:underline" onClick={() => setOpen(true)}>
        Add or remove coins
      </button>
      {state.ok && !open && (
        <p role="status" className="mt-1 text-xs font-medium text-green-700">
          {state.ok}
        </p>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={`Coins for ${name || userId}`}>
        <form action={action} className="space-y-4">
          <fieldset>
            <legend className="label">What to do</legend>
            <div className="grid grid-cols-2 gap-2">
              {(['credit', 'debit'] as const).map((d) => (
                <label
                  key={d}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold ring-1 ${
                    direction === d ? 'bg-brand-50 text-brand-800 ring-brand-500' : 'text-gray-700 ring-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <input type="radio" name="direction" value={d} checked={direction === d} onChange={() => choose(d)} className="sr-only" />
                  {d === 'credit' ? 'Add coins' : 'Remove coins'}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="adj-kind" className="label">
              Why
            </label>
            <select id="adj-kind" name="kind" value={kind} onChange={(e) => setKind(e.target.value as 'refund' | 'correction')} className="input">
              {direction === 'credit' && <option value="refund">Refund (call failed, coins lost)</option>}
              <option value="correction">Correction (fixing a mistake)</option>
            </select>
          </div>

          <div>
            <label htmlFor="adj-coins" className="label">
              Coins
            </label>
            <input
              id="adj-coins"
              name="coins"
              inputMode="numeric"
              pattern="[0-9]*"
              required
              value={coins}
              onChange={(e) => setCoins(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="input tabular-nums"
              placeholder="e.g. 50"
            />
            <p className={`mt-1 text-xs ${tooMany ? 'font-medium text-red-700' : 'text-gray-500'}`}>
              {tooMany
                ? `They have only ${num.format(balance)} coins.`
                : `Balance ${num.format(balance)} → ${num.format(Math.max(0, after))} coins`}
              {n > MAX && ` At most ${num.format(MAX)} at a time.`}
            </p>
          </div>

          <div>
            <label htmlFor="adj-reason" className="label">
              Reason
            </label>
            <textarea
              id="adj-reason"
              name="reason"
              rows={2}
              required
              minLength={3}
              maxLength={500}
              defaultValue={state.error ? state.fields?.reason : undefined}
              className="input"
              placeholder={direction === 'credit' ? 'e.g. Call call_12 dropped after 10 seconds' : 'e.g. Added twice by mistake on 3 Dec'}
            />
            <p className="mt-1 text-xs text-gray-500">Shown in their coin ledger and saved in the audit log with your name.</p>
          </div>

          {state.error && <FormError>{state.error}</FormError>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <SubmitButton className={direction === 'credit' ? 'btn btn-primary' : 'btn btn-danger'} pendingText="Saving…" disabled={!n || tooMany || n > MAX}>
              {direction === 'credit' ? `Add ${n ? num.format(n) : ''} coins` : `Remove ${n ? num.format(n) : ''} coins`}
            </SubmitButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
