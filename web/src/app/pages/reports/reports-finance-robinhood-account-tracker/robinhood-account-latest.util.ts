import { RobinhoodRhDailyTrackerReportDto } from '../../../models/finance.models';

/** The newest known value for one account, and the last official close to compare it with. */
export interface AccountLatestValue {
  at: string;
  value: number;
  kind: 'CLOSE' | 'LIVE';
  /** Value at the last official 9 PM CT close before this reading; null when there is none yet. */
  priorClose: number | null;
  /** Snapshot this reading came from, for opening its holdings detail. */
  snapshotId: number;
}

/**
 * Newest reading for an account across official closes, hourly captures and manual captures.
 * A live capture taken after a close is compared with that close.
 */
export function latestForAccount(
  daily: RobinhoodRhDailyTrackerReportDto | null | undefined,
  suffix: string,
): AccountLatestValue | null {
  let best: AccountLatestValue | null = null;
  const consider = (candidate: AccountLatestValue): void => {
    if (!best || new Date(candidate.at).getTime() >= new Date(best.at).getTime()) {
      best = candidate;
    }
  };
  for (const day of daily?.days ?? []) {
    const priorClose = day.priorPull?.accounts.find((a) => a.accountSuffix === suffix)?.totalAccountValue ?? null;
    const cell = day.accounts.find((a) => a.accountSuffix === suffix);
    if (cell && day.hasScheduledSnapshot && day.snapshotAt) {
      consider({
        at: day.snapshotAt,
        value: cell.totalAccountValue,
        kind: 'CLOSE',
        priorClose: day.hasPreviousScheduledSnapshot ? cell.totalAccountValue - cell.totalChangeFromPrevious : priorClose,
        snapshotId: cell.snapshotId,
      });
    }
    for (const cap of [...(day.intradayCaptures ?? []), ...(day.manualCaptures ?? [])]) {
      const acct = cap.accounts.find((a) => a.accountSuffix === suffix);
      if (!acct) {
        continue;
      }
      const afterClose =
        !!cell && day.hasScheduledSnapshot && !!day.snapshotAt && new Date(cap.capturedAt) > new Date(day.snapshotAt);
      consider({
        at: cap.capturedAt,
        value: acct.totalAccountValue,
        kind: 'LIVE',
        priorClose: afterClose && cell ? cell.totalAccountValue : priorClose,
        snapshotId: acct.snapshotId,
      });
    }
  }
  return best;
}
