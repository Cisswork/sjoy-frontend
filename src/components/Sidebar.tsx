'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { BadgeCheck, LayoutDashboard, Menu, ScrollText, UserCog, Users, X } from 'lucide-react';

const ICONS = {
  dashboard: LayoutDashboard,
  users: Users,
  hosts: BadgeCheck,
  audit: ScrollText,
  account: UserCog,
};

export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; badge?: number };

function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar({ items, admin }: { items: NavItem[]; admin: { name: string; roleLabel: string } }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="flex flex-col gap-0.5 p-3" aria-label="Main">
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            aria-current={active ? 'page' : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
              active ? 'bg-brand-50 text-brand-700' : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
            }`}
          >
            <Icon className="size-4.5 shrink-0" aria-hidden />
            <span className="flex-1">{item.label}</span>
            {!!item.badge && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900 tabular-nums">
                {item.badge}
                <span className="sr-only"> waiting</span>
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  const brand = (
    <div className="flex h-14 items-center gap-2 border-b border-gray-200 px-5">
      <span className="flex size-7 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">S</span>
      <span className="font-semibold text-gray-900">SJoy Admin</span>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-gray-200 bg-white px-4 lg:hidden">
        <span className="font-semibold text-gray-900">SJoy Admin</span>
        <button type="button" className="btn btn-secondary px-2.5" onClick={() => setOpen(true)} aria-label="Open menu">
          <Menu className="size-5" aria-hidden />
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 bg-white shadow-xl">
            <div className="flex items-center justify-between pr-3">
              {brand}
              <button type="button" className="btn px-2" onClick={() => setOpen(false)} aria-label="Close menu">
                <X className="size-5" aria-hidden />
              </button>
            </div>
            {nav}
          </div>
        </div>
      )}
      {/* Desktop */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-gray-200 bg-white lg:flex">
        {brand}
        <div className="flex-1 overflow-y-auto">{nav}</div>
        <div className="border-t border-gray-200 px-5 py-4 text-sm">
          <p className="truncate font-medium text-gray-900">{admin.name}</p>
          <p className="text-gray-500">{admin.roleLabel}</p>
        </div>
      </aside>
    </>
  );
}
