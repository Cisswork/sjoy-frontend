import type { Metadata } from 'next';
import Link from 'next/link';
import { get, getMe } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtDateTime, fmtNumber, fmtPhone, relativeTime } from '@/lib/format';
import type { TicketView } from '@/lib/types';
import { Avatar, Badge, Card, Details, PageHeader, UserStatusBadge, VerificationBadge } from '@/components/ui';
import { Forbidden } from '@/components/Forbidden';
import { CATEGORIES } from '../labels';
import { TicketBadge } from '../TicketBadge';
import { AutoRefresh, ReplyForm, StatusButton } from './TicketControls';

export const metadata: Metadata = { title: 'Support ticket' };

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await getMe();
  if (!can(me, 'support.view')) return <Forbidden what="help & support" />;
  const { id } = await params;
  const { ticket: t, user: u, messages, hasOlder } = await get<TicketView>(`/support/tickets/${encodeURIComponent(id)}`);
  const canReply = can(me, 'support.reply');
  const name = u?.displayName || t.user.displayName || t.user.id;

  return (
    <>
      <PageHeader
        back={{ href: '/support', label: 'Help & support' }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {t.subject}
            <TicketBadge t={t} />
          </span>
        }
        subtitle={
          <>
            {t.id} · {CATEGORIES[t.category]} · opened {fmtDateTime(t.createdAt)}
          </>
        }
        actions={
          <>
            <AutoRefresh />
            {canReply && <StatusButton ticketId={t.id} status={t.status} />}
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <Card title="Conversation" bodyClassName="">
            {hasOlder && <p className="border-b border-gray-100 px-5 py-2.5 text-xs text-gray-500 sm:px-6">Showing the last 200 messages.</p>}
            <ol className="max-h-[36rem] space-y-2.5 overflow-y-auto px-4 py-4 sm:px-6" aria-label="Messages, oldest first">
              {messages.map((m) => {
                const team = m.sender === 'admin';
                return (
                  <li key={m.id} className={`flex ${team ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm text-gray-900 ${
                        team ? 'bg-brand-50 ring-1 ring-brand-600/15 ring-inset' : 'bg-gray-100'
                      }`}
                    >
                      <span className="block text-[11px] font-semibold text-gray-500">
                        {team ? `SJoy Support${m.admin ? ` · ${m.admin.name}` : ''}` : name}
                      </span>
                      <span className="whitespace-pre-wrap break-words">{m.text}</span>
                      <span className="mt-0.5 block text-[11px] text-gray-400">{fmtDateTime(m.createdAt)}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
            {t.status === 'closed' && (
              <p className="border-t border-gray-100 px-5 py-2.5 text-center text-xs text-gray-500 sm:px-6">
                Closed {fmtDateTime(t.closedAt)} by {t.closedBy === 'user' ? 'the user' : (t.closedByAdmin?.name ?? 'the team')}. A new message from either
                side opens it again.
              </p>
            )}
            {canReply && <ReplyForm ticketId={t.id} closed={t.status === 'closed'} />}
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="From">
            {u ? (
              <div className="space-y-4">
                <Link href={`/users/${u.id}`} className="flex items-center gap-3 rounded-xl hover:bg-gray-50">
                  <Avatar name={name} url={u.avatarUrl} size={44} />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-gray-900">{name}</span>
                    <span className="block text-xs text-gray-500">{u.id}</span>
                  </span>
                </Link>
                <div className="flex flex-wrap gap-1.5">
                  <UserStatusBadge status={u.status} />
                  <VerificationBadge value={u.hostVerification} />
                  {u.isVip && <Badge tone="vip">VIP</Badge>}
                </div>
                <Details
                  items={[
                    ['Phone', <span key="p" className="tabular-nums">{fmtPhone(u)}</span>],
                    ['Coins', fmtNumber(u.coinBalance)],
                    ...(u.hostVerification === 'approved' ? ([['Unpaid earnings', `${fmtNumber(u.earningsBalance)} coins`]] as [string, string][]) : []),
                    ['Joined', fmtDateTime(u.createdAt)],
                  ]}
                />
                <Link href={`/support?status=all&user=${u.id}`} className="block text-sm font-medium text-brand-700 hover:underline">
                  All tickets from {name}
                </Link>
              </div>
            ) : (
              <p className="text-sm text-gray-500">{t.user.id}</p>
            )}
          </Card>
          <Card title="Ticket">
            <Details
              items={[
                ['Topic', CATEGORIES[t.category]],
                ['Opened', fmtDateTime(t.createdAt)],
                ['Last message', `${fmtDateTime(t.lastMessageAt)} (${relativeTime(t.lastMessageAt)})`],
                ['Messages', fmtNumber(messages.length) + (hasOlder ? '+' : '')],
              ]}
            />
          </Card>
        </div>
      </div>
    </>
  );
}
