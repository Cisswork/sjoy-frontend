// Display helpers. Times are shown in IST, the business's time zone.
const TZ = 'Asia/Kolkata';

const dateTime = new Intl.DateTimeFormat('en-IN', {
  timeZone: TZ,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});
const dateOnly = new Intl.DateTimeFormat('en-IN', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric' });
const number = new Intl.NumberFormat('en-IN');
const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });

export const fmtDateTime = (iso: string | null | undefined) => (iso ? dateTime.format(new Date(iso)) : '—');
export const fmtDate = (iso: string | null | undefined) => (iso ? dateOnly.format(new Date(iso)) : '—');
export const fmtNumber = (n: number) => number.format(n);
export const fmtCompact = (n: number) => (Math.abs(n) < 10000 ? number.format(n) : compact.format(n));
export const fmtInr = (n: number) => `₹${number.format(n)}`;
export const fmtCoins = (n: number) => `${number.format(n)} coins`;

// "2026-12-11" (a local day from the dashboard) -> "11 Dec"
export function fmtDay(day: string) {
  const [y, m, d] = day.split('-').map(Number);
  return new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'short' }).format(Date.UTC(y, m - 1, d));
}

export function fmtDuration(seconds: number) {
  if (!seconds) return '0s';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [h && `${h}h`, m && `${m}m`, s && !h && `${s}s`].filter(Boolean).join(' ');
}

// phone is null for a deleted account whose number was removed after 180 days.
export function fmtPhone(u: { dialCode: string; phone: string | null }) {
  return u.phone === null ? 'Number removed' : `+${u.dialCode} ${u.phone}`;
}

export function relativeTime(iso: string, now = Date.now()) {
  const diff = Math.round((now - new Date(iso).getTime()) / 1000);
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`;
  return `${Math.floor(diff / 86400)} d ago`;
}

export const titleCase = (s: string) => s.replace(/[_-]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
export const fmtGender = (g: string | null | undefined) => (g ? titleCase(g) : 'Not given');

// Reads one value from Next's searchParams.
export function param(sp: Record<string, string | string[] | undefined>, key: string): string {
  const v = sp[key];
  return (Array.isArray(v) ? v[0] : v) ?? '';
}
