import Link from 'next/link';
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
    <figure className="card p-5">
      <figcaption className="mb-3">
        <p className="text-sm font-semibold text-gray-900">{title}</p>
        {subtitle && <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>}
        {series.length > 1 && (
          <ul className="mt-2 flex flex-wrap gap-4 text-xs text-gray-600">
            {series.map((s) => (
              <li key={s.key} className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm" style={{ background: s.color }} aria-hidden />
                {s.label}
              </li>
            ))}
          </ul>
        )}
      </figcaption>
      <ColumnChart rows={rows} series={series} unit={unit} title={title} />
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-xs font-medium text-gray-500 hover:text-gray-800">Table view</summary>
        <div className="mt-2 max-h-64 overflow-auto rounded-lg ring-1 ring-gray-200">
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

// Stat tile: label, value (proportional figures), optional note and link.
export function StatTile({
  label,
  value,
  note,
  href,
  hero = false,
  attention = false,
}: {
  label: string;
  value: string;
  note?: React.ReactNode;
  href?: string;
  hero?: boolean;
  attention?: boolean;
}) {
  const body = (
    <>
      <p className="text-sm text-gray-500">{label}</p>
      <p className={`mt-1 font-semibold tracking-tight text-gray-900 ${hero ? 'text-5xl' : 'text-2xl'}`}>{value}</p>
      {note && <p className="mt-1 text-xs text-gray-500">{note}</p>}
    </>
  );
  const cls = `card block p-4 ${attention ? 'ring-amber-400/60' : ''}`;
  return href ? (
    <Link href={href} className={`${cls} transition-shadow hover:shadow-md`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
