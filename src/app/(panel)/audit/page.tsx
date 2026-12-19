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
  'user.vip': 'Turned VIP on / off',
  'host.approve': 'Approved host',
  'host.reject': 'Rejected host',
  'kyc.document_view': 'Viewed ID document',
  'auth.login': 'Logged in',
  'auth.logout': 'Logged out',
  'auth.password_change': 'Changed own password',
  'admin.create': 'Added admin',
  'admin.update': 'Changed admin name / role',
  'admin.password_reset': 'Reset admin password',
  'admin.status': 'Enabled/disabled admin',
  'payout.paid': 'Marked payout paid',
  'payout.reject': 'Rejected payout',
  'payout.details_view': 'Viewed payout bank / UPI details',
  'settings.update': 'Changed prices / settings',
  'package.create': 'Added coin package',
  'package.update': 'Changed coin package',
  'gift.create': 'Added gift',
  'gift.update': 'Changed gift',
  'report.review': 'Closed report',
  'report.chat_view': 'Read reported chat',
  'call.end': 'Ended call',
  'room.end': 'Ended voice room',
  'room.entry': 'Made room free / paid',
  'coins.adjust': 'Added / removed coins',
  'page.update': 'Changed legal page',
  'support.close': 'Closed support ticket',
  'support.reopen': 'Reopened support ticket',
  'notification.send': 'Sent notification',
};

const OUTCOMES: Record<string, string> = { dismissed: 'Dismissed', warned: 'Warned', suspended: 'Suspended', blocked: 'Blocked' };

type D = Record<string, unknown> & { before?: Record<string, unknown>; after?: Record<string, unknown> };

const show = (v: unknown) => (v === null || v === undefined ? 'none' : Array.isArray(v) ? v.join(', ') : String(v));

// "price 99 → 109" for each field that changed.
function Changes({ d }: { d: D }) {
  const after = d.after ?? {};
  const keys = Object.keys(after);
  if (!keys.length) return <>—</>;
  return (
    <ul className="space-y-0.5">
      {keys.map((k) => (
        <li key={k}>
          <span className="text-gray-500">{k}</span>{' '}
          {d.before && k in d.before && <>{show(d.before[k])} → </>}
          <strong className="font-medium text-gray-900">{show(after[k])}</strong>
        </li>
      ))}
    </ul>
  );
}

