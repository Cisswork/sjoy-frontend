'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { formatTick as tick, formatValue, type ChartRow, type ChartSeries, type ChartUnit } from '@/lib/chart';

// Daily column chart, stacked when given 2 series. Marks follow the dataviz spec: columns at most
// 24px wide with a 4px rounded top and a square base, 2px surface gaps, hairline grid, one axis,
// a tooltip per column (hover and keyboard), and the largest column labelled.

const HEIGHT = 236;
const TOP = 22; // room for the label on the tallest column
const AXIS = 26; // x-axis band, inside the fixed height
const LEFT = 48;
const RIGHT = 8;
const GAP = 2;

function niceScale(max: number) {
  const top = Math.max(max, 4);
  const rough = top / 4;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= rough && Number.isInteger(s)) ?? Math.ceil(rough);
  const ceiling = Math.ceil(top / step) * step;
  const ticks = [];
  for (let v = 0; v <= ceiling + 1e-9; v += step) ticks.push(v);
  return { ceiling, ticks };
}

// Column outline: rounded top corners only.
function columnPath(x: number, y: number, w: number, h: number, round: boolean) {
  if (h <= 0) return '';
  const r = round ? Math.min(4, w / 2, h) : 0;
  return `M${x},${y + h}V${y + r}${r ? `Q${x},${y} ${x + r},${y}` : ''}H${x + w - r}${r ? `Q${x + w},${y} ${x + w},${y + r}` : ''}V${y + h}Z`;
}

export function ColumnChart({ rows, series, unit, title }: { rows: ChartRow[]; series: ChartSeries[]; unit: ChartUnit; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState<number | null>(null);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const totals = rows.map((r) => series.reduce((a, s) => a + (r.values[s.key] ?? 0), 0));
  const max = Math.max(0, ...totals);
  const { ceiling, ticks } = niceScale(max);
  const plotW = width - LEFT - RIGHT;
  const plotH = HEIGHT - TOP - AXIS;
  const slot = plotW / Math.max(1, rows.length);
  const barW = Math.max(2, Math.min(24, slot - GAP));
  const y = (v: number) => TOP + plotH - (v / ceiling) * plotH;
  const labelEvery = Math.max(1, Math.ceil(46 / slot));
  const maxIndex = max > 0 ? totals.lastIndexOf(max) : -1;

  const tip = active === null ? null : rows[active];
  const tipLeft = active === null ? 0 : LEFT + slot * active + slot / 2;
  const flip = tipLeft > width - 170;

  return (
    <div ref={box} className="relative w-full" style={{ height: HEIGHT }}>
      <svg width={width} height={HEIGHT} role="group" aria-label={title} className="block overflow-visible">
        {/* Grid and y ticks */}
        {ticks.map((t) => (
          <g key={t}>
            <line x1={LEFT} x2={width - RIGHT} y1={y(t)} y2={y(t)} stroke={t === 0 ? 'var(--chart-axis)' : 'var(--chart-grid)'} strokeWidth={1} shapeRendering="crispEdges" />
            <text x={LEFT - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="var(--chart-text-2)" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {tick(t, unit)}
            </text>
          </g>
        ))}

        {rows.map((r, i) => {
          const x0 = LEFT + slot * i;
          const bx = x0 + (slot - barW) / 2;
          let acc = 0;
          const visible = series.filter((s) => (r.values[s.key] ?? 0) > 0);
          return (
            <g key={r.date}>
              {active === i && <rect x={x0} y={TOP} width={slot} height={plotH} fill="var(--chart-hover)" />}
              {series.map((s) => {
                const v = r.values[s.key] ?? 0;
                if (v <= 0) return null;
                const isTop = visible[visible.length - 1]?.key === s.key;
                const isBottom = visible[0]?.key === s.key;
                const yTop = y(acc + v);
                const yBase = y(acc);
                acc += v;
                // 2px surface gap above each lower segment.
                const h = yBase - yTop - (isBottom ? 0 : GAP);
                return <path key={s.key} d={columnPath(bx, yTop, barW, Math.max(0, h), isTop)} fill={s.color} />;
              })}
              {i === maxIndex && (
                <text x={x0 + slot / 2} y={y(totals[i]) - 6} textAnchor="middle" fontSize={11} fontWeight={600} fill="var(--chart-text)">
                  {tick(totals[i], unit)}
                </text>
              )}
              {(i % labelEvery === 0 || i === rows.length - 1) && (i === rows.length - 1 || rows.length - 1 - i >= labelEvery) && (
                <text x={x0 + slot / 2} y={HEIGHT - 8} textAnchor="middle" fontSize={11} fill="var(--chart-text-2)">
                  {r.label}
                </text>
              )}
              {/* Hit target: the whole slot, bigger than the column. */}
              <rect
                x={x0}
                y={TOP}
                width={slot}
                height={plotH}
                fill="transparent"
                tabIndex={0}
                aria-label={`${r.label}: ${series.map((s) => `${s.label} ${formatValue(r.values[s.key] ?? 0, unit)}`).join(', ')}`}
                onPointerEnter={() => setActive(i)}
                onPointerLeave={() => setActive((a) => (a === i ? null : a))}
                onFocus={() => setActive(i)}
                onBlur={() => setActive((a) => (a === i ? null : a))}
                className="outline-none"
              />
            </g>
          );
        })}
      </svg>

      {tip && (
        <div
          className="pointer-events-none absolute z-10 min-w-36 rounded-xl bg-white px-3.5 py-2.5 text-xs shadow-lift ring-1 ring-ink/10"
          style={{ top: 8, left: flip ? undefined : tipLeft + 10, right: flip ? width - tipLeft + 10 : undefined }}
          role="status"
        >
          <p className="mb-1 text-gray-500">{tip.label}</p>
          {series.map((s) => (
            <p key={s.key} className="flex items-center gap-2">
              <span className="h-0.5 w-3 rounded-full" style={{ background: s.color }} aria-hidden />
              <span className="font-semibold text-gray-900 tabular-nums">{formatValue(tip.values[s.key] ?? 0, unit)}</span>
              <span className="text-gray-500">{s.label}</span>
            </p>
          ))}
          {series.length > 1 && (
            <p className="mt-1 border-t border-gray-100 pt-1 text-gray-500">
              Total <span className="font-semibold text-gray-900 tabular-nums">{formatValue(totals[active!], unit)}</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
