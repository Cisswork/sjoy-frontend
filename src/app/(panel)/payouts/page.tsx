import type { Metadata } from 'next';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import { get, getMe } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtDateTime, fmtInr, fmtNumber, fmtPhone, param, relativeTime } from '@/lib/format';
import type { Page, PayoutItem } from '@/lib/types';
import { Avatar, Card, EmptyState, hrefWith, LinkTabs, PageHeader, Pagination, PayoutStatusBadge } from '@/components/ui';
import { Forbidden } from '@/components/Forbidden';

export const metadata: Metadata = { title: 'Payouts' };

type PayoutPage = Page<PayoutItem> & { totalCoins: number };

const VIEWS = [
  { key: 'pending', label: 'Waiting' },
  { key: 'paid', label: 'Paid' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'all', label: 'All' },
] as const;

const HOST_ID = /^usr_[1-9]\d{0,14}$/;

export default async function PayoutsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await getMe();
  if (!can(me, 'payouts.view')) return <Forbidden what="payouts" />;
  const sp = await searchParams;
  const statusParam = param(sp, 'status');
  const view = VIEWS.some((v) => v.key === statusParam) ? statusParam : 'pending';
  const q = param(sp, 'q');
  const method = param(sp, 'method');
  const host = HOST_ID.test(param(sp, 'host')) ? param(sp, 'host') : '';
  const page = param(sp, 'page');

  const [data, waiting] = await Promise.all([
    get<PayoutPage>('/payouts', { status: view, q, method, host, page, limit: 25 }),
    view === 'pending' ? null : get<PayoutPage>('/payouts', { status: 'pending', host, limit: 1 }).then((p) => p.total),
  ]);
  const keep: Record<string, string> = { status: view === 'pending' ? '' : view, q, method, host };
  const filtered = !!(q || method || host);
  const base = (status: string) => (status === 'pending' ? '/payouts' : `/payouts?status=${status}`);
  // Tabs keep the host filter; the rest starts over.
  const tabHref = (status: string) => hrefWith('/payouts', {}, { status: status === 'pending' ? null : status, host: host || null });

  return (
    <>
      <PageHeader
        title="Payouts"
        subtitle={
          view === 'pending'
            ? 'Hosts asking for their earnings, oldest first. Send the money, then record it with the UTR.'
            : `${fmtNumber(data.total)} ${data.total === 1 ? 'request' : 'requests'} · ${fmtNumber(data.totalCoins)} coins`
        }
      />

      {view === 'pending' && data.total > 0 && (
        <p className="-mt-4 mb-5 text-sm font-medium text-gray-700">
          {fmtNumber(data.total)} waiting · {fmtNumber(data.totalCoins)} coins requested{filtered ? ' (filtered)' : ''}
        </p>
      )}

      <Card bodyClassName="">
        <div className="px-4 pt-2">
          <LinkTabs
            tabs={VIEWS.map((v) => ({
              href: tabHref(v.key),
              label: v.label,
              active: v.key === view,
              count: v.key === 'pending' ? (view === 'pending' ? data.total : (waiting ?? undefined)) : undefined,
            }))}
          />
        </div>

        <form method="get" className="flex flex-wrap items-end gap-3 border-b border-gray-100 p-4" role="search">
          {view !== 'pending' && <input type="hidden" name="status" value={view} />}
          {host && <input type="hidden" name="host" value={host} />}
          <div className="min-w-56 flex-1">
            <label htmlFor="q" className="label">
              Search
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-gray-400" aria-hidden />
              <input id="q" name="q" defaultValue={q} placeholder="pay_ id, or the host's name, phone or usr_ id" className="input pl-9" maxLength={80} />
            </div>
          </div>
          <div>
            <label htmlFor="method" className="label">
              Method
            </label>
            <select id="method" name="method" defaultValue={method} className="input">
              <option value="">Any</option>
              <option value="upi">UPI</option>
              <option value="bank">Bank</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary">
            Apply
          </button>
          {filtered && (
            <Link href={base(view)} className="btn btn-secondary">
              Clear
            </Link>
          )}
        </form>

        {host && (
          <div className="flex items-center gap-2 border-b border-gray-100 px-4 py-2.5 text-sm text-gray-600">
            Only host <span className="font-mono text-xs">{host}</span>
            <Link href={hrefWith('/payouts', keep, { host: null })} className="inline-flex items-center rounded-md p-1 text-gray-500 hover:bg-gray-100" aria-label="Show all hosts">
              <X className="size-4" aria-hidden />
            </Link>
          </div>
        )}

        {data.items.length === 0 ? (
          <EmptyState
            title={view === 'pending' && !filtered ? 'No payouts waiting' : 'Nothing found'}
            hint={view === 'pending' && !filtered ? 'When a host asks for their earnings in the app, it shows up here.' : undefined}
          />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Host</th>
                  <th className="num">Coins</th>
                  <th>Method</th>
                  <th>Requested</th>
                  <th>Status</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((p) => (
                  <tr key={p.id} className="row-link">
                    <td>
                      <Link href={`/payouts/${p.id}`} className="flex items-center gap-3">
                        <Avatar name={p.host.displayName || '?'} url={p.host.avatarUrl} />
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-gray-900">{p.host.displayName || <em className="text-gray-400">No name</em>}</span>
                          <span className="block text-xs text-gray-500 tabular-nums">
                            {p.id} · {fmtPhone(p.host)}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="num font-semibold text-gray-900">{fmtNumber(p.coins)}</td>
                    <td>{p.method === 'upi' ? 'UPI' : 'Bank'}</td>
                    <td className="whitespace-nowrap text-gray-600">
                      {fmtDateTime(p.createdAt)}
                      {p.status === 'pending' && <span className="block text-xs text-gray-500">{relativeTime(p.createdAt)}</span>}
                    </td>
                    <td>
                      <PayoutStatusBadge status={p.status} />
                    </td>
                    <td className="max-w-64 text-gray-600">
                      {p.status === 'paid' && (
                        <>
                          <span className="font-medium text-gray-900">{p.paidAmountInr === null ? '—' : fmtInr(p.paidAmountInr)}</span>
                          {p.reference && <span className="block truncate font-mono text-xs text-gray-500">{p.reference}</span>}
                        </>
                      )}
                      {p.status === 'rejected' && <span className="line-clamp-2 text-xs">{p.rejectReason}</span>}
                      {p.status === 'pending' && <span className="text-xs text-gray-400">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination base="/payouts" params={keep} page={data.page} pages={data.pages} total={data.total} limit={data.limit} />
      </Card>
    </>
  );
}
