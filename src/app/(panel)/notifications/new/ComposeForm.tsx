'use client';

import Image from 'next/image';
import { useActionState, useEffect, useId, useState } from 'react';
import { Loader2, Plus, Search, Send, X } from 'lucide-react';
import mark from '@/assets/sjoy-mark.png';
import { FormError, SubmitButton } from '@/components/forms';
import { Avatar, Badge, Notice, UserStatusBadge } from '@/components/ui';
import { fmtNumber } from '@/lib/format';
import type { ActionState, AudienceCounts, BroadcastAudience } from '@/lib/types';
import { searchPeople, sendNotification } from '../actions';
import { AUDIENCES, MAX_CHOSEN, MESSAGE_MAX, TITLE_MAX, type Person } from '../labels';

const ORDER: BroadcastAudience[] = ['chosen', 'hosts', 'users', 'everyone'];

export function ComposeForm({ counts, initial }: { counts: AudienceCounts; initial: Person[] }) {
  const uid = useId();
  const [state, action] = useActionState<ActionState, FormData>(sendNotification, {});
  const [audience, setAudience] = useState<BroadcastAudience>('chosen');
  const [people, setPeople] = useState<Person[]>(initial);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [confirm, setConfirm] = useState(false);

  const group = audience !== 'chosen';
  const groupSize = group ? counts[audience] : 0;
  const ready = !!title.trim() && !!message.trim() && (group ? confirm && groupSize > 0 : people.length > 0);
  const hint: Record<BroadcastAudience, string> = {
    chosen: people.length ? `${people.length} chosen` : 'Pick users or hosts',
    hosts: `${fmtNumber(counts.hosts)} approved ${counts.hosts === 1 ? 'host' : 'hosts'}`,
    users: `${fmtNumber(counts.users)} ${counts.users === 1 ? 'account' : 'accounts'} that are not hosts`,
    everyone: `${fmtNumber(counts.everyone)} ${counts.everyone === 1 ? 'account' : 'accounts'}`,
  };

  return (
    <form action={action} className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <div className="min-w-0 space-y-5 lg:col-span-2">
        <section className="card">
          <fieldset className="p-5 sm:p-6">
            <legend className="sr-only">Send to</legend>
            <h2 className="mb-3 text-[15px] font-semibold text-gray-900" aria-hidden>
              Send to
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {ORDER.map((a) => (
                <label
                  key={a}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl px-4 py-3 ring-1 ring-inset transition-colors ${
                    audience === a ? 'bg-brand-50 ring-brand-500' : 'ring-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="audience"
                    value={a}
                    checked={audience === a}
                    onChange={() => {
                      setAudience(a);
                      setConfirm(false);
                    }}
                    className="mt-1 accent-brand-600"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-gray-900">{AUDIENCES[a]}</span>
                    <span className="block text-xs text-gray-500">{hint[a]}</span>
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-3 text-xs text-gray-500">
              Groups are active accounts only: suspended, blocked and deleted accounts are left out. You can choose a suspended or blocked account by hand.
            </p>
          </fieldset>

          {audience === 'chosen' && (
            <PeoplePicker
              people={people}
              onAdd={(p) => setPeople((list) => (list.some((x) => x.id === p.id) || list.length >= MAX_CHOSEN ? list : [...list, p]))}
              onRemove={(id) => setPeople((list) => list.filter((x) => x.id !== id))}
            />
          )}
        </section>

        <section className="card space-y-4 p-5 sm:p-6">
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor={`${uid}-title`} className="label">
                Subject
              </label>
              <span className="text-xs text-gray-500 tabular-nums">
                {title.length}/{TITLE_MAX}
              </span>
            </div>
            <input
              id={`${uid}-title`}
              name="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={TITLE_MAX}
              placeholder="New gifts are here"
              className="input"
              autoComplete="off"
            />
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor={`${uid}-message`} className="label">
                Message
              </label>
              <span className="text-xs text-gray-500 tabular-nums">
                {message.length}/{MESSAGE_MAX}
              </span>
            </div>
            <textarea
              id={`${uid}-message`}
              name="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={MESSAGE_MAX}
              rows={5}
              placeholder="Send the new Diwali gifts in voice rooms this week."
              className="input"
            />
          </div>

          {group && (
            <label className="flex items-start gap-2.5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-gray-800 ring-1 ring-amber-600/25 ring-inset">
              <input
                type="checkbox"
                name="confirm"
                value="yes"
                checked={confirm}
                onChange={(e) => setConfirm(e.target.checked)}
                className="mt-0.5 accent-brand-600"
              />
              <span>
                Send this to <strong>{AUDIENCES[audience].toLowerCase()}</strong>: {fmtNumber(groupSize)} {groupSize === 1 ? 'account' : 'accounts'}. It cannot be taken
                back once sent.
              </span>
            </label>
          )}

          {state.error && <FormError>{state.error}</FormError>}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-gray-500">The app shows it from SJoy, not your name.</p>
            <SubmitButton pendingText="Sending…" disabled={!ready}>
              <Send className="size-4" aria-hidden />
              {group
                ? `Send to ${fmtNumber(groupSize)} ${groupSize === 1 ? 'account' : 'accounts'}`
                : people.length
                  ? `Send to ${people.length} ${people.length === 1 ? 'person' : 'people'}`
                  : 'Send notification'}
            </SubmitButton>
          </div>
        </section>
      </div>

      <aside className="space-y-4">
        <section className="card p-5 sm:p-6">
          <h2 className="mb-3 text-[15px] font-semibold text-gray-900">Preview</h2>
          <div className="rounded-2xl bg-gray-100 p-3">
            <div className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-ink/5">
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Image src={mark} alt="" width={18} height={18} unoptimized className="rounded-[5px]" />
                <span className="font-medium text-gray-700">SJoy</span>
                <span aria-hidden>·</span>
                <span>now</span>
              </div>
              <p className="mt-2 text-sm font-semibold break-words text-gray-900">{title.trim() || 'Subject'}</p>
              <p className="mt-0.5 line-clamp-4 text-sm break-words whitespace-pre-line text-gray-600">{message.trim() || 'Your message'}</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-gray-500">
            It arrives as a push and stays in the app&rsquo;s notification list for 90 days. People who turned notifications off still find it in the list.
          </p>
        </section>
        {!counts.pushReady && (
          <Notice tone="warning">Push is not set up on this server (no Firebase key). People will see it only in the app&rsquo;s notification list.</Notice>
        )}
      </aside>
    </form>
  );
}

function PeoplePicker({ people, onAdd, onRemove }: { people: Person[]; onAdd: (p: Person) => void; onRemove: (id: string) => void }) {
  const uid = useId();
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Person[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const full = people.length >= MAX_CHOSEN;
  const text = q.trim();

  useEffect(() => {
    if (!text) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      setLoading(true);
      const r = await searchPeople(text);
      if (cancelled) return;
      setLoading(false);
      setResults(r.people);
      setError(r.error ?? '');
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [text]);

  const add = (p: Person) => {
    onAdd(p);
    setQ('');
    setResults([]);
  };

  return (
    <div className="border-t border-gray-100 p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={`${uid}-q`} className="label">
          Add users or hosts
        </label>
        <span className="text-xs text-gray-500 tabular-nums">
          {people.length}/{MAX_CHOSEN}
        </span>
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-gray-400" aria-hidden />
        <input
          id={`${uid}-q`}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            const first = results.find((r) => !people.some((p) => p.id === r.id));
            if (first && !full) add(first);
          }}
          placeholder="Name, phone or usr_ id"
          maxLength={80}
          disabled={full}
          className="input pl-9"
          autoComplete="off"
          aria-describedby={`${uid}-help`}
        />
        {loading && text && <Loader2 className="absolute top-2.5 right-3 size-4 animate-spin text-gray-400" aria-hidden />}
      </div>
      <p id={`${uid}-help`} className="mt-1.5 text-xs text-gray-500">
        {full ? `That is the most for one notification. For more, send to a group.` : 'Enter adds the first match.'}
      </p>

      {text && !loading && (error || results.length === 0) && (
        <p className="mt-2 text-sm text-gray-500" role="status">
          {error || 'Nobody found.'}
        </p>
      )}
      {text && results.length > 0 && (
        <ul className="mt-2 divide-y divide-gray-100 rounded-xl ring-1 ring-gray-200" aria-label="Search results">
          {results.map((p) => {
            const added = people.some((x) => x.id === p.id);
            return (
              <li key={p.id} className="flex items-center gap-3 px-3 py-2">
                <Avatar name={p.name || '?'} url={p.avatarUrl} size={32} />
                <PersonText p={p} />
                <button type="button" className="btn btn-secondary ml-auto px-3 py-1.5 text-xs" onClick={() => add(p)} disabled={added || full}>
                  {added ? (
                    'Added'
                  ) : (
                    <>
                      <Plus className="size-3.5" aria-hidden />
                      Add
                    </>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {people.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Chosen people">
          {people.map((p) => (
            <li key={p.id} className="flex items-center gap-2 rounded-full bg-gray-50 py-1 pr-1 pl-1 ring-1 ring-gray-200">
              <input type="hidden" name="userIds" value={p.id} />
              <Avatar name={p.name || '?'} url={p.avatarUrl} size={24} />
              <span className="max-w-48 truncate text-sm text-gray-800">{p.name || p.id}</span>
              {p.isHost && <Badge tone="good">Host</Badge>}
              <button
                type="button"
                onClick={() => onRemove(p.id)}
                className="inline-flex size-6 items-center justify-center rounded-full text-gray-500 hover:bg-gray-200 hover:text-gray-800"
                aria-label={`Remove ${p.name || p.id}`}
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function PersonText({ p }: { p: Person }) {
  return (
    <span className="min-w-0">
      <span className="flex flex-wrap items-center gap-1.5">
        <span className="truncate text-sm font-medium text-gray-900">{p.name || <em className="text-gray-400">No name yet</em>}</span>
        {p.isHost && <Badge tone="good">Host</Badge>}
        {p.status !== 'active' && <UserStatusBadge status={p.status} />}
      </span>
      <span className="block text-xs text-gray-500">
        {p.phone} · <span className="font-mono">{p.id}</span>
      </span>
    </span>
  );
}
