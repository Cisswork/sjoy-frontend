'use client';

import { useActionState, useEffect, useState } from 'react';
import { Modal, SubmitButton } from '@/components/forms';
import type { ActionState, SettableStatus, UserStatus } from '@/lib/types';
import { changeUserStatus } from '../actions';

const ACTIONS: Record<SettableStatus, { label: string; button: string; className: string; explain: string }> = {
  active: {
    label: 'Reactivate',
    button: 'Reactivate account',
    className: 'btn btn-good',
    explain: 'The user can use the app again. A host has to go online again themselves.',
  },
  suspended: {
    label: 'Suspend',
    button: 'Suspend account',
    className: 'btn btn-secondary',
    explain:
      'Ends their calls, room and match search now, takes a host offline and logs the app out of everything except their account screen. You can reactivate later.',
  },
  blocked: {
    label: 'Block',
    button: 'Block account',
    className: 'btn btn-danger',
    explain: 'Same as suspend, for serious abuse. Use when the account should not come back.',
  },
};

export function StatusForm({ userId, current, name }: { userId: string; current: UserStatus; name: string }) {
  const [target, setTarget] = useState<SettableStatus | null>(null);
  const [state, action] = useActionState<ActionState, FormData>(changeUserStatus.bind(null, userId), {});

  // Close the dialog once the change went through.
  useEffect(() => {
    if (state.ok) setTarget(null);
  }, [state]);

  const options = (Object.keys(ACTIONS) as SettableStatus[]).filter((s) => s !== current);
  const a = target ? ACTIONS[target] : null;

  return (
    <div>
      {state.ok && !target && <p className="mb-3 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800 ring-1 ring-green-600/20 ring-inset" role="status">{state.ok}</p>}
      <div className="flex flex-wrap gap-2">
        {options.map((s) => (
          <button key={s} type="button" className={ACTIONS[s].className} onClick={() => setTarget(s)}>
            {ACTIONS[s].label}
          </button>
        ))}
      </div>

      <Modal open={!!target} onClose={() => setTarget(null)} title={a ? `${a.label} ${name || userId}?` : ''}>
        {a && target && (
          <form action={action} className="space-y-4">
            <input type="hidden" name="status" value={target} />
            <p className="text-sm text-gray-600">{a.explain}</p>
            <div>
              <label htmlFor="reason" className="label">
                Reason {target === 'active' ? '(optional)' : ''}
              </label>
              <textarea
                id="reason"
                name="reason"
                rows={3}
                maxLength={500}
                minLength={target === 'active' ? undefined : 3}
                required={target !== 'active'}
                className="input"
                defaultValue={state.error ? state.fields?.reason : undefined}
                placeholder={target === 'active' ? 'e.g. Appeal accepted' : 'e.g. Abusive messages to hosts'}
              />
              <p className="mt-1 text-xs text-gray-500">Saved in the audit log with your name.</p>
            </div>
            {state.error && (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-600/20 ring-inset">
                {state.error}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button type="button" className="btn btn-secondary" onClick={() => setTarget(null)}>
                Cancel
              </button>
              <SubmitButton className={a.className} pendingText="Saving…">
                {a.button}
              </SubmitButton>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
