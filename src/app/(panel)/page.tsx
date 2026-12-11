import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { get, getMe } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtCompact, fmtDateTime, fmtDay, fmtInr, fmtNumber, param } from '@/lib/format';
import type { ChartRow } from '@/lib/chart';
import type { Dashboard, DaySummary } from '@/lib/types';
import { PageHeader } from '@/components/ui';
import { ChartCard, StatTile } from '@/components/charts';
import { Forbidden } from '@/components/Forbidden';

export const metadata: Metadata = { title: 'Dashboard' };

const PERIODS = [7, 30, 90];

function rowsOf(series: DaySummary[], pick: (d: DaySummary) => Record<string, number>): ChartRow[] {
  return series.map((d) => ({ date: d.date, label: fmtDay(d.date), values: pick(d) }));
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-sm font-semibold text-gray-700">{title}</h2>
      {children}
    </section>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await getMe();
  if (!can(me, 'dashboard.view')) {
    if (can(me, 'users.view')) redirect('/users');
    return <Forbidden />;
  }
  const sp = await searchParams;
  const days = PERIODS.includes(Number(param(sp, 'days'))) ? Number(param(sp, 'days')) : 7;
  const d = await get<Dashboard>('/dashboard', { days });
  const p = d.period;

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Updated ${fmtDateTime(d.generatedAt)} · days are counted in IST`} />

      <Section title="Needs attention">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatTile
            label="Host applications waiting"
            value={fmtNumber(d.pending.kyc)}
            note={d.pending.kyc ? 'Open the KYC queue' : 'Queue is empty'}
            href={can(me, 'hosts.view') ? '/hosts' : undefined}
            attention={d.pending.kyc > 0}
          />
          <StatTile
            label="Payout requests waiting"
            value={fmtNumber(d.pending.payouts)}
            note={d.pending.payouts ? `${fmtNumber(d.pending.payoutCoins)} coins requested` : 'None waiting'}
            attention={d.pending.payouts > 0}
          />
          <StatTile label="Open reports" value={fmtNumber(d.pending.reports)} note="Users reported by others" attention={d.pending.reports > 0} />
        </div>
      </Section>

      <Section title="Right now">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          <StatTile label="Hosts online" value={fmtNumber(d.live.hostsOnline)} note="Free to take a call" />
          <StatTile label="Hosts busy" value={fmtNumber(d.live.hostsBusy)} note="In a call or room" />
          <StatTile label="Calls in progress" value={fmtNumber(d.live.activeCalls)} note={`${fmtNumber(d.live.ringingCalls)} ringing`} />
          <StatTile label="Live rooms" value={fmtNumber(d.live.liveRooms)} note={`${fmtNumber(d.live.roomListeners)} listening`} />
          <StatTile label="Searching a match" value={fmtNumber(d.live.matchSearching)} />
        </div>
      </Section>

      <Section title="All accounts">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          <StatTile label="Users" value={fmtCompact(d.totals.users)} href={can(me, 'users.view') ? '/users' : undefined} />
          <StatTile label="Approved hosts" value={fmtCompact(d.totals.hosts)} href={can(me, 'hosts.view') ? '/hosts?verification=approved' : undefined} />
          <StatTile label="VIP now" value={fmtCompact(d.totals.vipActive)} href={can(me, 'users.view') ? '/users?vip=true' : undefined} />
          <StatTile label="Suspended" value={fmtCompact(d.totals.suspended)} href={can(me, 'users.view') ? '/users?status=suspended' : undefined} />
          <StatTile label="Blocked" value={fmtCompact(d.totals.blocked)} href={can(me, 'users.view') ? '/users?status=blocked' : undefined} />
        </div>
      </Section>

      {/* One filter row above everything it scopes. */}
      <div className="mb-4 flex flex-wrap items-center gap-3 border-t border-gray-200 pt-6">
        <h2 className="text-sm font-semibold text-gray-700">Activity</h2>
        <div className="inline-flex rounded-lg bg-white p-0.5 ring-1 ring-gray-300" role="group" aria-label="Period">
          {PERIODS.map((n) => (
            <Link
              key={n}
              href={n === 7 ? '/' : `/?days=${n}`}
              aria-current={n === days ? 'true' : undefined}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${n === days ? 'bg-brand-600 text-white' : 'text-gray-700 hover:bg-gray-100'}`}
            >
              Last {n} days
            </Link>
          ))}
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-5">
        <div className="md:col-span-3 xl:col-span-2">
          <StatTile hero label={`Revenue, last ${days} days`} value={fmtInr(p.revenueInr)} note={`${fmtNumber(p.paidOrders)} paid orders · today ${fmtInr(d.today.revenueInr)}`} />
        </div>
        <StatTile label="New users" value={fmtNumber(p.newUsers)} note={`today ${fmtNumber(d.today.newUsers)}`} />
        <StatTile
          label="Coins spent"
          value={fmtNumber(p.coinsSpent)}
          note={`${fmtNumber(p.hostEarnings)} to hosts · ${fmtNumber(p.platformCoins)} to SJoy`}
        />
        <StatTile
          label="Calls connected"
          value={fmtNumber(p.callsConnected)}
          note={`of ${fmtNumber(p.calls)} started · ${fmtNumber(p.callMinutes)} billed min`}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard
          title="Revenue per day (₹)"
          subtitle="Paid coin and VIP orders, by payment time"
          unit="inr"
          series={[{ key: 'revenue', label: 'Revenue', color: 'var(--series-1)' }]}
          rows={rowsOf(d.series, (x) => ({ revenue: x.revenueInr }))}
        />
        <ChartCard
          title="Coins spent per day, by who gets them"
          subtitle="Calls, room entries and gifts"
          unit="coins"
          series={[
            { key: 'host', label: 'Hosts', color: 'var(--series-1)' },
            { key: 'platform', label: 'SJoy', color: 'var(--series-2)' },
          ]}
          rows={rowsOf(d.series, (x) => ({ host: x.hostEarnings, platform: x.platformCoins }))}
        />
        <ChartCard
          title="New users per day"
          unit="count"
          series={[{ key: 'users', label: 'New users', color: 'var(--series-1)' }]}
          rows={rowsOf(d.series, (x) => ({ users: x.newUsers }))}
        />
        <ChartCard
          title="Billed call minutes per day"
          unit="count"
          series={[{ key: 'minutes', label: 'Minutes', color: 'var(--series-1)' }]}
          rows={rowsOf(d.series, (x) => ({ minutes: x.callMinutes }))}
        />
      </div>
    </>
  );
}
