import type { Metadata } from 'next';
import Link from 'next/link';
import { get, getMe } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtDateTime } from '@/lib/format';
import { ROLE_INFO, ROLES } from '@/lib/roles';
import type { AdminAccount } from '@/lib/types';
import { Avatar, Badge, Card, PageHeader } from '@/components/ui';
import { Forbidden } from '@/components/Forbidden';
import { AddAdmin, AdminRowActions } from './AdminControls';

export const metadata: Metadata = { title: 'Admins' };

function AccountState({ a }: { a: AdminAccount }) {
  if (a.status === 'disabled') return <Badge tone="neutral">Disabled</Badge>;
  if (a.lockedUntil) return <Badge tone="warning">Locked until {fmtDateTime(a.lockedUntil)}</Badge>;
  return <Badge tone="good">Active</Badge>;
}

export default async function AdminsPage() {
  const me = await getMe();
  if (!can(me, 'admins.manage')) return <Forbidden what="admin accounts" />;
  const { items } = await get<{ items: AdminAccount[] }>('/admins');
  const active = items.filter((a) => a.status === 'active').length;

  return (
    <>
      <PageHeader title="Admins" subtitle={`${active} active of ${items.length}. Who can log in to this panel, and what each may do.`} actions={<AddAdmin />} />

      <Card bodyClassName="">
        <div className="relative overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th>Admin</th>
                <th>Role</th>
                <th>Account</th>
                <th>Last login</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id} className={a.status === 'disabled' ? 'text-gray-500' : ''}>
                  <td>
                    <span className="flex items-center gap-3">
                      <Avatar name={a.name} />
                      <span className="min-w-0 max-w-60">
                        <span className="block truncate font-medium text-gray-900">
                          {a.name}
                          {a.id === me.admin.id && <span className="ml-2 text-xs font-normal text-gray-500">(you)</span>}
                        </span>
                        <span className="block truncate text-xs text-gray-500">{a.email}</span>
                      </span>
                    </span>
                  </td>
                  <td>
                    <Badge tone={a.role === 'super_admin' ? 'info' : 'neutral'}>{a.roleLabel}</Badge>
                  </td>
                  <td>
                    <AccountState a={a} />
                  </td>
                  <td className="whitespace-nowrap text-gray-600">{a.lastLoginAt ? fmtDateTime(a.lastLoginAt) : 'Never'}</td>
                  <td>
                    {a.id === me.admin.id ? (
                      <Link href="/account" className="block text-right text-xs font-semibold text-brand-700 hover:underline">
                        My account
                      </Link>
                    ) : (
                      <AdminRowActions admin={a} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="What each role can do" className="mt-5">
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          {ROLES.map((r) => (
            <div key={r}>
              <dt className="font-semibold text-gray-900">{ROLE_INFO[r].label}</dt>
              <dd className="mt-0.5 text-gray-600">{ROLE_INFO[r].text}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </>
  );
}
