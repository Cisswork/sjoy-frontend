import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { get, getMe } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtDateTime, fmtNumber, fmtPhone, param } from '@/lib/format';
import type { BroadcastView } from '@/lib/types';
import { Avatar, Badge, Card, Notice, PageHeader, UserStatusBadge } from '@/components/ui';
import { Forbidden } from '@/components/Forbidden';
import { AUDIENCES, BROADCAST_ID, audienceText } from '../labels';
import { BroadcastBadge } from '../BroadcastBadge';
import { RefreshWhileSending } from './RefreshWhileSending';

export const metadata: Metadata = { title: 'Notification' };

export default async function NotificationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const me = await getMe();
  if (!can(me, 'notifications.send')) return <Forbidden what="notifications" />;
  const { id } = await params;
  if (!BROADCAST_ID.test(id)) notFound();
  const sp = await searchParams;
  const { notification: n, users } = await get<BroadcastView>(`/notifications/${id}`);
  const sending = n.status === 'sending';
  const plural = (k: number, one: string, many: string) => `${fmtNumber(k)} ${k === 1 ? one : many}`;
  const pct = n.recipients ? Math.round((n.done / n.recipients) * 100) : 100;

  const delivery: [string, number, string][] = [
    ['Got a push', n.push.sent, 'At least one of their phones got it.'],
    ['Notifications off', n.push.off, 'They turned notifications off in the app.'],
    ['No phone registered', n.push.noPhone, 'Not logged in on a phone, or the app has not saved its push token yet.'],
    ['Push failed', n.push.failed, 'Firebase refused their phone, or push is not set up on the server.'],
  ];

  return (
    <>
      {sending && <RefreshWhileSending />}
      <PageHeader
        back={{ href: '/notifications', label: 'Notifications' }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {n.title}
            <BroadcastBadge n={n} />
          </span>
        }
        subtitle={
          <>
            {n.id} · sent by {n.admin?.name ?? 'an admin'} · {fmtDateTime(n.createdAt)}
          </>
        }
        actions={
          <Link href="/notifications/new" className="btn btn-secondary">
            New notification
          </Link>
        }
      />

      {param(sp, 'sent') === '1' && (
        <div className="mb-5">
          {sending ? (
            <Notice>
              Sending to {plural(n.recipients, 'account', 'accounts')} in the background. This page updates by itself; you can leave it.
            </Notice>
          ) : (
            <Notice tone="success">
              Sent to {n.audience === 'chosen' ? plural(n.recipients, 'person', 'people') : plural(n.recipients, 'account', 'accounts')}.
            </Notice>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="min-w-0 space-y-5 lg:col-span-2">
          <Card title="Message">
            <p className="text-[15px] font-semibold break-words text-gray-900">{n.title}</p>
            <p className="mt-2 text-sm break-words whitespace-pre-line text-gray-700">{n.message}</p>
          </Card>

          {n.audience === 'chosen' && (
            <Card title={`Chosen people (${users.length})`} bodyClassName="">
              <ul className="divide-y divide-gray-100">
                {users.map((u) => (
                  <li key={u.id} className="flex items-center gap-3 px-5 py-3 sm:px-6">
                    <Avatar name={u.displayName || '?'} url={u.avatarUrl} size={32} />
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <Link href={`/users/${u.id}`} className="truncate text-sm font-medium text-gray-900 hover:text-brand-700 hover:underline">
                          {u.displayName || u.id}
                        </Link>
                        {u.hostVerification === 'approved' && <Badge tone="good">Host</Badge>}
                        {u.status !== 'active' && <UserStatusBadge status={u.status} />}
                      </span>
                      <span className="block text-xs text-gray-500">
                        {fmtPhone(u)} · <span className="font-mono">{u.id}</span>
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <Card title="Delivery">
          <dl className="space-y-4 text-sm">
            <div>
              <dt className="text-gray-500">Sent to</dt>
              <dd className="mt-0.5 text-gray-900">{n.audience === 'chosen' ? audienceText(n) : `${AUDIENCES[n.audience]}: ${plural(n.recipients, 'account', 'accounts')}`}</dd>
            </div>
            <div>
              <dt className="text-gray-500">In their notification list</dt>
              <dd className="mt-0.5 text-gray-900 tabular-nums">
                {fmtNumber(n.done)} of {fmtNumber(n.recipients)}
                {sending && (
                  <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-gray-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Sent so far">
                    <span className="block h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
                  </span>
                )}
              </dd>
            </div>
            {delivery.map(([label, value, help]) => (
              <div key={label}>
                <dt className="text-gray-500">{label}</dt>
                <dd className="mt-0.5 text-gray-900 tabular-nums">{fmtNumber(value)}</dd>
                <dd className="text-xs text-gray-500">{help}</dd>
              </div>
            ))}
            <div>
              <dt className="text-gray-500">Finished</dt>
              <dd className="mt-0.5 text-gray-900">{sending ? 'Still sending…' : fmtDateTime(n.finishedAt)}</dd>
            </div>
          </dl>
          <p className="mt-4 border-t border-gray-100 pt-3 text-xs text-gray-500">Push numbers count people, not phones. Everyone it was sent to has it in their list, whatever happened to the push.</p>
        </Card>
      </div>
    </>
  );
}
