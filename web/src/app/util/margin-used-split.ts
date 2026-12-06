import { RobinhoodMarginPositionLineDto } from '../models/finance.models';

/** One holding's share of the stock loan (margin used). Options are treated as paid in full. */
export interface MarginUsedShare {
  symbol: string;
  kind: string;
  value: number;
  /** Dollars of the loan on this holding; 0 for options. */
  marginUsed: number;
  /** Share of the loan, 0–100. */
  percent: number;
}

/**
 * Splits Robinhood's margin used across stock holdings by market value. Options take none of the loan
 * (treated as paid in full). Cents are adjusted on the largest stock so the parts add up exactly.
 */
export function splitMarginUsed(
  marginUsed: number | null | undefined,
  lines: RobinhoodMarginPositionLineDto[] | null | undefined,
): MarginUsedShare[] {
  if (marginUsed == null || !Number.isFinite(marginUsed) || !lines?.length) {
    return [];
  }
  const stocks = lines.filter((l) => (l.kind || '').toUpperCase() !== 'OPTION' && (l.value ?? 0) > 0);
  const options = lines.filter((l) => (l.kind || '').toUpperCase() === 'OPTION');
  const stockTotal = stocks.reduce((s, l) => s + l.value, 0);
  const out: MarginUsedShare[] = [];

  if (stockTotal > 0 && stocks.length) {
    const raw = stocks.map((l) => ({
      line: l,
      amount: (marginUsed * l.value) / stockTotal,
    }));
    const rounded = raw.map((r) => ({ line: r.line, amount: round2(r.amount) }));
    let drift = round2(marginUsed - rounded.reduce((s, r) => s + r.amount, 0));
    let largest = 0;
    for (let i = 1; i < rounded.length; i++) {
      if (rounded[i].line.value > rounded[largest].line.value) {
        largest = i;
      }
    }
    rounded[largest].amount = round2(rounded[largest].amount + drift);
    for (const r of rounded) {
      out.push({
        symbol: r.line.symbol,
        kind: r.line.kind,
        value: r.line.value,
        marginUsed: r.amount,
        percent: marginUsed === 0 ? 0 : (r.amount / marginUsed) * 100,
      });
    }
    out.sort((a, b) => Math.abs(b.marginUsed) - Math.abs(a.marginUsed));
  }

  for (const o of options) {
    out.push({
      symbol: o.symbol,
      kind: o.kind,
      value: o.value,
      marginUsed: 0,
      percent: 0,
    });
  }
  return out;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
