import { RhPredictOddsContractDto } from '../../../models/rh-predict.models';

export type OddsKind = 'above' | 'below' | 'between';

/** One contract line in the odds form. Prices are cents; blank means "price it, no verdict". */
export interface OddsRow {
  id: number;
  kind: OddsKind;
  strike: number | null;
  low: number | null;
  high: number | null;
  yes: number | null;
}

export interface OddsSettings {
  bankroll: number | null;
  feeCents: number;
  minEdgeCents: number;
}

function num(value: number | null | undefined): string {
  return value == null || !Number.isFinite(value) ? '' : String(value);
}

/** Wire form the server parses: `above:48000:30`, `between:46800-48000:35`. Null while the row is incomplete. */
export function encodeContract(row: OddsRow): string | null {
  const price = row.yes == null ? '' : num(row.yes);
  if (row.kind === 'between') {
    if (row.low == null || row.high == null || !(row.high > row.low) || row.low < 0) {
      return null;
    }
    return `between:${num(row.low)}-${num(row.high)}:${price}`;
  }
  if (row.strike == null || !(row.strike > 0)) {
    return null;
  }
  return `${row.kind}:${num(row.strike)}:${price}`;
}

export function oddsQuery(rows: OddsRow[], settings: OddsSettings): Record<string, string | string[]> {
  const params: Record<string, string | string[]> = {
    c: rows.map(encodeContract).filter((text): text is string => text != null),
    fee: String(settings.feeCents ?? 0),
    minEdge: String(settings.minEdgeCents ?? 5),
  };
  if (settings.bankroll != null && settings.bankroll > 0) {
    params['bankroll'] = String(settings.bankroll);
  }
  return params;
}

export function priceError(row: OddsRow): string | null {
  if (row.yes != null && !(row.yes > 0 && row.yes < 100)) {
    return 'Price must be between 1 and 99 cents.';
  }
  return null;
}

export function describeContract(c: Pick<RhPredictOddsContractDto, 'kind' | 'strike' | 'low' | 'high'>): string {
  const usd = (v: number | null) => (v == null ? '—' : `$${v.toLocaleString('en-US', { maximumFractionDigits: 0 })}`);
  if (c.kind === 'between') {
    return `${usd(c.low)} – ${usd(c.high)}`;
  }
  return `${c.kind === 'above' ? 'Above' : 'Below'} ${usd(c.strike)}`;
}

export function verdictLabel(verdict: RhPredictOddsContractDto['verdict']): string {
  switch (verdict) {
    case 'BUY_YES':
      return 'Buy Yes';
    case 'BUY_NO':
      return 'Buy No';
    case 'SKIP':
      return 'Skip';
    default:
      return '—';
  }
}

export function verdictClass(verdict: RhPredictOddsContractDto['verdict']): string {
  return verdict === 'BUY_YES' || verdict === 'BUY_NO' ? 'odds__verdict--buy' : 'odds__verdict--skip';
}

/** Edge in cents for the side the verdict picks (or the better side when skipping). */
export function edgeCents(c: Pick<RhPredictOddsContractDto, 'bestEv'>): number | null {
  return c.bestEv == null ? null : Math.round(c.bestEv * 1000) / 10;
}
