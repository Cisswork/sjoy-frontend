import type { Metadata } from 'next';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import { get, getMe } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtDateTime, fmtDuration, fmtGender, fmtInr, fmtNumber, fmtPhone, param, titleCase } from '@/lib/format';
import type { CallItem, LedgerItem, OrderItem, Page, ReportItem, UserView } from '@/lib/types';
import {
  AvailabilityBadge,
  Avatar,
  Badge,
  Card,
  Details,
  EmptyState,
  LinkTabs,
  Notice,
  PageHeader,
  Pagination,
  ReportBadge,
  UserStatusBadge,
  VerificationBadge,
} from '@/components/ui';
import { Forbidden } from '@/components/Forbidden';
import { StatusForm } from './StatusForm';
import { CoinsForm } from './CoinsForm';
import { VipForm } from './VipForm';

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).id };
}

const TABS = [
  { key: 'ledger', label: 'Coin ledger' },
  { key: 'calls', label: 'Calls' },
  { key: 'payments', label: 'Payments' },
  { key: 'reports', label: 'Reports about them' },
  { key: 'filed', label: 'Reports they sent' },
  { key: 'earnings', label: 'Host earnings' },
] as const;
type TabKey = (typeof TABS)[number]['key'];

export default async function UserPage({ params, searchParams }: Props) {
  const me = await getMe();
  if (!can(me, 'users.view')) return <Forbidden what="users" />;
  const { id } = await params;
  const sp = await searchParams;
  const view = await get<UserView>(`/users/${encodeURIComponent(id)}`);
  const { user: u, stats, lastStatusChange: last } = view;

  const showEarnings = u.hostVerification === 'approved' || u.earningsBalance > 0;
  const tabs = TABS.filter((t) => t.key !== 'earnings' || showEarnings);
  const tabParam = param(sp, 'tab') as TabKey;
  const tab: TabKey = tabs.some((t) => t.key === tabParam) ? tabParam : 'ledger';
  const page = param(sp, 'page');
  const deleted = u.status === 'deleted';
  const vipEnded = !u.isVip && u.vipExpiresAt;

  return (
    <>
      <PageHeader
        back={{ href: '/users', label: 'Users' }}
        title={
          <span className="flex items-center gap-3">
            <Avatar name={u.displayName || '?'} url={u.avatarUrl} size={44} />
            <span>{u.displayName || <em className="text-gray-400">No name yet</em>}</span>
          </span>
        }
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs">{u.id}</span>
            <UserStatusBadge status={u.status} />
            {u.hostVerification !== 'none' && <VerificationBadge value={u.hostVerification} />}
            {u.hostVerification === 'approved' && <AvailabilityBadge value={u.availability} />}
            {u.isVip && <Badge tone="vip">VIP until {fmtDateTime(u.vipExpiresAt)}</Badge>}
          </span>
        }
        actions={
          <>
            {u.hostVerification !== 'none' && can(me, 'hosts.view') && (
              <Link href={`/hosts/${u.id}`} className="btn btn-secondary">
                Host application
              </Link>
            )}
            {!deleted && can(me, 'notifications.send') && (
              <Link href={`/notifications/new?to=${u.id}`} className="btn btn-secondary">
                <Bell className="size-4" aria-hidden />
                Send notification
              </Link>
            )}
          </>
        }
      />

      {deleted && (
        <div className="mb-5">
          <Notice>
            The owner deleted this account on {fmtDateTime(u.deletedAt)}. Their profile was cleared and they were logged out; coin, payment, call and
            report records stay. A deleted account cannot be changed.{' '}
            {u.erasedAt
              ? `On ${fmtDateTime(u.erasedAt)}, 180 days later, its number, chats, voice notes, ID documents, payout details and support tickets were erased.`
              : 'The phone shown is the number it had. 180 days after the deletion the number, chats, voice notes, ID documents, payout details and support tickets are erased.'}
          </Notice>
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Profile" className="lg:col-span-2">
          <Details
            items={[
              ['Phone', <span key="p" className="tabular-nums">{fmtPhone(u)}</span>],
              ['Country', u.countryIso],
              ['Gender', fmtGender(u.gender)],
              ['Joined', fmtDateTime(u.createdAt)],
              ['Last change', fmtDateTime(u.updatedAt)],
              ['Age confirmed (18+)', u.ageConfirmed ? (u.ageConfirmedAt ? `Yes, ${fmtDateTime(u.ageConfirmedAt)}` : 'Yes') : 'No'],
              ['Terms accepted', u.termsVersion ? `Version ${u.termsVersion}, ${fmtDateTime(u.termsAcceptedAt)}` : 'Not yet'],
              ...(u.hostAgreementVersion
                ? ([['Host Agreement accepted', `Version ${u.hostAgreementVersion}, ${fmtDateTime(u.hostAgreementAcceptedAt)}`]] as [string, string][])
                : []),
              ['Bio', u.bio || '—'],
            ]}
          />
        </Card>
        <Card title="Account status">
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-2">
              <UserStatusBadge status={u.status} />
            </div>
            {last ? (
              <p className="text-gray-600">
                Changed to <strong className="text-gray-900">{last.status}</strong> by {last.admin?.name ?? 'the server CLI'} on{' '}
                {fmtDateTime(last.at)}
                {last.reason && (
                  <>
                    : <q className="text-gray-900">{last.reason}</q>
                  </>
                )}
              </p>
            ) : (
              <p className="text-gray-500">Never changed by an admin.</p>
            )}
            {deleted ? null : can(me, 'users.status') ? (
              <StatusForm userId={u.id} current={u.status} name={u.displayName} />
            ) : (
              <p className="text-xs text-gray-500">Your role cannot change account status.</p>
            )}
          </div>
        </Card>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Coin balance" value={fmtNumber(u.coinBalance)}>
          {can(me, 'coins.adjust') && !deleted && <CoinsForm userId={u.id} name={u.displayName} balance={u.coinBalance} />}
        </Stat>
        <Stat
          label="VIP"
          value={u.isVip ? 'Active' : vipEnded ? 'Expired' : 'Never'}
          note={u.isVip ? `until ${fmtDateTime(u.vipExpiresAt)}` : vipEnded ? `ended ${fmtDateTime(u.vipExpiresAt)}` : undefined}
        >
          {can(me, 'vip.manage') && !deleted && <VipForm userId={u.id} name={u.displayName} isVip={u.isVip} />}
        </Stat>
        <Stat label="Paid in total" value={fmtInr(stats.amountPaidInr)} note={`${fmtNumber(stats.coinsPurchased)} coins bought`} />
        <Stat label="Coins spent" value={fmtNumber(stats.coinsSpent)} />
        <Stat label="Calls" value={fmtNumber(stats.callsMade + stats.callsReceived)} note={`${fmtNumber(stats.callsMade)} made · ${fmtNumber(stats.callsReceived)} received`} />
        {showEarnings && <Stat label="Unpaid host earnings" value={fmtNumber(u.earningsBalance)} note="coins" />}
        <Stat label="Reports about them" value={fmtNumber(stats.reportsAgainst)} />
        <Stat label="Reports they sent" value={fmtNumber(stats.reportsFiled)} />
      </div>

      <Card bodyClassName="">
        <div className="px-4 pt-2">
          <LinkTabs tabs={tabs.map((t) => ({ href: `/users/${u.id}${t.key === 'ledger' ? '' : `?tab=${t.key}`}`, label: t.label, active: t.key === tab }))} />
        </div>
        <TabContent userId={u.id} tab={tab} page={page} canReports={can(me, 'reports.view')} />
      </Card>
    </>
  );
}

function Stat({ label, value, note, children }: { label: string; value: string; note?: string; children?: React.ReactNode }) {
  return (
    <div className="card p-4">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 text-xl font-semibold text-gray-900">{value}</p>
      {note && <p className="mt-0.5 text-xs text-gray-500">{note}</p>}
      {children}
    </div>
  );
}

async function TabContent({ userId, tab, page, canReports }: { userId: string; tab: TabKey; page: string; canReports: boolean }) {
  const base = `/users/${userId}`;
  const params: Record<string, string> = tab === 'ledger' ? {} : { tab };
  const q = { page, limit: 20 };

  if (tab === 'ledger' || tab === 'earnings') {
    const data = await get<Page<LedgerItem>>(`${base}/${tab === 'ledger' ? 'wallet-ledger' : 'earnings-ledger'}`, q);
    return (
      <>
        {data.items.length === 0 ? (
          <EmptyState title="No entries yet" />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>When</th>
                  <th>What</th>
                  <th>Type</th>
                  <th className="num">Coins</th>
                  {tab === 'ledger' && <th>Status</th>}
                  <th>Ref</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((l) => (
                  <tr key={l.id}>
                    <td className="whitespace-nowrap text-gray-600">{fmtDateTime(l.createdAt)}</td>
                    <td>
                      {l.title}
                      {l.adjustment && (
                        <span className="block max-w-sm text-xs text-gray-500">
                          “{l.adjustment.reason}”{l.adjustment.admin && ` · by ${l.adjustment.admin.name}`}
                        </span>
                      )}
                    </td>
                    <td className="text-gray-600">{titleCase(l.type)}</td>
                    <td className={`num font-medium ${l.direction === 'credit' ? 'text-green-700' : 'text-gray-900'}`}>
                      {l.direction === 'credit' ? '+' : '−'}
                      {fmtNumber(l.coins)}
                    </td>
                    {tab === 'ledger' && (
                      <td>
                        <Badge tone={l.status === 'success' ? 'good' : l.status === 'pending' ? 'warning' : 'critical'}>{titleCase(l.status)}</Badge>
                      </td>
                    )}
                    <td className="font-mono text-xs text-gray-500">{l.refId}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination base={base} params={params} {...data} />
      </>
    );
  }

  if (tab === 'calls') {
    const data = await get<Page<CallItem>>(`${base}/calls`, q);
    return (
      <>
        {data.items.length === 0 ? (
          <EmptyState title="No calls yet" />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>When</th>
                  <th>With</th>
                  <th>Type</th>
                  <th>Result</th>
                  <th className="num">Duration</th>
                  <th className="num">Coins</th>
                  <th className="num">Host got</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((c) => (
                  <tr key={c.id}>
                    <td className="whitespace-nowrap text-gray-600">{fmtDateTime(c.createdAt)}</td>
                    <td>
                      <Link href={`/users/${c.peer.id}`} className="font-medium text-brand-700 hover:underline">
                        {c.peer.displayName || c.peer.id}
                      </Link>
                      <span className="block text-xs text-gray-500">{c.role === 'caller' ? 'They called' : 'Called them'}</span>
                    </td>
                    <td className="text-gray-600">
                      {titleCase(c.type)}
                      {c.source === 'match' && <span className="block text-xs text-gray-500">Random match</span>}
                    </td>
                    <td>
                      <CallResult c={c} />
                    </td>
                    <td className="num">{fmtDuration(c.durationSeconds)}</td>
                    <td className="num">{fmtNumber(c.coinsCharged)}</td>
                    <td className="num">{fmtNumber(c.hostEarned)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination base={base} params={params} {...data} />
      </>
    );
  }

  if (tab === 'payments') {
    const data = await get<Page<OrderItem>>(`${base}/payments`, q);
    return (
      <>
        {data.items.length === 0 ? (
          <EmptyState title="No payments yet" />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Created</th>
                  <th>Order</th>
                  <th>For</th>
                  <th className="num">Amount</th>
                  <th>Status</th>
                  <th>Paid</th>
                  <th>Provider ids</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((o) => (
                  <tr key={o.id}>
                    <td className="whitespace-nowrap text-gray-600">{fmtDateTime(o.createdAt)}</td>
                    <td className="font-mono text-xs">{o.id}</td>
                    <td>{o.purpose === 'vip' ? `VIP, ${o.vipDays} days` : `${fmtNumber(o.coins ?? 0)} coins`}</td>
                    <td className="num">{fmtInr(o.amountInr)}</td>
                    <td>
                      <Badge tone={o.status === 'paid' ? 'good' : o.status === 'pending' ? 'warning' : 'critical'}>{titleCase(o.status)}</Badge>
                    </td>
                    <td className="whitespace-nowrap text-gray-600">{fmtDateTime(o.paidAt)}</td>
                    <td className="font-mono text-xs text-gray-500">
                      {o.provider}
                      {o.providerPaymentId && <span className="block">{o.providerPaymentId}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination base={base} params={params} {...data} />
      </>
    );
  }

  const data = await get<Page<ReportItem>>(`${base}/reports`, { ...q, side: tab === 'filed' ? 'filed' : 'against' });
  return (
    <>
      {data.items.length === 0 ? (
        <EmptyState title="No reports" />
      ) : (
        <div className="relative overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th>When</th>
                <th>{tab === 'filed' ? 'About' : 'From'}</th>
                <th>Reason</th>
                <th>Details</th>
                <th>Where</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((r) => {
                const other = tab === 'filed' ? (r.subject ?? r.target) : r.reporter;
                return (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap">
                      {canReports ? (
                        <Link href={`/reports/${r.id}`} className="font-medium text-brand-700 hover:underline">
                          {fmtDateTime(r.createdAt)}
                        </Link>
                      ) : (
                        <span className="text-gray-600">{fmtDateTime(r.createdAt)}</span>
                      )}
                      <span className="block font-mono text-xs text-gray-500">{r.id}</span>
                    </td>
                    <td>
                      {other ? (
                        <Link href={`/users/${other.id}`} className="font-medium text-brand-700 hover:underline">
                          {other.displayName || other.id}
                        </Link>
                      ) : (
                        <span className="font-mono text-xs">{r.targetId}</span>
                      )}
                    </td>
                    <td>{r.reason}</td>
                    <td className="max-w-xs text-gray-600">{r.details || '—'}</td>
                    <td className="text-gray-600">
                      {titleCase(r.contextType)} <span className="font-mono text-xs text-gray-500">{r.contextId}</span>
                    </td>
                    <td>
                      <ReportBadge status={r.status} outcome={r.outcome} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Pagination base={base} params={params} {...data} />
    </>
  );
}

function CallResult({ c }: { c: CallItem }) {
  if (c.status === 'active') return <Badge tone="info">In progress</Badge>;
  if (c.status === 'ringing') return <Badge tone="info">Ringing</Badge>;
  if (c.status === 'ended') {
    const why = c.endReason && c.endReason !== 'hangup' ? ` (${titleCase(c.endReason)})` : '';
    return <Badge tone={c.endReason === 'admin' ? 'critical' : 'good'}>{`Ended${why}`}</Badge>;
  }
  return <Badge tone="neutral">{titleCase(c.status)}</Badge>;
}
