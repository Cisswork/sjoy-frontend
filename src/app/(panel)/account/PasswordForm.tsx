'use client';

import { useActionState, useEffect, useRef } from 'react';
import { SubmitButton } from '@/components/forms';
import type { ActionState } from '@/lib/types';
import { changePassword } from './actions';

export function PasswordForm() {
  const [state, action] = useActionState<ActionState, FormData>(changePassword, {});
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) form.current?.reset();
  }, [state]);

  return (
    <form ref={form} action={action} className="max-w-sm space-y-4">
      <div>
        <label htmlFor="currentPassword" className="label">
          Current password
        </label>
        <input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required className="input" />
      </div>
      <div>
        <label htmlFor="newPassword" className="label">
          New password
        </label>
        <input id="newPassword" name="newPassword" type="password" autoComplete="new-password" required minLength={10} maxLength={128} className="input" />
        <p className="mt-1 text-xs text-gray-500">At least 10 characters. A few random words work well.</p>
      </div>
      <div>
        <label htmlFor="confirmPassword" className="label">
          New password again
        </label>
        <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required minLength={10} maxLength={128} className="input" />
      </div>
      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-600/20 ring-inset">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800 ring-1 ring-green-600/20 ring-inset">
          {state.ok}
        </p>
      )}
      <SubmitButton pendingText="Saving…">Change password</SubmitButton>
    </form>
  );
}
