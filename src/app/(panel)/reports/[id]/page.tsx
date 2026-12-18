import type { Metadata } from 'next';
import Link from 'next/link';
import { Mic } from 'lucide-react';
import { get, getMe } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtDateTime, fmtDuration, fmtNumber, fmtPhone, param, relativeTime, titleCase } from '@/lib/format';
import type { AdminUser, CallSummary, ReportView, RoomSummary } from '@/lib/types';
import { Avatar, Badge, Card, Details, Notice, PageHeader, ReportBadge, UserStatusBadge } from '@/components/ui';
import { Forbidden } from '@/components/Forbidden';
import { WHERE } from '../labels';
import { ReviewActions } from './ReviewActions';

export const metadata: Metadata = { title: 'Report' };

const DONE: Record<string, string> = {
  dismissed: 'Closed. Nothing was done to the account.',
  warned: 'Warning sent. They see it in the app.',
  suspended: 'Closed and the account is suspended.',
  blocked: 'Closed and the account is blocked.',
};

const CONTEXT_TITLE: Record<ReportView['context']['type'], string> = {
  chat: 'The chat',
  call: 'The call',
  room: 'The voice room',
  settings: 'Where it came from',
};

const OUTCOME_TEXT: Record<string, string> = {
  dismissed: 'Dismissed, no action',
  warned: 'Warned',
  suspended: 'Account suspended',
  blocked: 'Account blocked',
};

