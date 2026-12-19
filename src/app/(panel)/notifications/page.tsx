import type { Metadata } from 'next';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { get, getMe } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtDateTime, fmtNumber, param } from '@/lib/format';
import type { Broadcast, Page } from '@/lib/types';
import { Card, EmptyState, PageHeader, Pagination } from '@/components/ui';
import { Forbidden } from '@/components/Forbidden';
import { audienceText } from './labels';
import { BroadcastBadge } from './BroadcastBadge';

export const metadata: Metadata = { title: 'Notifications' };

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await getMe();
  if (!can(me, 'notifications.send')) return <Forbidden what="notifications" />;
  const sp = await searchParams;
  const data = await get<Page<Broadcast>>('/notifications', { page: param(sp, 'page'), limit: 25 });

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle="Messages the team sent to users and hosts. They arrive as a push and stay in the app's notification list."
        actions={
          <Link href="/notifications/new" className="btn btn-primary">
            <Plus className="size-4" aria-hidden />
            New notification
          </Link>
        }
      />

      <Card bodyClassName="">
        {data.items.length === 0 ? (
          <EmptyState title="No notifications sent yet" hint="Send one to chosen users and hosts, or to everyone, with New notification." />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Notification</th>
                  <th>Sent to</th>
                  <th>Got a push</th>
                  <th>Sent by</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((n) => (
                  <tr key={n.id} className="row-link">
                    <td className="max-w-96">
                      <Link href={`/notifications/${n.id}`} className="block min-w-0">
                        <span className="block truncate font-medium text-gray-900">{n.title}</span>
                        <span className="mt-0.5 block truncate text-xs text-gray-500">{n.message}</span>
                      </Link>
                    </td>
                    <td className="whitespace-nowrap text-gray-700">{audienceText(n)}</td>
                    <td className="whitespace-nowrap text-gray-700 tabular-nums">
                      {fmtNumber(n.push.sent)} of {fmtNumber(n.recipients)}
                    </td>
                    <td className="whitespace-nowrap text-gray-600">
                      {n.admin?.name ?? '—'}
                      <span className="block text-xs text-gray-500">{fmtDateTime(n.createdAt)}</span>
                    </td>
                    <td>
                      <BroadcastBadge n={n} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination base="/notifications" params={{}} page={data.page} pages={data.pages} total={data.total} limit={data.limit} />
      </Card>
    </>
  );
}
