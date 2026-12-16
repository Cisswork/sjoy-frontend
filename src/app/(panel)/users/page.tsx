import type { Metadata } from 'next';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { get, getMe } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtDate, fmtNumber, fmtPhone, param } from '@/lib/format';
import type { AdminUser, Page } from '@/lib/types';
import { Avatar, Badge, Card, EmptyState, PageHeader, Pagination, UserStatusBadge, VerificationBadge } from '@/components/ui';
import { Forbidden } from '@/components/Forbidden';

export const metadata: Metadata = { title: 'Users' };

const FILTERS = ['q', 'status', 'type', 'vip', 'page'] as const;

export default async function UsersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await getMe();
  if (!can(me, 'users.view')) return <Forbidden what="users" />;
  const sp = await searchParams;
  const f = Object.fromEntries(FILTERS.map((k) => [k, param(sp, k)])) as Record<(typeof FILTERS)[number], string>;
  const data = await get<Page<AdminUser>>('/users', { ...f, limit: 25 });
  const filtered = !!(f.q || f.status || f.type || f.vip);
  const { page: _page, ...keep } = f;

  return (
    <>
      <PageHeader title="Users" subtitle={`${fmtNumber(data.total)} ${filtered ? 'matching' : 'in total'}`} />

      <form method="get" className="mb-4 flex flex-wrap items-end gap-3" role="search">
        <div className="min-w-56 flex-1">
          <label htmlFor="q" className="label">
            Search
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-gray-400" aria-hidden />
            <input id="q" name="q" defaultValue={f.q} placeholder="Name, phone or usr_ id" className="input pl-9" maxLength={80} />
          </div>
        </div>
        <div>
          <label htmlFor="status" className="label">
            Status
          </label>
          <select id="status" name="status" defaultValue={f.status} className="input">
            <option value="">Any</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="blocked">Blocked</option>
            <option value="deleted">Deleted by the owner</option>
          </select>
        </div>
        <div>
          <label htmlFor="type" className="label">
            Type
          </label>
          <select id="type" name="type" defaultValue={f.type} className="input">
            <option value="">Any</option>
            <option value="user">Users</option>
            <option value="host">Hosts</option>
            <option value="applicant">KYC pending</option>
          </select>
        </div>
        <div>
          <label htmlFor="vip" className="label">
            VIP
          </label>
          <select id="vip" name="vip" defaultValue={f.vip} className="input">
            <option value="">Any</option>
            <option value="true">VIP now</option>
            <option value="false">Not VIP</option>
          </select>
        </div>
        <button type="submit" className="btn btn-primary">
          Apply
        </button>
        {filtered && (
          <Link href="/users" className="btn btn-secondary">
            Clear
          </Link>
        )}
      </form>

      <Card bodyClassName="">
        {data.items.length === 0 ? (
          <EmptyState title="No users found" hint={filtered ? 'Try other filters.' : undefined} />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Type</th>
                  <th className="num">Coins</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((u) => (
                  <tr key={u.id} className="row-link">
                    <td>
                      <Link href={`/users/${u.id}`} className="flex items-center gap-3">
                        <Avatar name={u.displayName || '?'} url={u.avatarUrl} />
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-gray-900">{u.displayName || <em className="text-gray-400">No name yet</em>}</span>
                          <span className="block text-xs text-gray-500">{u.id}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="whitespace-nowrap tabular-nums">{fmtPhone(u)}</td>
                    <td>
                      <UserStatusBadge status={u.status} />
                    </td>
                    <td>
                      <span className="flex flex-wrap gap-1.5">
                        {u.hostVerification === 'none' ? <Badge>User</Badge> : <VerificationBadge value={u.hostVerification} />}
                        {u.isVip && <Badge tone="vip">VIP</Badge>}
                      </span>
                    </td>
                    <td className="num">{fmtNumber(u.coinBalance)}</td>
                    <td className="whitespace-nowrap text-gray-600">{fmtDate(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination base="/users" params={keep} page={data.page} pages={data.pages} total={data.total} limit={data.limit} />
      </Card>
    </>
  );
}
