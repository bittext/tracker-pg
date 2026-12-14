import { RobinhoodWeeklyPeriodDto } from '../../../models/finance.models';

/** One row of the week-by-week or month-by-month table. */
export interface RealizedRow {
  start: string;
  stocks: number;
  options: number;
  total: number;
  spx: number | null;
  ndx: number | null;
  smh: number | null;
  partial: boolean;
  /** Realized prediction-market contracts closed in the period. */
  predictions?: number;
  /** How much the paper gain or loss on open positions moved; null when unknown. */
  openChange?: number | null;
  /** Account value change after deposits and withdrawals for the same week; null when not known. */
  accountChange?: number | null;
  /** That change as a percent of the account value at the start of the period; null when unknown. */
  accountChangePct?: number | null;
  /** Account value at the start of the period (the previous close). */
  accountStart?: number | null;
  /** Account value at the end of the period (the next period's start). */
  accountEnd?: number | null;
  /** Money moved into the account from outside during the period. */
  accountAdded?: number | null;
  /** Money moved out of the account to outside during the period. */
  accountRemoved?: number | null;
}

/**
 * Realized stocks and options per period for one account, or for all accounts when `suffix` is null.
 * Periods with no closing trades for the chosen scope stay in with zeros, because the account still moved.
 */
export function realizedRows(periods: RobinhoodWeeklyPeriodDto[] | null | undefined, suffix: string | null): RealizedRow[] {
  const rows: RealizedRow[] = [];
  for (const p of periods ?? []) {
    const picked = suffix ? p.accounts.filter((a) => a.accountSuffix === suffix) : p.accounts;
    const stocks = picked.reduce((sum, a) => sum + a.stocks, 0);
    const options = picked.reduce((sum, a) => sum + a.options, 0);
    const predictions = picked.reduce((sum, a) => sum + (a.predictions ?? 0), 0);
    const known = picked.filter((a) => a.openChange != null);
    rows.push({
      start: p.start,
      predictions,
      openChange: known.length ? known.reduce((sum, a) => sum + (a.openChange ?? 0), 0) : null,
      stocks,
      options,
      total: stocks + options,
      spx: p.spx,
      ndx: p.ndx,
      smh: p.smh,
      partial: p.partial,
    });
  }
  return rows;
}
