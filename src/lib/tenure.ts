const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const TODAY = new Date();

const NOW = TODAY.getFullYear() * 12 + TODAY.getMonth();

export interface Span {
  from: number;
  to: number;
  start: string;
  end: string;
}

function month(text: string, edge: number): number | null {
  const t = text.toLowerCase();
  if (t === 'present') return NOW;
  const m = t.match(/^(?:([a-z]{3})[a-z]*\.?\s+)?(\d{4})$/);
  if (!m) return null;
  const i = m[1] ? MONTHS.indexOf(m[1]) : edge;
  return i < 0 ? null : Number(m[2]) * 12 + i;
}

export function span(yr: string): Span | null {
  const [start, end = start] = yr.split(/\s+to\s+/i).map((s) => s.trim());
  const from = month(start, 0);
  const to = month(end, 11);
  if (from === null || to === null || to < from) return null;
  return { from, to, start, end };
}
