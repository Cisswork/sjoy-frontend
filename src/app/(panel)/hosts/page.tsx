import type { Metadata } from 'next';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { get, getMe } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtDateTime, fmtNumber, fmtPhone, param, relativeTime } from '@/lib/format';
import type { HostQueueItem, Page } from '@/lib/types';
import {
  ApplicationBadge,
  AvailabilityBadge,
  Avatar,
  Card,
  EmptyState,
  LinkTabs,
  PageHeader,
  Pagination,
  UserStatusBadge,
} from '@/components/ui';
import { Forbidden } from '@/components/Forbidden';

export const metadata: Metadata = { title: 'Hosts & KYC' };

const VIEWS = [
  { key: 'pending', label: 'Waiting for review' },
  { key: 'approved', label: 'Approved hosts' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'all', label: 'All applications' },
] as const;

export default async function HostsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await getMe();
  if (!can(me, 'hosts.view')) return <Forbidden what="host applications" />;
  const sp = await searchParams;
  const viewParam = param(sp, 'verification');
  const view = VIEWS.some((v) => v.key === viewParam) ? viewParam : 'pending';
  const q = param(sp, 'q');
  const availability = view === 'approved' ? param(sp, 'availability') : '';
  const status = param(sp, 'status');
  const page = param(sp, 'page');

  const [data, pendingCount] = await Promise.all([
    get<Page<HostQueueItem>>('/hosts', { verification: view, q, availability, status, page, limit: 25 }),
    view === 'pending' ? null : get<Page<HostQueueItem>>('/hosts', { verification: 'pending', limit: 1 }).then((p) => p.total),
  ]);
  const keep: Record<string, string> = { verification: view === 'pending' ? '' : view, q, availability, status };
  const filtered = !!(q || availability || status);

  return (
    <>
      <PageHeader
        title="Hosts & KYC"
        subtitle={view === 'pending' ? 'Oldest application first. Check the ID documents, then approve or reject.' : `${fmtNumber(data.total)} ${filtered ? 'matching' : 'in this list'}`}
      />

      <Card bodyClassName="">
        <div className="px-4 pt-2">
          <LinkTabs
            tabs={VIEWS.map((v) => ({
              href: v.key === 'pending' ? '/hosts' : `/hosts?verification=${v.key}`,
              label: v.label,
              active: v.key === view,
              count: v.key === 'pending' ? (view === 'pending' ? data.total : (pendingCount ?? undefined)) : undefined,
            }))}
          />
        </div>

        <form method="get" className="flex flex-wrap items-end gap-3 border-b border-gray-100 p-4" role="search">
          {view !== 'pending' && <input type="hidden" name="verification" value={view} />}
          <div className="min-w-56 flex-1">
            <label htmlFor="q" className="label">
              Search
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-gray-400" aria-hidden />
              <input id="q" name="q" defaultValue={q} placeholder="Name, name on ID, phone or usr_ id" className="input pl-9" maxLength={80} />
            </div>
          </div>
          {view === 'approved' && (
            <div>
              <label htmlFor="availability" className="label">
                Availability
              </label>
              <select id="availability" name="availability" defaultValue={availability} className="input">
                <option value="">Any</option>
                <option value="online">Online</option>
                <option value="busy">Busy</option>
                <option value="offline">Offline</option>
              </select>
            </div>
          )}
          <div>
            <label htmlFor="status" className="label">
              Account
            </label>
            <select id="status" name="status" defaultValue={status} className="input">
              <option value="">Any</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="blocked">Blocked</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary">
            Apply
          </button>
          {filtered && (
            <Link href={view === 'pending' ? '/hosts' : `/hosts?verification=${view}`} className="btn btn-secondary">
              Clear
            </Link>
          )}
        </form>

        {data.items.length === 0 ? (
          <EmptyState
            title={view === 'pending' && !filtered ? 'No applications waiting' : 'Nothing found'}
            hint={view === 'pending' && !filtered ? 'New host applications from the app show up here.' : undefined}
          />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Applicant</th>
                  <th>Name on ID</th>
                  <th className="num">Age</th>
                  <th>Phone</th>
                  <th>Applied</th>
                  <th>Application</th>
                  <th>Account</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((h) => (
                  <tr key={h.id} className="row-link">
                    <td>
                      <Link href={`/hosts/${h.id}`} className="flex items-center gap-3">
                        <Avatar name={h.displayName || '?'} url={h.avatarUrl} />
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-gray-900">{h.displayName || <em className="text-gray-400">No name</em>}</span>
                          <span className="block text-xs text-gray-500">{h.id}</span>
                        </span>
                      </Link>
                    </td>
                    <td>{h.application.fullName}</td>
                    <td className="num">{h.application.age}</td>
                    <td className="whitespace-nowrap tabular-nums">{fmtPhone(h)}</td>
                    <td className="whitespace-nowrap text-gray-600">
                      {fmtDateTime(h.application.submittedAt)}
                      {view === 'pending' && <span className="block text-xs text-gray-500">{relativeTime(h.application.submittedAt)}</span>}
                    </td>
                    <td>
                      <ApplicationBadge status={h.application.status} />
                    </td>
                    <td>
                      <span className="flex flex-wrap gap-1.5">
                        <UserStatusBadge status={h.status} />
                        {h.hostVerification === 'approved' && h.status === 'active' && <AvailabilityBadge value={h.availability} />}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination base="/hosts" params={keep} page={data.page} pages={data.pages} total={data.total} limit={data.limit} />
      </Card>
    </>
  );
}
