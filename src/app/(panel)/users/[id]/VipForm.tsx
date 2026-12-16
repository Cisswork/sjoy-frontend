'use client';

import { useActionState, useEffect, useState } from 'react';
import { FormError, Modal, SubmitButton } from '@/components/forms';
import type { ActionState } from '@/lib/types';
import { setUserVip } from '../actions';

// Turn VIP on by hand (free days, e.g. after a failed payment) or off now.
export function VipForm({ userId, name, isVip }: { userId: string; name: string; isVip: boolean }) {
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState<'activate' | 'deactivate'>(isVip ? 'deactivate' : 'activate');
  const [state, formAction] = useActionState<ActionState, FormData>(setUserVip.bind(null, userId), {});

  useEffect(() => {
    if (state.ok) setOpen(false);
  }, [state]);

  const openWith = () => {
    setAction(isVip ? 'deactivate' : 'activate');
    setOpen(true);
  };

  return (
    <div className="mt-2">
      <button type="button" className="text-sm font-semibold text-brand-700 hover:underline" onClick={openWith}>
        {isVip ? 'Add days or end VIP' : 'Give VIP'}
      </button>
      {state.ok && !open && (
        <p role="status" className="mt-1 text-xs font-medium text-green-700">
          {state.ok}
        </p>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={`VIP for ${name || userId}`}>
        <form action={formAction} className="space-y-4">
          <fieldset>
            <legend className="label">What to do</legend>
            <div className="grid grid-cols-2 gap-2">
              {(['activate', 'deactivate'] as const).map((a) => (
                <label
                  key={a}
                  className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold ring-1 ${
                    a === 'deactivate' && !isVip
                      ? 'cursor-not-allowed text-gray-400 ring-gray-200'
                      : action === a
                        ? 'cursor-pointer bg-brand-50 text-brand-800 ring-brand-500'
                        : 'cursor-pointer text-gray-700 ring-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="action"
                    value={a}
                    checked={action === a}
                    onChange={() => setAction(a)}
                    disabled={a === 'deactivate' && !isVip}
                    className="sr-only"
                  />
                  {a === 'activate' ? (isVip ? 'Add days' : 'Turn on') : 'End now'}
                </label>
              ))}
            </div>
          </fieldset>

          {action === 'activate' && (
            <div>
              <label htmlFor="vip-days" className="label">
                Days
              </label>
              <input
                id="vip-days"
                name="days"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                defaultValue={state.error ? state.fields?.days : undefined}
                className="input w-32 tabular-nums"
                placeholder="e.g. 30"
              />
              <p className="mt-1 text-xs text-gray-500">
                Empty: the VIP days from Prices &amp; settings. {isVip ? 'Added on top of the current end date.' : 'Starts now.'}
              </p>
            </div>
          )}
          {action === 'deactivate' && <p className="text-sm text-gray-600">VIP ends now and shows as expired. Nothing is refunded.</p>}

          <div>
            <label htmlFor="vip-reason" className="label">
              Reason
            </label>
            <textarea
              id="vip-reason"
              name="reason"
              rows={2}
              required
              minLength={3}
              maxLength={500}
              defaultValue={state.error ? state.fields?.reason : undefined}
              className="input"
              placeholder={action === 'activate' ? 'e.g. Paid but VIP did not start (order ord_15)' : 'e.g. Refund given instead'}
            />
            <p className="mt-1 text-xs text-gray-500">Saved in the audit log with your name. The user gets a notification.</p>
          </div>

          {state.error && <FormError>{state.error}</FormError>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <SubmitButton className={action === 'activate' ? 'btn btn-primary' : 'btn btn-danger'} pendingText="Saving…">
              {action === 'activate' ? (isVip ? 'Add days' : 'Turn VIP on') : 'End VIP'}
            </SubmitButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