export default async function ReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const me = await getMe();
  if (!can(me, 'reports.view')) return <Forbidden what="reports" />;
  const { id } = await params;
  const sp = await searchParams;
  const done = DONE[param(sp, 'done')];
  const also = Number(param(sp, 'also')) || 0;
  const v = await get<ReportView>(`/reports/${encodeURIComponent(id)}`);
  const { report: r, reporter, subject, subjectStats, context } = v;
  const canReview = can(me, 'reports.review') && r.status === 'open';

  return (
    <>
      <PageHeader
        back={{ href: '/reports', label: 'Reports' }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {r.reason}
            <ReportBadge status={r.status} outcome={r.outcome} />
          </span>
        }
        subtitle={
          <>
            {r.id} · {WHERE[r.contextType].toLowerCase()} · reported {fmtDateTime(r.createdAt)}
            {r.status === 'open' && ` (${relativeTime(r.createdAt)})`}
          </>
        }
        actions={
          canReview ? (
            <ReviewActions
              reportId={r.id}
              subjectName={subject ? subject.displayName || subject.id : null}
              subjectStatus={subject?.status ?? null}
              otherOpen={Math.max(0, (subjectStats?.reportsOpen ?? 1) - 1)}
            />
          ) : undefined
        }
      />

      {done && (
        <div className="mb-5">
          <Notice tone="success">
            {done}
            {also > 0 && ` Their ${also} other open ${also === 1 ? 'report was' : 'reports were'} closed too.`}
          </Notice>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="min-w-0 space-y-5 lg:col-span-2">
          <Card title="What the reporter said">
            <p className="text-[15px] text-gray-900">{r.details ? `“${r.details}”` : <span className="text-gray-500">No details written. Reason only: {r.reason}.</span>}</p>
            <p className="mt-2 text-xs text-gray-500">
              {r.targetType === 'app' ? (
                'A problem with the app, sent from Settings. There is no person to act on: reply to the user outside the app if needed, then close it.'
              ) : (
                <>
                  Reported {r.targetType === 'user' ? 'the person' : `the ${r.targetType}`} <span className="font-mono">{r.targetId}</span>
                </>
              )}
            </p>
          </Card>

          <Card title={CONTEXT_TITLE[context.type]} bodyClassName={context.messages?.length ? '' : 'p-5'}>
            <Evidence v={v} />
          </Card>

          {r.status === 'closed' && (
            <Card title="Decision">
              <Details
                items={[
                  ['Result', OUTCOME_TEXT[r.outcome ?? ''] ?? '—'],
                  ['Note (admins only)', r.adminNote || '—'],
                  ['By', r.reviewedBy?.name ?? '—'],
                  ['When', fmtDateTime(r.reviewedAt)],
                ]}
              />
            </Card>
          )}

          {r.targetType !== 'app' && (
            <Card title="Other reports about this person" bodyClassName="">
            {v.otherReports.length === 0 ? (
              <p className="px-6 py-5 text-sm text-gray-500">{subject ? 'None. This is the first report about them.' : 'Not known.'}</p>
            ) : (
              <div className="relative overflow-x-auto">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Reported</th>
                      <th>Reason</th>
                      <th>From</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {v.otherReports.map((o) => (
                      <tr key={o.id} className="row-link">
                        <td>
                          <Link href={`/reports/${o.id}`} className="font-medium text-gray-900">
                            {fmtDateTime(o.createdAt)}
                            <span className="block text-xs font-normal text-gray-500">{o.id}</span>
                          </Link>
                        </td>
                        <td>{o.reason}</td>
                        <td className="text-gray-700">{o.reporter.displayName || o.reporter.id}</td>
                        <td>
                          <ReportBadge status={o.status} outcome={o.outcome} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            </Card>
          )}
        </div>

        <div className="space-y-5">
          <Card title={r.targetType === 'app' ? 'About' : 'Reported person'}>
            {r.targetType === 'app' ? (
              <p className="text-sm text-gray-500">The app itself, not a person.</p>
            ) : subject ? (
              <>
                <Person u={subject} />
                <div className="mt-4">
                  <Details
                    items={[
                      ['Phone', <span key="p" className="tabular-nums">{fmtPhone(subject)}</span>],
                      ['Account', <UserStatusBadge key="s" status={subject.status} />],
                      ['Reports about them', subjectStats ? `${fmtNumber(subjectStats.reportsTotal)} (${fmtNumber(subjectStats.reportsOpen)} open)` : '—'],
                      ...(subject.hostVerification === 'approved' ? ([['Host', 'Yes']] as [string, string][]) : []),
                    ]}
                  />
                </div>
                {v.lastStatusChange && (
                  <p className="mt-3 text-xs text-gray-500">
                    Last status change: {v.lastStatusChange.status} by {v.lastStatusChange.admin?.name ?? 'the server'} on {fmtDateTime(v.lastStatusChange.at)}
                    {v.lastStatusChange.reason && <> (“{v.lastStatusChange.reason}”)</>}
                  </p>
                )}
                {subjectStats && subjectStats.reportsTotal > 1 && (
                  <Link href={`/reports?status=all&subject=${subject.id}`} className="mt-3 inline-block text-sm font-medium text-brand-700 hover:underline">
                    All reports about them
                  </Link>
                )}
              </>
            ) : (
              <p className="text-sm text-gray-500">Could not work out who this report is about.</p>
            )}
          </Card>

          <Card title="Reported by">
            <Person u={reporter} />
            <p className="mt-3 text-xs text-gray-500">The reported person is never told who reported them.</p>
          </Card>
        </div>
      </div>
    </>
  );
}

function Person({ u }: { u: AdminUser }) {
  return (
    <Link href={`/users/${u.id}`} className="flex items-center gap-3 rounded-xl hover:bg-gray-50">
      <Avatar name={u.displayName || '?'} url={u.avatarUrl} size={44} />
      <span className="min-w-0">
        <span className="block truncate font-semibold text-gray-900">{u.displayName || <em className="text-gray-400">No name</em>}</span>
        <span className="block text-xs text-gray-500">{u.id}</span>
      </span>
    </Link>
  );
}

function Evidence({ v }: { v: ReportView }) {
  const c = v.context;
  if (c.note) return <p className="text-sm text-gray-600">{c.note}</p>;
  if (c.messages) {
    if (c.messages.length === 0) return <p className="text-sm text-gray-500">No messages in this chat before the report.</p>;
    const reporterId = v.reporter.id;
    const names: Record<string, string> = { [reporterId]: v.reporter.displayName || reporterId };
    if (v.subject) names[v.subject.id] = v.subject.displayName || v.subject.id;
    return (
      <div>
        <p className="border-b border-gray-100 px-5 py-2.5 text-xs text-gray-500 sm:px-6">
          {c.hasOlder ? 'The last 50 messages' : 'All messages'} before the report, oldest first. Opening this page is written to the audit log.
        </p>
        <ol className="max-h-[32rem] space-y-2.5 overflow-y-auto px-4 py-4 sm:px-6">
          {c.messages.map((m) => {
            const mine = m.senderId === reporterId;
            return (
              <li key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${mine ? 'bg-gray-100 text-gray-900' : 'bg-red-50 text-gray-900 ring-1 ring-red-600/15 ring-inset'}`}>
                  <span className="block text-[11px] font-semibold text-gray-500">
                    {names[m.senderId] ?? m.senderId} {mine ? '(reporter)' : ''}
                  </span>
                  {m.type === 'text' ? (
                    <span className="whitespace-pre-wrap break-words">{m.text}</span>
                  ) : (
                    <span className="mt-1 flex items-center gap-2">
                      <Mic className="size-4 text-gray-500" aria-hidden />
                      {m.voiceUrl ? <audio controls preload="none" src={m.voiceUrl} className="h-8 max-w-56" /> : 'Voice note'}
                      {m.durationSeconds !== null && <span className="text-xs text-gray-500">{fmtDuration(m.durationSeconds)}</span>}
                    </span>
                  )}
                  <span className="mt-0.5 block text-[11px] text-gray-400">{fmtDateTime(m.createdAt)}</span>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }
  if (c.call) return <CallFacts call={c.call} />;
  if (c.room) return <RoomFacts room={c.room} />;
  return <p className="text-sm text-gray-500">Nothing to show.</p>;
}

function CallFacts({ call }: { call: CallSummary }) {
  return (
    <Details
      items={[
        ['Call', <span key="c" className="font-mono text-xs">{call.id}</span>],
        ['Caller', <Link key="a" href={`/users/${call.caller.id}`} className="text-brand-700 hover:underline">{call.caller.displayName || call.caller.id}</Link>],
        ['Host', <Link key="b" href={`/users/${call.callee.id}`} className="text-brand-700 hover:underline">{call.callee.displayName || call.callee.id}</Link>],
        ['Type', `${titleCase(call.type)}${call.source === 'match' ? ' (random match)' : ''}`],
        ['Result', <Badge key="r" tone={call.endReason === 'admin' ? 'critical' : 'neutral'}>{titleCase(call.status)}{call.endReason && call.endReason !== call.status ? ` (${titleCase(call.endReason)})` : ''}</Badge>],
        ['Talked for', fmtDuration(call.durationSeconds)],
        ['Coins charged', fmtNumber(call.coinsCharged)],
        ['Started', fmtDateTime(call.startedAt ?? call.createdAt)],
      ]}
    />
  );
}

function RoomFacts({ room }: { room: RoomSummary }) {
  return (
    <Details
      items={[
        ['Room', `${room.name} (${room.id})`],
        ['Host', <Link key="h" href={`/users/${room.host.id}`} className="text-brand-700 hover:underline">{room.host.displayName || room.host.id}</Link>],
        ['Status', room.status === 'live' ? <Badge key="s" tone="info">Live now · {fmtNumber(room.listenerCount)} listening</Badge> : 'Ended'],
        ['Started', fmtDateTime(room.createdAt)],
        ['Ran for', fmtDuration(room.durationSeconds)],
      ]}
    />
  );
}
