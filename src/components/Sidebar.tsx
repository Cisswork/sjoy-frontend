'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Activity,
  BadgeCheck,
  Bell,
  FileText,
  Flag,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  ReceiptIndianRupee,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  UserCog,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import mark from '@/assets/sjoy-mark.png';
import { logout } from '@/app/(panel)/actions';

const ICONS = {
  dashboard: LayoutDashboard,
  users: Users,
  hosts: BadgeCheck,
  reports: Flag,
  support: LifeBuoy,
  notifications: Bell,
  live: Activity,
  payouts: Wallet,
  payments: ReceiptIndianRupee,
  settings: SlidersHorizontal,
  legal: FileText,
  admins: ShieldCheck,
  audit: ScrollText,
  account: UserCog,
};

export type NavSection = 'Overview' | 'Manage' | 'Money' | 'System';
export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; section: NavSection; badge?: number };

const SECTIONS: NavSection[] = ['Overview', 'Manage', 'Money', 'System'];

function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link href="/" onClick={onNavigate} className="flex items-center gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-white/40">
      <Image src={mark} alt="" width={38} height={38} unoptimized priority className="rounded-[11px] shadow-lg shadow-fuchsia-500/25" />
      <span className="leading-tight">
        <span className="block text-[15px] font-bold tracking-tight text-white">SJoy</span>
        <span className="block text-[11px] font-medium text-white/50">Admin panel</span>
      </span>
    </Link>
  );
}

function SidebarBody({
  items,
  admin,
  pathname,
  onNavigate,
}: {
  items: NavItem[];
  admin: { name: string; roleLabel: string };
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-gradient-to-b from-night-800 via-night-900 to-night-950">
      {/* Soft brand glow behind the logo */}
      <div aria-hidden className="pointer-events-none absolute -top-24 -left-20 size-64 rounded-full bg-fuchsia-600/25 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute top-40 -right-24 size-56 rounded-full bg-violet-600/20 blur-3xl" />

      <div className="relative flex h-16 items-center px-5">
        <Brand onNavigate={onNavigate} />
      </div>

      <nav className="relative flex-1 overflow-y-auto px-3 py-4" aria-label="Main">
        {SECTIONS.map((section) => {
          const list = items.filter((i) => i.section === section);
          if (!list.length) return null;
          return (
            <div key={section} className="mb-5">
              <p className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-white/35 uppercase">{section}</p>
              <ul className="space-y-1">
                {list.map((item) => {
                  const Icon = ICONS[item.icon];
                  const active = isActive(pathname, item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={active ? 'page' : undefined}
                        className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                          active ? 'gradient-brand text-white shadow-lg shadow-fuchsia-950/40' : 'text-white/65 hover:bg-white/[0.06] hover:text-white'
                        }`}
                      >
                        <Icon className={`size-[18px] shrink-0 ${active ? '' : 'text-white/50 group-hover:text-white/80'}`} aria-hidden />
                        <span className="flex-1">{item.label}</span>
                        {!!item.badge && (
                          <span
                            className={`min-w-6 rounded-full px-2 py-0.5 text-center text-[11px] font-bold tabular-nums ${
                              active ? 'bg-white/25 text-white' : 'bg-accent-600 text-white'
                            }`}
                          >
                            {item.badge}
                            <span className="sr-only"> waiting</span>
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="relative m-3 flex items-center gap-3 rounded-2xl bg-white/[0.06] p-3 ring-1 ring-white/10">
        <span className="gradient-brand flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white" aria-hidden>
          {(admin.name.trim()[0] ?? '?').toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white">{admin.name}</p>
          <p className="truncate text-xs text-white/50">{admin.roleLabel}</p>
        </div>
        <form action={logout}>
          <button
            type="submit"
            title="Log out"
            className="rounded-lg p-2 text-white/60 transition hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
          >
            <LogOut className="size-4" aria-hidden />
            <span className="sr-only">Log out</span>
          </button>
        </form>
      </div>
    </div>
  );
}

export function Sidebar({ items, admin }: { items: NavItem[]; admin: { name: string; roleLabel: string } }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between bg-night-900 px-4 lg:hidden">
        <Brand />
        <button
          type="button"
          className="rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
        >
          <Menu className="size-5" aria-hidden />
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-night-950/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 shadow-2xl">
            <SidebarBody items={items} admin={admin} pathname={pathname} onNavigate={() => setOpen(false)} />
            <button
              type="button"
              className="absolute top-4 right-3 rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
        </div>
      )}
      {/* Desktop */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">
        <SidebarBody items={items} admin={admin} pathname={pathname} />
      </aside>
    </>
  );
}
