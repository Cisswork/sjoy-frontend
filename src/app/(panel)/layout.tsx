import { Clock, Search } from 'lucide-react';
import { get, getMe } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtDateTime } from '@/lib/format';
import { Sidebar, type NavItem } from '@/components/Sidebar';
import { UserMenu } from '@/components/UserMenu';
import type { HostQueueItem, Page } from '@/lib/types';

// Every page in here needs a logged-in admin; getMe sends anyone else to /login.
export const dynamic = 'force-dynamic';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const me = await getMe();
  const pendingKyc = can(me, 'hosts.view')
    ? (await get<Page<HostQueueItem>>('/hosts', { verification: 'pending', limit: 1 })).total
    : 0;

  const all: (NavItem & { show: boolean })[] = [
    { show: can(me, 'dashboard.view'), section: 'Overview', href: '/', label: 'Dashboard', icon: 'dashboard' },
    { show: can(me, 'users.view'), section: 'Manage', href: '/users', label: 'Users', icon: 'users' },
    { show: can(me, 'hosts.view'), section: 'Manage', href: '/hosts', label: 'Hosts & KYC', icon: 'hosts', badge: pendingKyc },
    { show: can(me, 'audit.view'), section: 'System', href: '/audit', label: 'Audit log', icon: 'audit' },
    { show: true, section: 'System', href: '/account', label: 'My account', icon: 'account' },
  ];
  const items: NavItem[] = all.filter((x) => x.show).map(({ show: _show, ...item }) => item);

  return (
    <div className="lg:flex">
      <Sidebar items={items} admin={{ name: me.admin.name, roleLabel: me.admin.roleLabel }} />
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 hidden h-16 items-center gap-4 border-b border-gray-200/70 bg-white/80 px-8 backdrop-blur-md lg:flex">
          {can(me, 'users.view') && (
            <form action="/users" role="search" className="relative w-full max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-gray-400" aria-hidden />
              <input
                type="search"
                name="q"
                aria-label="Search users"
                placeholder="Search users by name, phone or usr_ id"
                className="input rounded-full bg-gray-50/80 py-2 pl-10 shadow-none"
              />
            </form>
          )}
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full bg-gray-50 px-3 py-1.5 text-xs text-gray-500 ring-1 ring-gray-200 xl:inline-flex">
              <Clock className="size-3.5" aria-hidden />
              Session ends {fmtDateTime(me.session.expiresAt)}
            </span>
            <UserMenu name={me.admin.name} email={me.admin.email} roleLabel={me.admin.roleLabel} />
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
