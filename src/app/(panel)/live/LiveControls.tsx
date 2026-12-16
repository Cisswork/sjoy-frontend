'use client';

import { useActionState, useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Coins, PhoneOff, RefreshCw } from 'lucide-react';
import { FormError, Modal, SubmitButton } from '@/components/forms';
import type { ActionState } from '@/lib/types';
import { endLive, setRoomEntry } from './actions';
import { fmtNumber } from '@/lib/format';

const EVERY_SECONDS = 15;
const time = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', second: '2-digit' });

// Reloads the figures every 15 seconds while the tab is visible and no dialog is open.
export function AutoRefresh({ at }: { at: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const t = setInterval(() => {
      const hidden = document.visibilityState !== 'visible';
      const dialogOpen = !!document.querySelector('dialog[open]');
      setPaused(hidden || dialogOpen);
      if (!hidden && !dialogOpen) startTransition(() => router.refresh());
    }, EVERY_SECONDS * 1000);
    return () => clearInterval(t);
  }, [router]);
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-gray-500" aria-live="polite">
        Updated {time.format(new Date(at))}
        {paused ? ' · paused' : ` · every ${EVERY_SECONDS}s`}
      </span>
      <button type="button" className="btn btn-secondary" onClick={() => startTransition(() => router.refresh())} disabled={pending}>
        <RefreshCw className={`size-4 ${pending ? 'animate-spin' : ''}`} aria-hidden />
        Refresh
      </button>
    </div>
  );
}

const QUICK: Record<'call' | 'room', string[]> = {
  call: ['Abuse reported during the call', 'Stuck call, user asked support for help', 'Breaking the rules on video'],
  room: ['Breaking the room rules', 'Abusive talk in the room', 'Stuck room, host asked support for help'],
};

export function EndButton({ kind, id, what }: { kind: 'call' | 'room'; id: string; what: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [state, action] = useActionState<ActionState, FormData>(endLive.bind(null, kind, id), {});
  return (
    <>
      <button type="button" className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-50" onClick={() => setOpen(true)}>
        <PhoneOff className="size-3.5" aria-hidden />
        End<span className="sr-only"> {what}</span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={kind === 'call' ? 'End this call?' : 'End this room?'}>
        <form action={action} className="space-y-4">
          <p className="text-sm text-gray-600">
            <span className="font-semibold text-gray-900">{what}</span>
            {kind === 'call'
              ? ' ends now for both people. Minutes already charged stay charged.'
              : ' closes now for the host and every listener. Entry fees are not refunded.'}
          </p>
          <div>
            <label htmlFor={`end-${id}`} className="label">
              Reason (admins only)
            </label>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {QUICK[kind].map((q) => (
                <button key={q} type="button" onClick={() => setReason(q)} className="rounded-md bg-gray-100 px-2 py-1 text-xs text-gray-700 hover:bg-gray-200">
                  {q}
                </button>
              ))}
            </div>
            <input
              id={`end-${id}`}
              name="reason"
              required
              minLength={3}
              maxLength={300}
              value={reason || (state.error ? (state.fields?.reason ?? '') : '')}
              onChange={(e) => setReason(e.target.value)}
              className="input"
            />
          </div>
          {state.error && <FormError>{state.error}</FormError>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <SubmitButton className="btn btn-danger" pendingText="Ending…">
              {kind === 'call' ? 'End call' : 'End room'}
            </SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}

// Free <-> paid for one live room. fee is the standard entry fee (null: not set yet).
export function EntryButton({ id, what, isPaid, fee }: { id: string; what: string; isPaid: boolean; fee: number | null }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState<ActionState, FormData>(setRoomEntry.bind(null, id, !isPaid), {});
  const noFee = !isPaid && !(typeof fee === 'number' && fee > 0);
  return (
    <>
      <button
        type="button"
        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50"
        onClick={() => setOpen(true)}
      >
        <Coins className="size-3.5" aria-hidden />
        {isPaid ? 'Make free' : 'Make paid'}
        <span className="sr-only"> {what}</span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={isPaid ? 'Make this room free?' : 'Make this room paid?'}>
        <form action={action} className="space-y-4">
          <p className="text-sm text-gray-600">
            <span className="font-semibold text-gray-900">{what}</span>
            {isPaid
              ? ' becomes free to join. Nobody is refunded.'
              : noFee
                ? ' cannot be made paid yet: set the room entry fee under Prices & settings first.'
                : ` will charge ${fmtNumber(fee!)} coins to each new listener. People inside now are not charged.`}
          </p>
          {state.error && <FormError>{state.error}</FormError>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              {noFee ? 'Close' : 'Cancel'}
            </button>
            {!noFee && <SubmitButton pendingText="Saving…">{isPaid ? 'Make free' : 'Make paid'}</SubmitButton>}
          </div>
        </form>
      </Modal>
    </>
  );
}
