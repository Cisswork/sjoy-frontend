import { Clock, Search } from 'lucide-react';
import { getMe, request, type Query } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtDateTime } from '@/lib/format';
import { Sidebar, type NavItem } from '@/components/Sidebar';
import { UserMenu } from '@/components/UserMenu';
import type { Page } from '@/lib/types';

// Every page in here needs a logged-in admin; getMe sends anyone else to /login.
export const dynamic = 'force-dynamic';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const me = await getMe();
  // Waiting work for the menu badges. A failed count shows no badge instead of breaking every page.
  const count = async (path: string, query: Query) => {
    const r = await request<Page<unknown>>('GET', path, { query });
    return r.ok ? r.data.total : 0;
  };
  const [pendingKyc, pendingPayouts, openReports, waitingTickets] = await Promise.all([
    can(me, 'hosts.view') ? count('/hosts', { verification: 'pending', limit: 1 }) : 0,
    can(me, 'payouts.view') ? count('/payouts', { status: 'pending', limit: 1 }) : 0,
    can(me, 'reports.view') ? count('/reports', { status: 'open', limit: 1 }) : 0,
    can(me, 'support.view') ? count('/support/tickets', { status: 'open', waiting: 'true', limit: 1 }) : 0,
  ]);

  const all: (NavItem & { show: boolean })[] = [
    { show: can(me, 'dashboard.view'), section: 'Overview', href: '/', label: 'Dashboard', icon: 'dashboard' },
    { show: can(me, 'live.view'), section: 'Overview', href: '/live', label: 'Live now', icon: 'live' },
    { show: can(me, 'users.view'), section: 'Manage', href: '/users', label: 'Users', icon: 'users' },
    { show: can(me, 'hosts.view'), section: 'Manage', href: '/hosts', label: 'Hosts & KYC', icon: 'hosts', badge: pendingKyc },
    { show: can(me, 'reports.view'), section: 'Manage', href: '/reports', label: 'Reports', icon: 'reports', badge: openReports },
    { show: can(me, 'support.view'), section: 'Manage', href: '/support', label: 'Help & support', icon: 'support', badge: waitingTickets },
    { show: can(me, 'notifications.send'), section: 'Manage', href: '/notifications', label: 'Notifications', icon: 'notifications' },
    { show: can(me, 'payouts.view'), section: 'Money', href: '/payouts', label: 'Payouts', icon: 'payouts', badge: pendingPayouts },
    { show: can(me, 'payments.view'), section: 'Money', href: '/payments', label: 'Payments', icon: 'payments' },
    { show: can(me, 'settings.view'), section: 'System', href: '/settings', label: 'Prices & settings', icon: 'settings' },
    { show: can(me, 'legal.view'), section: 'System', href: '/legal', label: 'Legal pages', icon: 'legal' },
    { show: can(me, 'admins.manage'), section: 'System', href: '/admins', label: 'Admins', icon: 'admins' },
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
