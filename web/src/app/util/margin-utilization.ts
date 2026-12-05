import { RobinhoodMarginUtilizationDayDto } from '../models/finance.models';

/** A day of utilization with what changed since the day before. */
export interface UtilizationRow {
  day: RobinhoodMarginUtilizationDayDto;
  /** Null for the first day, which has nothing to compare with. */
  totalChange: number | null;
  equityChange: number | null;
  marginChange: number | null;
  predictionsChange: number | null;
  /** Change in the margin share, in percentage points. */
  marginShareChange: number | null;
}

function diff(now: number | null, before: number | null): number | null {
  if (now == null || before == null) {
    return null;
  }
  return Math.round((now - before) * 100) / 100;
}

/** Newest first, each row compared with the previous (older) day. Expects oldest-first input. */
export function utilizationRows(days: RobinhoodMarginUtilizationDayDto[]): UtilizationRow[] {
  const rows: UtilizationRow[] = days.map((day, i) => {
    const prev = i > 0 ? days[i - 1] : null;
    return {
      day,
      totalChange: prev ? diff(day.totalMarketValue, prev.totalMarketValue) : null,
      equityChange: prev ? diff(day.equity, prev.equity) : null,
      marginChange: prev ? diff(day.marginUsed, prev.marginUsed) : null,
      predictionsChange: prev ? diff(day.predictions, prev.predictions) : null,
      marginShareChange: prev ? diff(day.marginPercent, prev.marginPercent) : null,
    };
  });
  return rows.reverse();
}

/** Tone for the margin share: how much of the holdings is borrowed. */
export function shareTone(marginPercent: number): 'good' | 'watch' | 'warn' | 'danger' {
  if (marginPercent >= 65) {
    return 'danger';
  }
  if (marginPercent >= 55) {
    return 'warn';
  }
  if (marginPercent >= 45) {
    return 'watch';
  }
  return 'good';
}
