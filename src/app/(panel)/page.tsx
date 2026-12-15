import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  Ban,
  BadgeCheck,
  CirclePause,
  Coins,
  Crown,
  Flag,
  IndianRupee,
  Mic,
  PhoneCall,
  Radio,
  ShieldCheck,
  Shuffle,
  UserPlus,
  Users,
  Video,
  Wallet,
} from 'lucide-react';
import { get, getMe } from '@/lib/api';
import { can } from '@/lib/permissions';
import { fmtCompact, fmtDateTime, fmtDay, fmtInr, fmtNumber, param } from '@/lib/format';
import type { ChartRow } from '@/lib/chart';
import type { Dashboard, DaySummary } from '@/lib/types';
import { PageHeader } from '@/components/ui';
import { ChartCard, HeroStat, StatTile } from '@/components/charts';
import { Forbidden } from '@/components/Forbidden';

export const metadata: Metadata = { title: 'Dashboard' };

const PERIODS = [7, 30, 90];

function rowsOf(series: DaySummary[], pick: (d: DaySummary) => Record<string, number>): ChartRow[] {
  return series.map((d) => ({ date: d.date, label: fmtDay(d.date), values: pick(d) }));
}

// Good morning / afternoon / evening, by the time in India.
function greeting(at: string) {
  const hour = Number(new Intl.DateTimeFormat('en-IN', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(new Date(at)));
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}

function Section({ title, live = false, children }: { title: string; live?: boolean; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 flex items-center gap-2.5 text-sm font-semibold text-gray-800">
        {title}
        {live && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-green-800 ring-1 ring-green-600/20">
            <span className="relative flex size-1.5" aria-hidden>
              <span className="absolute inline-flex size-full rounded-full bg-green-500 opacity-75 motion-safe:animate-ping" />
              <span className="relative inline-flex size-1.5 rounded-full" style={{ background: 'var(--status-good)' }} />
            </span>
            Live
          </span>
        )}
      </h2>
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
  const firstName = me.admin.name.trim().split(/\s+/)[0] || me.admin.name;

  return (
    <>
      <PageHeader
        title={`${greeting(d.generatedAt)}, ${firstName}`}
        subtitle={`Here is what is happening on SJoy · updated ${fmtDateTime(d.generatedAt)} (days are counted in IST)`}
      />

      <Section title="Needs attention">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatTile
            label="Host applications waiting"
            value={fmtNumber(d.pending.kyc)}
            icon={BadgeCheck}
            note={d.pending.kyc ? 'Open the KYC queue' : 'Queue is empty'}
            href={can(me, 'hosts.view') ? '/hosts' : undefined}
            attention={d.pending.kyc > 0}
          />
          <StatTile
            label="Payout requests waiting"
            value={fmtNumber(d.pending.payouts)}
            icon={Wallet}
            note={d.pending.payouts ? `${fmtNumber(d.pending.payoutCoins)} coins requested` : 'None waiting'}
            href={can(me, 'payouts.view') ? '/payouts' : undefined}
            attention={d.pending.payouts > 0}
          />
          <StatTile
            label="Open reports"
            value={fmtNumber(d.pending.reports)}
            icon={Flag}
            note={d.pending.reports ? 'Open the report queue' : 'None waiting'}
            href={can(me, 'reports.view') ? '/reports' : undefined}
            attention={d.pending.reports > 0}
          />
        </div>
      </Section>

      <Section title="Right now" live>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
          <StatTile label="Hosts online" value={fmtNumber(d.live.hostsOnline)} icon={Radio} note="Free to take a call" />
          <StatTile label="Hosts busy" value={fmtNumber(d.live.hostsBusy)} icon={PhoneCall} note="In a call or room" />
          <StatTile
            label="Calls in progress"
            value={fmtNumber(d.live.activeCalls)}
            icon={Video}
            note={`${fmtNumber(d.live.ringingCalls)} ringing`}
            href={can(me, 'live.view') ? '/live' : undefined}
          />
          <StatTile
            label="Live rooms"
            value={fmtNumber(d.live.liveRooms)}
            icon={Mic}
            note={`${fmtNumber(d.live.roomListeners)} listening`}
            href={can(me, 'live.view') ? '/live' : undefined}
          />
          <StatTile label="Searching a match" value={fmtNumber(d.live.matchSearching)} icon={Shuffle} note="Random video match" />
        </div>
      </Section>

      <Section title="All accounts">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
          <StatTile label="Users" value={fmtCompact(d.totals.users)} icon={Users} href={can(me, 'users.view') ? '/users' : undefined} />
          <StatTile
            label="Approved hosts"
            value={fmtCompact(d.totals.hosts)}
            icon={ShieldCheck}
            href={can(me, 'hosts.view') ? '/hosts?verification=approved' : undefined}
          />
          <StatTile label="VIP now" value={fmtCompact(d.totals.vipActive)} icon={Crown} href={can(me, 'users.view') ? '/users?vip=true' : undefined} />
          <StatTile
            label="Suspended"
            value={fmtCompact(d.totals.suspended)}
            icon={CirclePause}
            href={can(me, 'users.view') ? '/users?status=suspended' : undefined}
          />
          <StatTile label="Blocked" value={fmtCompact(d.totals.blocked)} icon={Ban} href={can(me, 'users.view') ? '/users?status=blocked' : undefined} />
        </div>
      </Section>

      {/* One filter row above everything it scopes. */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-200/80 pt-8">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-gray-900">Activity</h2>
          <p className="text-sm text-gray-500">Revenue, coins and calls for the period you pick</p>
        </div>
        <div className="inline-flex rounded-xl bg-white p-1 shadow-xs ring-1 ring-gray-200" role="group" aria-label="Period">
          {PERIODS.map((n) => (
            <Link
              key={n}
              href={n === 7 ? '/' : `/?days=${n}`}
              aria-current={n === days ? 'true' : undefined}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                n === days ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              Last {n} days
            </Link>
          ))}
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-5">
        <div className="md:col-span-3 xl:col-span-2">
          <HeroStat
            label={`Revenue, last ${days} days`}
            value={fmtInr(p.revenueInr)}
            icon={IndianRupee}
            note={`${fmtNumber(p.paidOrders)} paid orders · today ${fmtInr(d.today.revenueInr)}`}
          />
        </div>
        <StatTile label="New users" value={fmtNumber(p.newUsers)} icon={UserPlus} note={`today ${fmtNumber(d.today.newUsers)}`} />
        <StatTile
          label="Coins spent"
          value={fmtNumber(p.coinsSpent)}
          icon={Coins}
          note={`${fmtNumber(p.hostEarnings)} to hosts · ${fmtNumber(p.platformCoins)} to SJoy`}
        />
        <StatTile
          label="Calls connected"
          value={fmtNumber(p.callsConnected)}
          icon={PhoneCall}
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
          subtitle="Accounts created, by sign-up time"
          unit="count"
          series={[{ key: 'users', label: 'New users', color: 'var(--series-1)' }]}
          rows={rowsOf(d.series, (x) => ({ users: x.newUsers }))}
        />
        <ChartCard
          title="Billed call minutes per day"
          subtitle="Minutes charged to callers"
          unit="count"
          series={[{ key: 'minutes', label: 'Minutes', color: 'var(--series-1)' }]}
          rows={rowsOf(d.series, (x) => ({ minutes: x.callMinutes }))}
        />
      </div>
    </>
  );
}
