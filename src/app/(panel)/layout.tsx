import { LogOut } from 'lucide-react';
import { get, getMe } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtDateTime } from '@/lib/format';
import { Sidebar, type NavItem } from '@/components/Sidebar';
import type { HostQueueItem, Page } from '@/lib/types';
import { logout } from './actions';

// Every page in here needs a logged-in admin; getMe sends anyone else to /login.
export const dynamic = 'force-dynamic';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const me = await getMe();
  const pendingKyc = can(me, 'hosts.view')
    ? (await get<Page<HostQueueItem>>('/hosts', { verification: 'pending', limit: 1 })).total
    : 0;

  const all: (NavItem & { show: boolean })[] = [
    { show: can(me, 'dashboard.view'), href: '/', label: 'Dashboard', icon: 'dashboard' },
    { show: can(me, 'users.view'), href: '/users', label: 'Users', icon: 'users' },
    { show: can(me, 'hosts.view'), href: '/hosts', label: 'Hosts & KYC', icon: 'hosts', badge: pendingKyc },
    { show: can(me, 'audit.view'), href: '/audit', label: 'Audit log', icon: 'audit' },
    { show: true, href: '/account', label: 'My account', icon: 'account' },
  ];
  const items: NavItem[] = all.filter((x) => x.show).map(({ show: _show, ...item }) => item);

  return (
    <div className="lg:flex">
      <Sidebar items={items} admin={{ name: me.admin.name, roleLabel: me.admin.roleLabel }} />
      <div className="min-w-0 flex-1">
        <header className="hidden h-14 items-center justify-end gap-4 border-b border-gray-200 bg-white px-8 text-sm lg:flex">
          <span className="text-gray-500">Session ends {fmtDateTime(me.session.expiresAt)}</span>
          <form action={logout}>
            <button type="submit" className="btn btn-secondary py-1.5">
              <LogOut className="size-4" aria-hidden />
              Log out
            </button>
          </form>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
