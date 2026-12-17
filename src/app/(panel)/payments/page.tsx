import type { Metadata } from 'next';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import { get, getMe } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtDateTime, fmtInr, fmtNumber, fmtPhone, param } from '@/lib/format';
import type { Page, PaymentItem } from '@/lib/types';
import { Avatar, Badge, Card, EmptyState, hrefWith, OrderStatusBadge, PageHeader, Pagination } from '@/components/ui';
import { Forbidden } from '@/components/Forbidden';

export const metadata: Metadata = { title: 'Payments' };

type PaymentPage = Page<PaymentItem> & { paidAmountInr: number };

const USER_ID = /^usr_[1-9]\d{0,14}$/;
const pick = (value: string, allowed: string[]) => (allowed.includes(value) ? value : '');

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await getMe();
  if (!can(me, 'payments.view')) return <Forbidden what="payments" />;
  const sp = await searchParams;
  const status = pick(param(sp, 'status'), ['pending', 'paid', 'failed']);
  const purpose = pick(param(sp, 'purpose'), ['coins', 'vip']);
  const q = param(sp, 'q');
  const user = USER_ID.test(param(sp, 'user')) ? param(sp, 'user') : '';
  const page = param(sp, 'page');

  const data = await get<PaymentPage>('/payments', { status, purpose, q, user, page, limit: 25 });
  const keep: Record<string, string> = { status, purpose, q, user };
  const filtered = !!(status || purpose || q || user);

  return (
    <>
      <PageHeader
        title="Payments"
        subtitle="Coin and VIP orders from the app, newest first. Pending orders were started but not paid."
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <div className="card p-5">
          <p className="text-sm font-medium text-gray-500">{filtered ? 'Orders matching the filters' : 'All orders'}</p>
          <p className="mt-1 text-3xl font-bold tracking-tight text-gray-900 tabular-nums">{fmtNumber(data.total)}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm font-medium text-gray-500">Received from these orders</p>
          <p className="mt-1 text-3xl font-bold tracking-tight text-gray-900 tabular-nums">{fmtInr(data.paidAmountInr)}</p>
          <p className="mt-1 text-xs text-gray-500">Paid orders only</p>
        </div>
      </div>

      <Card bodyClassName="">
        <form method="get" className="flex flex-wrap items-end gap-3 border-b border-gray-100 p-4" role="search">
          {user && <input type="hidden" name="user" value={user} />}
          <div className="min-w-56 flex-1">
            <label htmlFor="q" className="label">
              Search
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-gray-400" aria-hidden />
              <input id="q" name="q" defaultValue={q} placeholder="ord_ id, Razorpay order_/pay_ id, or the buyer's name, phone or usr_ id" className="input pl-9" maxLength={80} />
            </div>
          </div>
          <div>
            <label htmlFor="status" className="label">
              Status
            </label>
            <select id="status" name="status" defaultValue={status} className="input">
              <option value="">Any</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>
          </div>
          <div>
            <label htmlFor="purpose" className="label">
              For
            </label>
            <select id="purpose" name="purpose" defaultValue={purpose} className="input">
              <option value="">Any</option>
              <option value="coins">Coins</option>
              <option value="vip">VIP</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary">
            Apply
          </button>
          {filtered && (
            <Link href="/payments" className="btn btn-secondary">
              Clear
            </Link>
          )}
        </form>

        {user && (
          <div className="flex items-center gap-2 border-b border-gray-100 px-4 py-2.5 text-sm text-gray-600">
            Only user <span className="font-mono text-xs">{user}</span>
            <Link href={hrefWith('/payments', keep, { user: null })} className="inline-flex items-center rounded-md p-1 text-gray-500 hover:bg-gray-100" aria-label="Show all users">
              <X className="size-4" aria-hidden />
            </Link>
          </div>
        )}

        {data.items.length === 0 ? (
          <EmptyState title={filtered ? 'Nothing found' : 'No orders yet'} hint={filtered ? undefined : 'Orders show up here when users buy coins or VIP in the app.'} />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Buyer</th>
                  <th>For</th>
                  <th className="num">Amount</th>
                  <th>Status</th>
                  <th>Paid at</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((o) => (
                  <tr key={o.id}>
                    <td className="whitespace-nowrap">
                      <span className="font-medium text-gray-900">{fmtDateTime(o.createdAt)}</span>
                      <span className="block font-mono text-xs text-gray-500">{o.id}</span>
                      {o.providerOrderId && <span className="block font-mono text-xs text-gray-400">{o.providerOrderId}</span>}
                    </td>
                    <td>
                      <Link href={`/users/${o.user.id}`} className="flex items-center gap-3 rounded-lg hover:text-brand-700">
                        <Avatar name={o.user.displayName || '?'} url={o.user.avatarUrl} size={32} />
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{o.user.displayName || <em className="text-gray-400">No name</em>}</span>
                          <span className="block text-xs text-gray-500 tabular-nums">{fmtPhone(o.user)}</span>
                        </span>
                      </Link>
                    </td>
                    <td>
                      {o.purpose === 'vip' ? (
                        <Badge tone="vip">VIP · {o.vipDays} days</Badge>
                      ) : (
                        <span className="text-gray-900">{fmtNumber(o.coins ?? 0)} coins</span>
                      )}
                    </td>
                    <td className="num font-semibold text-gray-900">{fmtInr(o.amountInr)}</td>
                    <td>
                      <OrderStatusBadge status={o.status} />
                    </td>
                    <td className="whitespace-nowrap text-gray-600">
                      {fmtDateTime(o.paidAt)}
                      {o.providerPaymentId && <span className="block font-mono text-xs text-gray-500">{o.providerPaymentId}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination base="/payments" params={keep} page={data.page} pages={data.pages} total={data.total} limit={data.limit} />
      </Card>
    </>
  );
}
