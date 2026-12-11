import Link from 'next/link';
import { ArrowUpRight, Table2, type LucideIcon } from 'lucide-react';
import { ColumnChart } from './ColumnChart';
import { formatValue, type ChartRow, type ChartSeries, type ChartUnit } from '@/lib/chart';

// A chart card: title (what it shows), legend for 2+ series, the chart, and its table view.
export function ChartCard({
  title,
  subtitle,
  rows,
  series,
  unit,
}: {
  title: string;
  subtitle?: string;
  rows: ChartRow[];
  series: ChartSeries[];
  unit: ChartUnit;
}) {
  return (
    <figure className="card p-5 sm:p-6">
      <figcaption className="mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div>
          <p className="text-[15px] font-semibold text-gray-900">{title}</p>
          {subtitle && <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>}
        </div>
        {series.length > 1 && (
          <ul className="flex flex-wrap gap-4 text-xs font-medium text-gray-600">
            {series.map((s) => (
              <li key={s.key} className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full" style={{ background: s.color }} aria-hidden />
                {s.label}
              </li>
            ))}
          </ul>
        )}
      </figcaption>
      <ColumnChart rows={rows} series={series} unit={unit} title={title} />
      <details className="group mt-3 text-sm">
        <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-gray-500 hover:bg-gray-50 hover:text-gray-800 [&::-webkit-details-marker]:hidden">
          <Table2 className="size-3.5" aria-hidden />
          Table view
        </summary>
        <div className="mt-2 max-h-64 overflow-auto rounded-xl ring-1 ring-gray-200">
          <table className="tbl">
            <thead>
              <tr>
                <th>Day</th>
                {series.map((s) => (
                  <th key={s.key} className="num">
                    {s.label}
                  </th>
                ))}
                {series.length > 1 && <th className="num">Total</th>}
              </tr>
            </thead>
            <tbody>
              {[...rows].reverse().map((r) => (
                <tr key={r.date}>
                  <td>{r.label}</td>
                  {series.map((s) => (
                    <td key={s.key} className="num">
                      {formatValue(r.values[s.key] ?? 0, unit)}
                    </td>
                  ))}
                  {series.length > 1 && (
                    <td className="num font-medium">{formatValue(series.reduce((a, s) => a + (r.values[s.key] ?? 0), 0), unit)}</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

// Stat tile: label, value, optional note, icon and link. `attention` says so in words, not only in colour.
export function StatTile({
  label,
  value,
  note,
  href,
  icon: Icon,
  attention = false,
}: {
  label: string;
  value: string;
  note?: React.ReactNode;
  href?: string;
  icon?: LucideIcon;
  attention?: boolean;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-gray-500 sm:text-sm">{label}</p>
        {Icon && (
          <span
            className={`flex size-8 shrink-0 items-center justify-center rounded-lg sm:size-10 sm:rounded-xl ${
              attention ? 'bg-amber-100 text-amber-700' : 'bg-brand-50 text-brand-600'
            }`}
            aria-hidden
          >
            <Icon className="size-4 sm:size-5" />
          </span>
        )}
      </div>
      <p className={`${Icon ? 'mt-1 sm:-mt-1' : 'mt-1'} text-2xl font-bold tracking-tight text-gray-900 tabular-nums sm:text-3xl`}>{value}</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-gray-500">
        {attention && <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">Action needed</span>}
        {note && <span>{note}</span>}
      </div>
      {href && (
        <ArrowUpRight
          className="absolute right-4 bottom-4 size-4 text-gray-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-600"
          aria-hidden
        />
      )}
    </>
  );
  const cls = `card group relative block p-4 sm:p-5 ${attention ? 'ring-2 ring-amber-300' : ''}`;
  return href ? (
    <Link href={href} className={`${cls} transition hover:-translate-y-0.5 hover:shadow-lift`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

// The one hero figure of a view: brand gradient, large number.
export function HeroStat({ label, value, note, icon: Icon }: { label: string; value: string; note?: React.ReactNode; icon?: LucideIcon }) {
  return (
    <div className="gradient-brand relative h-full overflow-hidden rounded-2xl p-6 text-white shadow-lg shadow-brand-600/25">
      <div aria-hidden className="pointer-events-none absolute -top-16 -right-10 size-48 rounded-full bg-white/10 blur-2xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-20 -left-10 size-48 rounded-full bg-fuchsia-300/20 blur-2xl" />
      <div className="relative flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-white/80">{label}</p>
        {Icon && (
          <span className="flex size-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20" aria-hidden>
            <Icon className="size-5" />
          </span>
        )}
      </div>
      <p className="relative mt-2 text-5xl font-bold tracking-tight tabular-nums">{value}</p>
      {note && <p className="relative mt-2 text-sm text-white/80">{note}</p>}
    </div>
  );
}
