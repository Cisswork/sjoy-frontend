import type { Metadata } from 'next';
import Link from 'next/link';
import { Landmark, Smartphone } from 'lucide-react';
import { get, getMe } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtDateTime, fmtInr, fmtNumber, fmtPhone, param, relativeTime } from '@/lib/format';
import type { Payout, PayoutDetails, PayoutView } from '@/lib/types';
import { Avatar, Card, Details, Notice, PageHeader, PayoutStatusBadge, UserStatusBadge } from '@/components/ui';
import { CopyButton } from '@/components/forms';
import { Forbidden } from '@/components/Forbidden';
import { PayoutActions } from './PayoutActions';

export const metadata: Metadata = { title: 'Payout' };

const DONE: Record<string, string> = {
  paid: 'Recorded as paid. The host got a notification.',
  rejected: 'Rejected. The coins are back in the host’s earnings.',
};

export default async function PayoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const me = await getMe();
  if (!can(me, 'payouts.view')) return <Forbidden what="payouts" />;
  const { id } = await params;
  const done = DONE[param(await searchParams, 'done')];
  const { payout: p, host, details, detailsHidden, detailsErased, history } = await get<PayoutView>(`/payouts/${encodeURIComponent(id)}`);
  const canSettle = can(me, 'payouts.manage') && p.status === 'pending';

  return (
    <>
      <PageHeader
        back={{ href: '/payouts', label: 'Payouts' }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {fmtNumber(p.coins)} coins
            <PayoutStatusBadge status={p.status} />
          </span>
        }
        subtitle={
          <>
            {p.id} · requested {fmtDateTime(p.createdAt)}
            {p.status === 'pending' && ` (${relativeTime(p.createdAt)})`}
          </>
        }
        actions={canSettle ? <PayoutActions payoutId={p.id} coins={p.coins} hostName={host.displayName || host.id} /> : undefined}
      />

      {done && (
        <div className="mb-5">
          <Notice tone="success">{done}</Notice>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card title={p.method === 'upi' ? 'Send to UPI' : 'Send to bank account'}>
            <SendTo method={p.method} details={details} hidden={detailsHidden} erased={detailsErased} />
          </Card>

          {p.status !== 'pending' && (
            <Card title={p.status === 'paid' ? 'Payment' : 'Rejected'}>
              <Outcome p={p} />
            </Card>
          )}

          <Card title="Earlier requests from this host" bodyClassName="">
            {history.length === 0 ? (
              <p className="px-6 py-5 text-sm text-gray-500">This is their first payout request.</p>
            ) : (
              <div className="relative overflow-x-auto">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Request</th>
                      <th className="num">Coins</th>
                      <th>Method</th>
                      <th>Status</th>
                      <th className="num">Rupees sent</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((h) => (
                      <tr key={h.id} className="row-link">
                        <td>
                          <Link href={`/payouts/${h.id}`} className="font-medium text-gray-900">
                            {fmtDateTime(h.createdAt)}
                            <span className="block text-xs font-normal text-gray-500">{h.id}</span>
                          </Link>
                        </td>
                        <td className="num">{fmtNumber(h.coins)}</td>
                        <td>{h.method === 'upi' ? 'UPI' : 'Bank'}</td>
                        <td>
                          <PayoutStatusBadge status={h.status} />
                        </td>
                        <td className="num">{h.paidAmountInr === null ? '—' : fmtInr(h.paidAmountInr)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <Card title="Host">
          <Link href={`/hosts/${host.id}`} className="flex items-center gap-3 rounded-xl hover:bg-gray-50">
            <Avatar name={host.displayName || '?'} url={host.avatarUrl} size={44} />
            <span className="min-w-0">
              <span className="block truncate font-semibold text-gray-900">{host.displayName || <em className="text-gray-400">No name</em>}</span>
              <span className="block text-xs text-gray-500">{host.id}</span>
            </span>
          </Link>
          <div className="mt-4">
            <Details
              items={[
                ['Phone', <span key="p" className="tabular-nums">{fmtPhone(host)}</span>],
                ['Account', <UserStatusBadge key="s" status={host.status} />],
                ['Unpaid earnings now', `${fmtNumber(host.earningsBalance)} coins`],
              ]}
            />
          </div>
          {host.status !== 'active' && (
            <div className="mt-4">
              <Notice tone="error">This account is {host.status}. Check with the team before paying.</Notice>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}

function Row({ label, value, copy }: { label: string; value: string; copy?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <dt className="text-xs text-gray-500">{label}</dt>
        <dd className="mt-0.5 font-mono text-[15px] font-semibold break-all text-gray-900">{value}</dd>
      </div>
      {copy && <CopyButton value={value} label={label} />}
    </div>
  );
}

function SendTo({ method, details, hidden, erased }: { method: Payout['method']; details: PayoutDetails | null; hidden: boolean; erased: boolean }) {
  if (hidden) return <p className="text-sm text-gray-600">Only Super Admin and Finance can see where to send the money.</p>;
  if (erased) {
    return <p className="text-sm text-gray-600">The {method === 'upi' ? 'UPI' : 'bank'} details were erased 180 days after the host deleted the account.</p>;
  }
  if (!details) {
    return (
      <Notice tone="error">
        The saved {method === 'upi' ? 'UPI' : 'bank'} details cannot be read on this server. The backend&apos;s DATA_ENCRYPTION_KEY may
        have changed. Do not pay until this is fixed.
      </Notice>
    );
  }
  const Icon = method === 'upi' ? Smartphone : Landmark;
  return (
    <div className="flex gap-4">
      <span className="hidden size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 sm:flex" aria-hidden>
        <Icon className="size-5" />
      </span>
      <dl className="min-w-0 flex-1 divide-y divide-gray-100">
        {'vpa' in details ? (
          <Row label="UPI ID" value={details.vpa} copy />
        ) : (
          <>
            <Row label="Account holder" value={details.accountName} />
            <Row label="Account number" value={details.accountNumber} copy />
            <Row label="IFSC" value={details.ifsc} copy />
          </>
        )}
      </dl>
    </div>
  );
}

function Outcome({ p }: { p: Payout }) {
  const who = p.processedBy ? p.processedBy.name : 'Server (dev route)';
  if (p.status === 'paid') {
    return (
      <Details
        items={[
          ['Rupees sent', p.paidAmountInr === null ? '—' : fmtInr(p.paidAmountInr)],
          ['Reference (UTR)', p.reference ? <span key="r" className="font-mono">{p.reference}</span> : '—'],
          ['Recorded by', who],
          ['Recorded at', fmtDateTime(p.processedAt)],
        ]}
      />
    );
  }
  return (
    <Details
      items={[
        ['Reason (shown to the host)', p.rejectReason ?? '—'],
        ['Rejected by', who],
        ['Rejected at', fmtDateTime(p.processedAt)],
      ]}
    />
  );
}
