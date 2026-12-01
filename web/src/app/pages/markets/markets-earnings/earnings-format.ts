import { EarningsKind } from './company-earnings.data';

/** Formats a table value: dollars in millions, a percent, or a ratio. Null shows as a dash. */
export function formatEarnings(kind: EarningsKind, v: number | null | undefined): string {
  if (v == null) {
    return '-';
  }
  if (kind === 'pct') {
    return `${v.toFixed(1)}%`;
  }
  if (kind === 'ratio') {
    return `${v.toFixed(2)}x`;
  }
  if (kind === 'eps') {
    return `${v < 0 ? '-' : ''}$${Math.abs(v).toFixed(2)}`;
  }
  const abs = Math.abs(Math.round(v)).toLocaleString('en-US');
  return `${v < 0 ? '-' : ''}$${abs}`;
}

/**
 * Change from b to a. Amounts show percent change, margins show point change. A percent change is not meaningful
 * (n/m) when the earlier figure is zero or negative, or the sign flips.
 */
export function formatEarningsChange(kind: EarningsKind, a: number | null | undefined, b: number | null | undefined): string {
  if (a == null || b == null || kind === 'ratio') {
    return '';
  }
  if (kind === 'pct') {
    const d = a - b;
    return `${d >= 0 ? '+' : '-'}${Math.abs(d).toFixed(1)} pts`;
  }
  if (b <= 0 || a < 0) {
    return 'n/m';
  }
  const p = (a / b - 1) * 100;
  const rounded = Math.round(p);
  return `${rounded >= 0 ? '+' : '-'}${Math.abs(rounded).toLocaleString('en-US')}%`;
}

export function earningsTone(v: number | null | undefined): string {
  if (v == null) {
    return '';
  }
  return v < 0 ? 'neg' : '';
}
