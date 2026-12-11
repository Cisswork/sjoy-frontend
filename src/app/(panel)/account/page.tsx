import type { Metadata } from 'next';
import { LogOut } from 'lucide-react';
import { getMe } from '@/lib/api';
import { fmtDateTime } from '@/lib/format';
import { Card, Details, PageHeader } from '@/components/ui';
import { logout } from '../actions';
import { PasswordForm } from './PasswordForm';

export const metadata: Metadata = { title: 'My account' };

const PERMISSION_TEXT: Record<string, string> = {
  'dashboard.view': 'See the dashboard',
  'users.view': 'See users, their coins, calls, payments and reports',
  'users.status': 'Suspend, block and reactivate users',
  'hosts.view': 'See host applications',
  'hosts.review': 'Approve and reject host applications',
  'kyc.documents': 'Open ID documents',
  'audit.view': 'See the audit log',
};

export default async function AccountPage() {
  const me = await getMe();
  const a = me.admin;
  return (
    <>
      <PageHeader title="My account" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="Profile">
          <Details
            items={[
              ['Name', a.name],
              ['Email', a.email],
              ['Role', a.roleLabel],
              ['Admin id', <span key="i" className="font-mono text-xs">{a.id}</span>],
              ['This login', `${fmtDateTime(a.lastLoginAt)}`],
              ['Session ends', `${fmtDateTime(me.session.expiresAt)}, or after ${me.session.idleMinutes / 60} h idle`],
            ]}
          />
          <h3 className="mt-6 mb-2 text-sm font-semibold text-gray-900">What your role can do</h3>
          <ul className="list-inside list-disc space-y-1 text-sm text-gray-700">
            {me.permissions.map((p) => (
              <li key={p}>{PERMISSION_TEXT[p] ?? p}</li>
            ))}
          </ul>
          <form action={logout} className="mt-6">
            <button type="submit" className="btn btn-secondary">
              <LogOut className="size-4" aria-hidden />
              Log out
            </button>
          </form>
        </Card>
        <Card title="Change password">
          <PasswordForm />
        </Card>
      </div>
    </>
  );
}
