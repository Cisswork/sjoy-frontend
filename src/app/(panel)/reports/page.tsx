import type { Metadata } from 'next';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import { get, getMe } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtDateTime, fmtNumber, param, relativeTime, titleCase } from '@/lib/format';
import type { Page, ReportQueueItem } from '@/lib/types';
import { Badge, Card, EmptyState, hrefWith, LinkTabs, PageHeader, Pagination, ReportBadge, UserStatusBadge } from '@/components/ui';
import { Forbidden } from '@/components/Forbidden';
import { REASONS, WHERE } from './labels';

export const metadata: Metadata = { title: 'Reports' };

const VIEWS = [
  { key: 'open', label: 'Open' },
  { key: 'closed', label: 'Closed' },
  { key: 'all', label: 'All' },
] as const;

const USER_ID = /^usr_[1-9]\d{0,14}$/;

export default async function ReportsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await getMe();
  if (!can(me, 'reports.view')) return <Forbidden what="reports" />;
  const sp = await searchParams;
  const statusParam = param(sp, 'status');
  const view = VIEWS.some((v) => v.key === statusParam) ? statusParam : 'open';
  const q = param(sp, 'q');
  const reason = REASONS.includes(param(sp, 'reason')) ? param(sp, 'reason') : '';
  const targetType = ['user', 'call', 'room', 'app'].includes(param(sp, 'targetType')) ? param(sp, 'targetType') : '';
  const subject = USER_ID.test(param(sp, 'subject')) ? param(sp, 'subject') : '';
  const page = param(sp, 'page');

  const [data, open] = await Promise.all([
    get<Page<ReportQueueItem>>('/reports', { status: view, q, reason, targetType, subject, page, limit: 25 }),
    view === 'open' ? null : get<Page<ReportQueueItem>>('/reports', { status: 'open', subject, limit: 1 }).then((p) => p.total),
  ]);
  const keep: Record<string, string> = { status: view === 'open' ? '' : view, q, reason, targetType, subject };
  const filtered = !!(q || reason || targetType || subject);
  const tabHref = (status: string) => hrefWith('/reports', {}, { status: status === 'open' ? null : status, subject: subject || null });

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle={
          view === 'open'
            ? 'What users reported, oldest first. Open one to see the chat or call, then decide.'
            : `${fmtNumber(data.total)} ${data.total === 1 ? 'report' : 'reports'}`
        }
      />

      <Card bodyClassName="">
        <div className="px-4 pt-2">
          <LinkTabs
            tabs={VIEWS.map((v) => ({
              href: tabHref(v.key),
              label: v.label,
              active: v.key === view,
              count: v.key === 'open' ? (view === 'open' ? data.total : (open ?? undefined)) : undefined,
            }))}
          />
        </div>

        <form method="get" className="flex flex-wrap items-end gap-3 border-b border-gray-100 p-4" role="search">
          {view !== 'open' && <input type="hidden" name="status" value={view} />}
          {subject && <input type="hidden" name="subject" value={subject} />}
          <div className="min-w-56 flex-1">
            <label htmlFor="q" className="label">
              Search
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-gray-400" aria-hidden />
              <input id="q" name="q" defaultValue={q} placeholder="rpt_ id, or the reported person's name, phone or usr_ id" className="input pl-9" maxLength={80} />
            </div>
          </div>
          <div>
            <label htmlFor="reason" className="label">
              Reason
            </label>
            <select id="reason" name="reason" defaultValue={reason} className="input">
              <option value="">Any</option>
              {REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="targetType" className="label">
              Reported
            </label>
            <select id="targetType" name="targetType" defaultValue={targetType} className="input">
              <option value="">Anything</option>
              <option value="user">A person</option>
              <option value="call">A call</option>
              <option value="room">A voice room</option>
              <option value="app">A problem with the app</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary">
            Apply
          </button>
          {filtered && (
            <Link href={view === 'open' ? '/reports' : `/reports?status=${view}`} className="btn btn-secondary">
              Clear
            </Link>
          )}
        </form>

        {subject && (
          <div className="flex items-center gap-2 border-b border-gray-100 px-4 py-2.5 text-sm text-gray-600">
            Only about <span className="font-mono text-xs">{subject}</span>
            <Link href={hrefWith('/reports', keep, { subject: null })} className="inline-flex items-center rounded-md p-1 text-gray-500 hover:bg-gray-100" aria-label="Show reports about everyone">
              <X className="size-4" aria-hidden />
            </Link>
          </div>
        )}

        {data.items.length === 0 ? (
          <EmptyState
            title={view === 'open' && !filtered ? 'No open reports' : 'Nothing found'}
            hint={view === 'open' && !filtered ? 'When someone reports a person, call or room in the app, it shows up here.' : undefined}
          />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>About</th>
                  <th>Reason</th>
                  <th>From</th>
                  <th>Where</th>
                  <th>Reported</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((r) => (
                  <tr key={r.id} className="row-link">
                    <td>
                      <Link href={`/reports/${r.id}`} className="block min-w-0">
                        <span className="block truncate font-medium text-gray-900">
                          {r.subject ? r.subject.displayName || r.subject.id : r.targetType === 'app' ? 'The app' : <em className="text-gray-400">Unknown</em>}
                        </span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-gray-500">
                          {r.id}
                          {r.subjectStatus && r.subjectStatus !== 'active' && <UserStatusBadge status={r.subjectStatus} />}
                          {r.subjectOpenReports > 1 && <Badge tone="serious">{r.subjectOpenReports} open</Badge>}
                        </span>
                      </Link>
                    </td>
                    <td>
                      {r.reason}
                      {r.details && <span className="block max-w-60 truncate text-xs text-gray-500">“{r.details}”</span>}
                    </td>
                    <td className="text-gray-700">{r.reporter.displayName || r.reporter.id}</td>
                    <td className="whitespace-nowrap text-gray-600">
                      {WHERE[r.contextType]}
                      {r.targetType === 'app' ? (
                        <span className="block text-xs text-gray-500">App problem</span>
                      ) : (
                        r.targetType !== 'user' && <span className="block text-xs text-gray-500">{titleCase(r.targetType)} reported</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-gray-600">
                      {fmtDateTime(r.createdAt)}
                      {r.status === 'open' && <span className="block text-xs text-gray-500">{relativeTime(r.createdAt)}</span>}
                    </td>
                    <td>
                      <ReportBadge status={r.status} outcome={r.outcome} />
                      {r.reviewedBy && <span className="mt-0.5 block text-xs text-gray-500">by {r.reviewedBy.name}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination base="/reports" params={keep} page={data.page} pages={data.pages} total={data.total} limit={data.limit} />
      </Card>
    </>
  );
}