function summary(e: AuditEntry) {
  const d = (e.details ?? {}) as D;
  const reason = typeof d.reason === 'string' ? d.reason : null;
  // Actions run from the server shell have no admin.
  const viaServer = e.admin ? '' : ' (server)';
  switch (e.action) {
    case 'payout.paid':
      return (
        <>
          {show(d.coins)} coins as <strong className="font-medium text-gray-900">₹{show(d.amountInr)}</strong>, ref {show(d.reference)}
          {typeof d.note === 'string' && <span className="block text-gray-600">“{d.note}”</span>}
        </>
      );
    case 'payout.reject':
      return (
        <>
          {show(d.coins)} coins
          {reason && <span className="block text-gray-600">“{reason}”</span>}
        </>
      );
    case 'payout.details_view':
      return `Payout of ${show(d.host)}`;
    case 'settings.update':
    case 'package.create':
    case 'package.update':
    case 'gift.create':
    case 'gift.update':
    case 'admin.update':
      return <Changes d={d} />;
    case 'admin.password_reset':
      return `New password${viaServer}`;
    case 'user.status':
    case 'admin.status':
      return (
        <>
          {show(d.before?.status)} → <strong className="font-medium text-gray-900">{show(d.after?.status)}</strong>
          {viaServer}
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
      return `${String(d.email ?? '')} as ${String(d.role ?? '')}${viaServer}`;
    case 'report.review':
      return (
        <>
          <strong className="font-medium text-gray-900">{OUTCOMES[String(d.outcome)] ?? show(d.outcome)}</strong>
          {typeof d.subject === 'string' && <> · {d.subject}</>}
          {d.statusChanged === true && ' · account status changed'}
          {typeof d.closedWith === 'string' && <> · closed with {d.closedWith}</>}
          {typeof d.message === 'string' && <span className="block text-gray-600">Warning: “{d.message}”</span>}
          {typeof d.note === 'string' && <span className="block text-gray-600">“{d.note}”</span>}
        </>
      );
    case 'report.chat_view':
      return `${show(d.messages)} messages of ${show(d.conversation)}`;
    case 'call.end':
      return (
        <>
          {show(d.caller)} → {show(d.callee)}, was {show(d.was)}, {show(d.coinsCharged)} coins charged
          {reason && <span className="block text-gray-600">“{reason}”</span>}
        </>
      );
    case 'room.end':
      return (
        <>
          “{show(d.name)}” by {show(d.host)}, {show(d.listeners)} listening
          {reason && <span className="block text-gray-600">“{reason}”</span>}
        </>
      );
    case 'user.vip':
      return (
        <>
          <strong className="font-medium text-gray-900">{d.action === 'activate' ? `+${show(d.days)} days` : 'Ended'}</strong>, VIP until{' '}
          {typeof d.before?.vipExpiresAt === 'string' ? fmtDateTime(d.before.vipExpiresAt) : 'none'} →{' '}
          {typeof d.after?.vipExpiresAt === 'string' ? fmtDateTime(d.after.vipExpiresAt) : 'none'}
          {reason && <span className="block text-gray-600">“{reason}”</span>}
        </>
      );
    case 'room.entry':
      return (
        <>
          “{show(d.name)}” by {show(d.host)} →{' '}
          <strong className="font-medium text-gray-900">{d.isPaid ? `Paid (${show(d.entryFee)} coins)` : 'Free'}</strong>
        </>
      );
    case 'coins.adjust':
      return (
        <>
          <strong className="font-medium text-gray-900">
            {d.direction === 'credit' ? '+' : '−'}
            {show(d.coins)} coins
          </strong>{' '}
          ({d.kind === 'refund' ? 'refund' : 'correction'}), balance {show(d.before?.coinBalance)} → {show(d.after?.coinBalance)}
          {reason && <span className="block text-gray-600">“{reason}”</span>}
        </>
      );
    case 'page.update':
      return (
        <>
          {show(d.page)}
          {d.newVersion === true ? (
            <>
              {' '}
              · <strong className="font-medium text-gray-900">new version {show(d.after?.version)}</strong> (everyone accepts again)
            </>
          ) : (
            ` · version ${show(d.after?.version)} kept`
          )}
          <span className="block text-gray-600">
            {show(d.before?.length)} → {show(d.after?.length)} characters
            {d.before?.title !== d.after?.title && <>, title “{show(d.after?.title)}”</>}
          </span>
        </>
      );
    case 'support.close':
    case 'support.reopen':
      return (
        <>
          “{show(d.subject)}” from {show(d.user)}
        </>
      );
    case 'notification.send':
      return (
        <>
          “{show(d.title)}” to{' '}
          {d.audience === 'chosen'
            ? `${show(d.recipients)} chosen ${d.recipients === 1 ? 'account' : 'accounts'}`
            : `${d.audience === 'hosts' ? 'all hosts' : d.audience === 'users' ? 'all users' : 'everyone'} (${show(d.recipients)})`}
        </>
      );
    default:
      return e.details ? JSON.stringify(e.details) : '—';
  }
}

function Target({ e }: { e: AuditEntry }) {
  const page = e.targetType === 'page' ? String(e.details?.page ?? '') : '';
  if (page) {
    return (
      <Link href={`/legal/${encodeURIComponent(page)}`} className="font-mono text-xs text-brand-700 hover:underline">
        {page}
      </Link>
    );
  }
  if (!e.targetId) return <>—</>;
  const href =
    e.targetType === 'user'
      ? e.action.startsWith('host.')
        ? `/hosts/${e.targetId}`
        : `/users/${e.targetId}`
      : e.targetType === 'payout'
        ? `/payouts/${e.targetId}`
        : e.targetType === 'package'
          ? '/settings?tab=packages'
          : e.targetType === 'gift'
            ? '/settings?tab=gifts'
            : e.targetType === 'report'
              ? `/reports/${e.targetId}`
              : e.targetType === 'ticket'
                ? `/support/${e.targetId}`
                : e.targetType === 'broadcast'
                  ? `/notifications/${e.targetId}`
                  : null;
  if (href) {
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
          <input id="target" name="target" defaultValue={target} placeholder="usr_12, rpt_3, call_7…" className="input" />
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
          <div className="relative overflow-x-auto">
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
