// Shared by the chart (client) and its table view (server).
export type ChartUnit = 'inr' | 'count' | 'coins';
export type ChartSeries = { key: string; label: string; color: string };
export type ChartRow = { date: string; label: string; values: Record<string, number> };

const nf = new Intl.NumberFormat('en-IN');
const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });

export function formatValue(v: number, unit: ChartUnit) {
  return unit === 'inr' ? `₹${nf.format(v)}` : nf.format(v);
}

// Axis ticks and the column label: in full under 10,000, compact above.
export function formatTick(v: number, unit: ChartUnit) {
  const s = v < 10000 ? nf.format(v) : compact.format(v);
  return unit === 'inr' ? `₹${s}` : s;
}
