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
  /** Account value change after deposits and withdrawals for the same week; null when not known. */
  accountChange?: number | null;
  /** That change as a percent of the account value at the start of the period; null when unknown. */
  accountChangePct?: number | null;
  /** Account value at the start of the period (the previous close). */
  accountStart?: number | null;
  /** Money moved into the account from outside during the period. */
  accountAdded?: number | null;
  /** Money moved out of the account to outside during the period. */
  accountRemoved?: number | null;
}

/**
 * Realized stocks and options per period for one account, or for all accounts when `suffix` is null.
 * Periods with no closing trades for the chosen scope are left out.
 */
export function realizedRows(periods: RobinhoodWeeklyPeriodDto[] | null | undefined, suffix: string | null): RealizedRow[] {
  const rows: RealizedRow[] = [];
  for (const p of periods ?? []) {
    const picked = suffix ? p.accounts.filter((a) => a.accountSuffix === suffix) : p.accounts;
    if (!picked.length) {
      continue;
    }
    const stocks = picked.reduce((sum, a) => sum + a.stocks, 0);
    const options = picked.reduce((sum, a) => sum + a.options, 0);
    rows.push({
      start: p.start,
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
