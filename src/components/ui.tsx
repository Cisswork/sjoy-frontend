import Link from 'next/link';
import { ChevronLeft, Inbox } from 'lucide-react';
import type { Availability, HostVerification, OrderItem, PayoutStatus, ReportOutcome, UserStatus } from '@/lib/types';

export function PageHeader({
  title,
  subtitle,
  back,
  actions,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  back?: { href: string; label: string };
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-7">
      {back && (
        <Link href={back.href} className="mb-3 inline-flex items-center gap-1 rounded-lg py-0.5 pr-2 text-sm font-medium text-gray-500 hover:text-brand-700">
          <ChevronLeft className="size-4" aria-hidden />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-[28px]">{title}</h1>
          {subtitle && <div className="mt-1 text-sm text-gray-500">{subtitle}</div>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function Card({
  title,
  actions,
  children,
  className = '',
  bodyClassName = 'p-5',
}: {
  title?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-4 sm:px-6">
          {title && <h2 className="text-[15px] font-semibold text-gray-900">{title}</h2>}
          {actions}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

type Tone = 'good' | 'warning' | 'serious' | 'critical' | 'neutral' | 'info' | 'vip';

const TONES: Record<Tone, { bg: string; dot: string }> = {
  good: { bg: 'bg-green-50 ring-green-600/20', dot: 'var(--status-good)' },
  warning: { bg: 'bg-amber-50 ring-amber-600/25', dot: 'var(--status-warning)' },
  serious: { bg: 'bg-orange-50 ring-orange-600/20', dot: 'var(--status-serious)' },
  critical: { bg: 'bg-red-50 ring-red-600/20', dot: 'var(--status-critical)' },
  neutral: { bg: 'bg-gray-50 ring-gray-500/20', dot: '#9ca3af' },
  info: { bg: 'bg-brand-50 ring-brand-600/20', dot: 'var(--series-1)' },
  vip: { bg: 'bg-pink-50 ring-pink-600/20', dot: 'var(--series-2)' },
};

// A label with a colored dot. The text always says the state; the color only supports it.
export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: React.ReactNode }) {
  const t = TONES[tone];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-gray-800 ring-1 ring-inset ${t.bg}`}>
      <span className="size-1.5 shrink-0 rounded-full" style={{ background: t.dot }} aria-hidden />
      {children}
    </span>
  );
}

const USER_STATUS: Record<UserStatus, [Tone, string]> = {
  active: ['good', 'Active'],
  suspended: ['warning', 'Suspended'],
  blocked: ['critical', 'Blocked'],
  deleted: ['neutral', 'Deleted'],
};
export const UserStatusBadge = ({ status }: { status: UserStatus }) => <Badge tone={USER_STATUS[status][0]}>{USER_STATUS[status][1]}</Badge>;

const VERIFICATION: Record<HostVerification, [Tone, string]> = {
  none: ['neutral', 'Not a host'],
  pending: ['warning', 'KYC pending'],
  approved: ['good', 'Host'],
  rejected: ['critical', 'KYC rejected'],
};
export const VerificationBadge = ({ value }: { value: HostVerification }) => (
  <Badge tone={VERIFICATION[value][0]}>{VERIFICATION[value][1]}</Badge>
);

const APPLICATION: Record<'pending' | 'approved' | 'rejected', [Tone, string]> = {
  pending: ['warning', 'Pending'],
  approved: ['good', 'Approved'],
  rejected: ['critical', 'Rejected'],
};
export const ApplicationBadge = ({ status }: { status: 'pending' | 'approved' | 'rejected' }) => (
  <Badge tone={APPLICATION[status][0]}>{APPLICATION[status][1]}</Badge>
);

const PAYOUT: Record<PayoutStatus, [Tone, string]> = {
  pending: ['warning', 'Waiting'],
  paid: ['good', 'Paid'],
  rejected: ['critical', 'Rejected'],
};
export const PayoutStatusBadge = ({ status }: { status: PayoutStatus }) => <Badge tone={PAYOUT[status][0]}>{PAYOUT[status][1]}</Badge>;

const ORDER: Record<OrderItem['status'], [Tone, string]> = {
  paid: ['good', 'Paid'],
  pending: ['warning', 'Pending'],
  failed: ['critical', 'Failed'],
};
export const OrderStatusBadge = ({ status }: { status: OrderItem['status'] }) => <Badge tone={ORDER[status][0]}>{ORDER[status][1]}</Badge>;

// Shown / hidden in the app (coin packages and gifts).
export const VisibilityBadge = ({ active }: { active: boolean }) => (
  <Badge tone={active ? 'good' : 'neutral'}>{active ? 'Shown in app' : 'Hidden'}</Badge>
);

// Open, or what the admin decided.
const OUTCOME: Record<ReportOutcome, [Tone, string]> = {
  dismissed: ['neutral', 'Dismissed'],
  warned: ['info', 'Warned'],
  suspended: ['serious', 'Suspended'],
  blocked: ['critical', 'Blocked'],
};
export const ReportBadge = ({ status, outcome }: { status: 'open' | 'closed'; outcome: ReportOutcome | null }) =>
  status === 'open' || !outcome ? <Badge tone="warning">Open</Badge> : <Badge tone={OUTCOME[outcome][0]}>{OUTCOME[outcome][1]}</Badge>;

const AVAILABILITY: Record<Availability, [Tone, string]> = {
  online: ['good', 'Online'],
  busy: ['serious', 'Busy'],
  offline: ['neutral', 'Offline'],
};
export const AvailabilityBadge = ({ value }: { value: Availability }) => (
  <Badge tone={AVAILABILITY[value][0]}>{AVAILABILITY[value][1]}</Badge>
);

export function Avatar({ name, url, size = 36 }: { name: string; url?: string; size?: number }) {
  const initial = (name.trim()[0] ?? '?').toUpperCase();
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span
      className="gradient-brand inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      aria-hidden
    >
      {initial}
    </span>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-500" aria-hidden>
        <Inbox className="size-6" />
      </span>
      <p className="text-sm font-semibold text-gray-800">{title}</p>
      {hint && <p className="mt-1 text-sm text-gray-500">{hint}</p>}
    </div>
  );
}

export function Details({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-gray-500">{k}</dt>
          <dd className="mt-0.5 break-words text-gray-900">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'error' | 'success' | 'warning'; children: React.ReactNode }) {
  const cls = {
    info: 'bg-brand-50 text-brand-700 ring-brand-600/20',
    error: 'bg-red-50 text-red-800 ring-red-600/20',
    success: 'bg-green-50 text-green-800 ring-green-600/20',
    warning: 'bg-amber-50 text-amber-900 ring-amber-600/25',
  }[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-xl px-4 py-3 text-sm ring-1 ring-inset ${cls}`}>
      {children}
    </div>
  );
}

// Tabs that are links, so every tab has its own URL.
export function LinkTabs({ tabs }: { tabs: { href: string; label: string; active: boolean; count?: number }[] }) {
  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-gray-200" aria-label="Tabs">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.active ? 'page' : undefined}
          className={`-mb-px flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-semibold whitespace-nowrap ${
            t.active ? 'border-brand-600 text-brand-700' : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-800'
          }`}
        >
          {t.label}
          {t.count !== undefined && (
            <span className={`rounded-full px-2 py-0.5 text-xs ${t.active ? 'bg-brand-100 text-brand-700' : 'bg-gray-100 text-gray-600'}`}>
              {t.count}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}

// Builds a URL keeping the current filters, with some values changed.
export function hrefWith(base: string, current: Record<string, string>, change: Record<string, string | number | null>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...current, ...change })) {
    if (v !== null && v !== '' && v !== undefined) p.set(k, String(v));
  }
  const s = p.toString();
  return s ? `${base}?${s}` : base;
}

export function Pagination({
  base,
  params,
  page,
  pages,
  total,
  limit,
}: {
  base: string;
  params: Record<string, string>;
  page: number;
  pages: number;
  total: number;
  limit: number;
}) {
  if (total === 0) return null;
  const from = (page - 1) * limit + 1;
  const to = Math.min(total, page * limit);
  const link = (p: number, label: string, disabled: boolean) =>
    disabled ? (
      <span className="btn btn-secondary pointer-events-none opacity-50" aria-disabled>
        {label}
      </span>
    ) : (
      <Link className="btn btn-secondary" href={hrefWith(base, params, { page: p === 1 ? null : p })}>
        {label}
      </Link>
    );
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-4 py-3 text-sm text-gray-600">
      <span className="tabular-nums">
        {from}–{to} of {total.toLocaleString('en-IN')}
      </span>
      <div className="flex items-center gap-2">
        {link(page - 1, 'Previous', page <= 1)}
        <span className="tabular-nums">
          Page {page} of {pages}
        </span>
        {link(page + 1, 'Next', page >= pages)}
      </div>
    </div>
  );
}
