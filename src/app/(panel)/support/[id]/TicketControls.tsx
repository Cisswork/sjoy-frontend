'use client';

import { useActionState, useEffect, useId, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, RefreshCw, RotateCcw, Send } from 'lucide-react';
import { FormError, FormSuccess, FormWarning, SubmitButton } from '@/components/forms';
import type { ActionState } from '@/lib/types';
import { replyTicket, setTicketStatus } from '../actions';

const EVERY_SECONDS = 15;

// Reloads the thread every 15 seconds while the tab is visible, so new user messages show up.
// What the admin is typing stays: a refresh keeps the reply box as it is.
export function AutoRefresh() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') startTransition(() => router.refresh());
    }, EVERY_SECONDS * 1000);
    return () => clearInterval(t);
  }, [router]);
  return (
    <button type="button" className="btn btn-secondary" onClick={() => startTransition(() => router.refresh())} disabled={pending}>
      <RefreshCw className={`size-4 ${pending ? 'animate-spin' : ''}`} aria-hidden />
      Refresh
    </button>
  );
}

export function StatusButton({ ticketId, status }: { ticketId: string; status: 'open' | 'closed' }) {
  const next = status === 'open' ? 'closed' : 'open';
  const [state, action] = useActionState<ActionState>(setTicketStatus.bind(null, ticketId, next), {});
  return (
    <form action={action} className="flex flex-col items-end gap-2">
      <SubmitButton className="btn btn-secondary" pendingText={next === 'closed' ? 'Closing…' : 'Reopening…'}>
        {next === 'closed' ? <CheckCircle2 className="size-4" aria-hidden /> : <RotateCcw className="size-4" aria-hidden />}
        {next === 'closed' ? 'Close ticket' : 'Reopen ticket'}
      </SubmitButton>
      {state.error && <FormError>{state.error}</FormError>}
    </form>
  );
}

export function ReplyForm({ ticketId, closed }: { ticketId: string; closed: boolean }) {
  const uid = useId();
  const [state, action] = useActionState<ActionState, FormData>(replyTicket.bind(null, ticketId), {});
  const [text, setText] = useState('');
  const [shownOk, setShownOk] = useState<ActionState | null>(null);
  // A sent reply empties the box (once per answer from the server).
  if (state.ok && shownOk !== state) {
    setShownOk(state);
    setText('');
  }
  return (
    <form action={action} className="space-y-3 border-t border-gray-100 p-4 sm:px-6">
      <label htmlFor={`${uid}-text`} className="label">
        Reply as SJoy Support
      </label>
      <textarea
        id={`${uid}-text`}
        name="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && text.trim()) e.currentTarget.form?.requestSubmit();
        }}
        rows={4}
        maxLength={2000}
        placeholder="Write your reply…"
        className="input"
      />
      {state.error && <FormError>{state.error}</FormError>}
      {state.ok && !text && !state.warning && <FormSuccess>{state.ok}</FormSuccess>}
      {state.warning && !text && <FormWarning>{state.warning}</FormWarning>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-gray-500">
          The user sees &ldquo;SJoy Support&rdquo;, not your name. They get a push.{closed && ' Replying opens the ticket again.'} Ctrl+Enter sends.
        </p>
        <SubmitButton pendingText="Sending…" disabled={!text.trim()}>
          <Send className="size-4" aria-hidden />
          Send reply
        </SubmitButton>
      </div>
    </form>
  );
}
