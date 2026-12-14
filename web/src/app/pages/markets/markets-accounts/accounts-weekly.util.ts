import { RobinhoodRhDailyTrackerReportDto } from '../../../models/finance.models';
import { latestForAccount } from '../../reports/reports-finance-robinhood-account-tracker/robinhood-account-latest.util';

/** One week (Monday to Sunday) of an account, or of all accounts together. */
export interface AccountWeek {
  /** Monday of the week (or first of the month for monthly rows), YYYY-MM-DD. */
  weekOf: string;
  /** Value at the end of the previous week; null for the first week on record. */
  start: number | null;
  /** Value at the week's last close (or the live reading for the current week). */
  end: number;
  added: number;
  removed: number;
  /** Market gain or loss for the week, after deposits and withdrawals. */
  change: number;
  /** change as a percent of start; null when there is no start. */
  changePct: number | null;
  /** True when the end value is a live capture after the last 9 PM CT close. */
  live: boolean;
}

function mondayOf(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(y!, (m ?? 1) - 1, d ?? 1));
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

/**
 * Weekly progress from the Daily Tracker's 9 PM CT closes, oldest first. With a suffix it follows that one
 * account; without, all accounts together. The current week ends at the newest live capture when one is
 * newer than the last close.
 */
export function buildAccountWeeks(
  daily: RobinhoodRhDailyTrackerReportDto | null | undefined,
  suffix: string | null,
  period: 'week' | 'month' = 'week',
): AccountWeek[] {
  // The key of the period a date falls in: its Monday for weeks, the first of the month for months.
  const keyOf = (isoDate: string): string => (period === 'month' ? `${isoDate.slice(0, 7)}-01` : mondayOf(isoDate));
  const closes = (daily?.days ?? [])
    .filter((d) => d.hasScheduledSnapshot)
    .map((d) => {
      if (suffix) {
        const cell = d.accounts.find((a) => a.accountSuffix === suffix);
        return cell
          ? {
              date: d.snapshotDate,
              total: cell.totalAccountValue,
              prev: d.hasPreviousScheduledSnapshot ? cell.totalAccountValue - cell.totalChangeFromPrevious : null,
              added: cell.periodAdded,
              removed: cell.periodRemoved,
              change: cell.periodValueChange,
            }
          : null;
      }
      return {
        date: d.snapshotDate,
        total: d.combinedTotal,
        prev: d.hasPreviousScheduledSnapshot ? d.combinedTotal - d.combinedTotalChangeFromPrevious : null,
        added: d.combinedPeriodAdded,
        removed: d.combinedPeriodRemoved,
        change: d.combinedPeriodValueChange,
      };
    })
    .filter((d): d is NonNullable<typeof d> => d != null)
    .sort((a, b) => a.date.localeCompare(b.date));

  const byWeek = new Map<string, typeof closes>();
  for (const c of closes) {
    const key = keyOf(c.date);
    byWeek.set(key, [...(byWeek.get(key) ?? []), c]);
  }

  const weeks: AccountWeek[] = [];
  let prevEnd: number | null = null;
  for (const [weekOf, days] of byWeek) {
    const end = days[days.length - 1]!.total;
    const start = prevEnd ?? days[0]!.prev;
    const change = days.reduce((sum, d) => sum + d.change, 0);
    weeks.push({
      weekOf,
      start,
      end,
      added: days.reduce((sum, d) => sum + d.added, 0),
      removed: days.reduce((sum, d) => sum + d.removed, 0),
      change,
      changePct: start ? (change / start) * 100 : null,
      live: false,
    });
    prevEnd = end;
  }

  // A live capture newer than the last close moves the current week's end value.
  const last = weeks[weeks.length - 1];
  if (last) {
    const suffixes = suffix ? [suffix] : (daily?.accounts ?? []).map((a) => a.accountSuffix);
    let liveValue = 0;
    let extra = 0;
    let newest = 0;
    let anyLive = false;
    for (const s of suffixes) {
      const latest = latestForAccount(daily, s);
      if (!latest) {
        continue;
      }
      liveValue += latest.value;
      if (latest.kind === 'LIVE' && latest.priorClose != null) {
        anyLive = true;
        extra += latest.value - latest.priorClose;
        newest = Math.max(newest, new Date(latest.at).getTime());
      }
    }
    if (anyLive) {
      const liveWeek = keyOf(new Date(newest).toLocaleDateString('en-CA', { timeZone: 'America/Chicago' }));
      if (liveWeek === last.weekOf) {
        last.end = liveValue;
        last.change += extra;
        last.changePct = last.start ? (last.change / last.start) * 100 : null;
        last.live = true;
      }
    }
  }
  return weeks;
}
