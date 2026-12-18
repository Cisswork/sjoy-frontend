import type { Metadata } from 'next';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import { get, getMe } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtDateTime, fmtNumber, param, relativeTime } from '@/lib/format';
import type { Page, SupportCategory, Ticket } from '@/lib/types';
import { Badge, Card, EmptyState, hrefWith, LinkTabs, PageHeader, Pagination, UserStatusBadge } from '@/components/ui';
import { Forbidden } from '@/components/Forbidden';
import { CATEGORIES } from './labels';
import { TicketBadge } from './TicketBadge';

export const metadata: Metadata = { title: 'Help & support' };

const VIEWS = [
  { key: 'open', label: 'Open' },
  { key: 'closed', label: 'Closed' },
  { key: 'all', label: 'All' },
] as const;

const USER_ID = /^usr_[1-9]\d{0,14}$/;

export default async function SupportPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await getMe();
  if (!can(me, 'support.view')) return <Forbidden what="help & support" />;
  const sp = await searchParams;
  const statusParam = param(sp, 'status');
  const view = VIEWS.some((v) => v.key === statusParam) ? statusParam : 'open';
  const q = param(sp, 'q');
  const category = param(sp, 'category') in CATEGORIES ? (param(sp, 'category') as SupportCategory) : '';
  const waiting = view === 'open' && param(sp, 'waiting') === 'true' ? 'true' : '';
  const user = USER_ID.test(param(sp, 'user')) ? param(sp, 'user') : '';
  const page = param(sp, 'page');

  const [data, open] = await Promise.all([
    get<Page<Ticket>>('/support/tickets', { status: view, q, category, waiting, user, page, limit: 25 }),
    view === 'open' ? null : get<Page<Ticket>>('/support/tickets', { status: 'open', user, limit: 1 }).then((p) => p.total),
  ]);
  const keep: Record<string, string> = { status: view === 'open' ? '' : view, q, category, waiting, user };
  const filtered = !!(q || category || waiting || user);
  const tabHref = (status: string) => hrefWith('/support', {}, { status: status === 'open' ? null : status, user: user || null });

  return (
    <>
      <PageHeader
        title="Help & support"
        subtitle={
          view === 'open'
            ? 'Tickets users and hosts opened in the app. Waiting ones first, the longest wait at the top.'
            : `${fmtNumber(data.total)} ${data.total === 1 ? 'ticket' : 'tickets'}`
        }
      />

      <Card bodyClassName="">
        <div className="px-4 pt-2">
          <LinkTabs
            tabs={VIEWS.map((v) => ({
              href: tabHref(v.key),
              label: v.label,
              active: v.key === view,
              count: v.key === 'open' ? (view === 'open' ? (waiting ? undefined : data.total) : (open ?? undefined)) : undefined,
            }))}
          />
        </div>

        <form method="get" className="flex flex-wrap items-end gap-3 border-b border-gray-100 p-4" role="search">
          {view !== 'open' && <input type="hidden" name="status" value={view} />}
          {user && <input type="hidden" name="user" value={user} />}
          <div className="min-w-56 flex-1">
            <label htmlFor="q" className="label">
              Search
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-gray-400" aria-hidden />
              <input id="q" name="q" defaultValue={q} placeholder="tkt_ id, subject, or the user's name, phone or usr_ id" className="input pl-9" maxLength={80} />
            </div>
          </div>
          <div>
            <label htmlFor="category" className="label">
              Topic
            </label>
            <select id="category" name="category" defaultValue={category} className="input">
              <option value="">Any</option>
              {Object.entries(CATEGORIES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          {view === 'open' && (
            <div>
              <label htmlFor="waiting" className="label">
                Show
              </label>
              <select id="waiting" name="waiting" defaultValue={waiting} className="input">
                <option value="">All open</option>
                <option value="true">Waiting for a reply</option>
              </select>
            </div>
          )}
          <button type="submit" className="btn btn-primary">
            Apply
          </button>
          {filtered && (
            <Link href={view === 'open' ? '/support' : `/support?status=${view}`} className="btn btn-secondary">
              Clear
            </Link>
          )}
        </form>

        {user && (
          <div className="flex items-center gap-2 border-b border-gray-100 px-4 py-2.5 text-sm text-gray-600">
            Only from <span className="font-mono text-xs">{user}</span>
            <Link href={hrefWith('/support', keep, { user: null })} className="inline-flex items-center rounded-md p-1 text-gray-500 hover:bg-gray-100" aria-label="Show tickets from everyone">
              <X className="size-4" aria-hidden />
            </Link>
          </div>
        )}

        {data.items.length === 0 ? (
          <EmptyState
            title={view === 'open' && !filtered ? 'No open tickets' : 'Nothing found'}
            hint={view === 'open' && !filtered ? 'When a user or host writes to Help & Support in the app, the ticket shows up here.' : undefined}
          />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>From</th>
                  <th>Last message</th>
                  <th>Updated</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((t) => (
                  <tr key={t.id} className="row-link">
                    <td>
                      <Link href={`/support/${t.id}`} className="block min-w-0">
                        <span className="flex items-center gap-2">
                          <span className="block max-w-72 truncate font-medium text-gray-900">{t.subject}</span>
                          {t.unreadCount > 0 && <Badge tone="serious">{t.unreadCount} new</Badge>}
                        </span>
                        <span className="mt-0.5 block text-xs text-gray-500">
                          {t.id} · {CATEGORIES[t.category]}
                        </span>
                      </Link>
                    </td>
                    <td>
                      <span className="block text-gray-800">{t.user.displayName || t.user.id}</span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        {t.user.isHost && <Badge tone="good">Host</Badge>}
                        {t.user.status && t.user.status !== 'active' && <UserStatusBadge status={t.user.status} />}
                      </span>
                    </td>
                    <td className="max-w-80">
                      {t.lastMessage ? (
                        <span className="block truncate text-gray-600">
                          <span className="font-medium text-gray-500">{t.lastMessage.sender === 'admin' ? 'Team: ' : 'User: '}</span>
                          {t.lastMessage.text}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="whitespace-nowrap text-gray-600">
                      {fmtDateTime(t.lastMessageAt)}
                      {t.status === 'open' && <span className="block text-xs text-gray-500">{relativeTime(t.lastMessageAt)}</span>}
                    </td>
                    <td>
                      <TicketBadge t={t} />
                      {t.status === 'closed' && (
                        <span className="mt-0.5 block text-xs text-gray-500">by {t.closedBy === 'user' ? 'the user' : (t.closedByAdmin?.name ?? 'the team')}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination base="/support" params={keep} page={data.page} pages={data.pages} total={data.total} limit={data.limit} />
      </Card>
    </>
  );
}
