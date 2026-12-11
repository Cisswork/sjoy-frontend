'use client';

import { useActionState, useState } from 'react';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { SubmitButton } from '@/components/forms';
import { login } from './actions';

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useActionState(login, {});
  const [show, setShow] = useState(false);
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="email" className="label">
          Email
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-gray-400" aria-hidden />
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="you@example.com"
            required
            autoFocus
            className="input py-3 pl-10"
            defaultValue={state.fields?.email}
            key={state.fields?.email}
          />
        </div>
      </div>
      <div>
        <label htmlFor="password" className="label">
          Password
        </label>
        <div className="relative">
          <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-gray-400" aria-hidden />
          <input
            id="password"
            name="password"
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            required
            className="input py-3 pr-11 pl-10"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? 'Hide password' : 'Show password'}
            aria-pressed={show}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
          >
            {show ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
          </button>
        </div>
      </div>
      {state.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-600/20 ring-inset">
          {state.error}
        </p>
      )}
      <SubmitButton className="btn btn-gradient w-full py-3 text-[15px]" pendingText="Logging in…">
        Log in
      </SubmitButton>
    </form>
  );
}
