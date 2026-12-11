import type { Metadata } from 'next';
import Link from 'next/link';
import { get, getMe } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtDateTime, fmtNumber, param } from '@/lib/format';
import type { AuditEntry, Page } from '@/lib/types';
import { Card, EmptyState, PageHeader, Pagination } from '@/components/ui';
import { Forbidden } from '@/components/Forbidden';

export const metadata: Metadata = { title: 'Audit log' };

const ACTIONS: Record<string, string> = {
  'user.status': 'Changed account status',
  'host.approve': 'Approved host',
  'host.reject': 'Rejected host',
  'kyc.document_view': 'Viewed ID document',
  'auth.login': 'Logged in',
  'auth.logout': 'Logged out',
  'auth.password_change': 'Changed own password',
  'admin.create': 'Created admin (server)',
  'admin.password_reset': 'Reset admin password (server)',
  'admin.status': 'Enabled/disabled admin (server)',
};

type D = Record<string, unknown> & { before?: { status?: string }; after?: { status?: string } };

function summary(e: AuditEntry) {
  const d = (e.details ?? {}) as D;
  const reason = typeof d.reason === 'string' ? d.reason : null;
  switch (e.action) {
    case 'user.status':
    case 'admin.status':
      return (
        <>
          {d.before?.status} → <strong className="font-medium text-gray-900">{d.after?.status}</strong>
          {reason && <span className="block text-gray-600">“{reason}”</span>}
        </>
      );
    case 'host.approve':
    case 'host.reject':
      return (
        <>
          Application {String(d.application ?? '')}
          {reason && <span className="block text-gray-600">“{reason}”</span>}
        </>
      );
    case 'kyc.document_view':
      return `${String(d.document ?? '')} of ${String(d.user ?? '')}`;
    case 'admin.create':
      return `${String(d.email ?? '')} as ${String(d.role ?? '')}`;
    default:
      return e.details ? JSON.stringify(e.details) : '—';
  }
}

function Target({ e }: { e: AuditEntry }) {
  if (!e.targetId) return <>—</>;
  if (e.targetType === 'user') {
    const href = e.action.startsWith('host.') ? `/hosts/${e.targetId}` : `/users/${e.targetId}`;
    return (
      <Link href={href} className="font-mono text-xs text-brand-700 hover:underline">
        {e.targetId}
      </Link>
    );
  }
  return <span className="font-mono text-xs text-gray-600">{e.targetId}</span>;
}

export default async function AuditPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await getMe();
  if (!can(me, 'audit.view')) return <Forbidden what="the audit log" />;
  const sp = await searchParams;
  const action = param(sp, 'action');
  const target = param(sp, 'target').trim();
  const admin = param(sp, 'admin').trim();
  const data = await get<Page<AuditEntry>>('/audit-logs', {
    action: action in ACTIONS ? action : '',
    target,
    admin,
    page: param(sp, 'page'),
    limit: 50,
  });
  const filtered = !!(action || target || admin);

  return (
    <>
      <PageHeader title="Audit log" subtitle={`Every admin action, newest first · ${fmtNumber(data.total)} ${filtered ? 'matching' : 'entries'}`} />

      <form method="get" className="mb-4 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="action" className="label">
            Action
          </label>
          <select id="action" name="action" defaultValue={action} className="input">
            <option value="">Any</option>
            {Object.entries(ACTIONS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="target" className="label">
            Changed item
          </label>
          <input id="target" name="target" defaultValue={target} placeholder="usr_12 or kyc_3" className="input" />
        </div>
        <div>
          <label htmlFor="admin" className="label">
            By admin
          </label>
          <input id="admin" name="admin" defaultValue={admin} placeholder="adm_1" className="input" />
        </div>
        <button type="submit" className="btn btn-primary">
          Apply
        </button>
        {filtered && (
          <Link href="/audit" className="btn btn-secondary">
            Clear
          </Link>
        )}
      </form>

      <Card bodyClassName="">
        {data.items.length === 0 ? (
          <EmptyState title="Nothing logged" hint={filtered ? 'Try other filters.' : undefined} />
        ) : (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Who</th>
                  <th>Action</th>
                  <th>Item</th>
                  <th>Details</th>
                  <th>IP</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((e) => (
                  <tr key={e.id}>
                    <td className="whitespace-nowrap text-gray-600">{fmtDateTime(e.createdAt)}</td>
                    <td>
                      {e.admin ? (
                        <>
                          <span className="block font-medium text-gray-900">{e.admin.name}</span>
                          <span className="block text-xs text-gray-500">{e.admin.email}</span>
                        </>
                      ) : (
                        <span className="text-gray-600">Server CLI</span>
                      )}
                    </td>
                    <td>{ACTIONS[e.action] ?? e.action}</td>
                    <td>
                      <Target e={e} />
                    </td>
                    <td className="max-w-sm text-sm text-gray-700">{summary(e)}</td>
                    <td className="font-mono text-xs text-gray-500">{e.ip}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination base="/audit" params={{ action, target, admin }} page={data.page} pages={data.pages} total={data.total} limit={data.limit} />
      </Card>
    </>
  );
}
