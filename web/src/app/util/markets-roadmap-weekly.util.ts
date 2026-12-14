import { MarketsJourneyLiveSeriesPointDto } from '../models/markets-journey.models';

/** One calendar week (Monday to Sunday) of the roadmap's net across every account. */
export interface RoadmapWeek {
  /** Monday of the week, YYYY-MM-DD. */
  weekOf: string;
  /** Last close inside the week, YYYY-MM-DD. */
  lastClose: string;
  /** Net at the last close before the week began; null for the first week on record. */
  start: number | null;
  /** Net at the last close inside the week. */
  end: number;
  /** end - start; null when the week has nothing before it to compare with. */
  change: number | null;
  /** Share of the milestone reached at the start of the week (0-100). */
  startPct: number;
  /** Share of the milestone reached at the end of the week (0-100). */
  endPct: number;
}

function mondayOf(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(y!, (m ?? 1) - 1, d ?? 1));
  const sinceMonday = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - sinceMonday);
  return date.toISOString().slice(0, 10);
}

function pctOf(value: number, milestone: number): number {
  return milestone > 0 ? Math.max(0, Math.min(100, (value / milestone) * 100)) : 0;
}

/**
 * Weekly progress toward the milestone from the daily closes, oldest first.
 * Net includes deposits and withdrawals, the same as the rest of the roadmap.
 */
export function buildRoadmapWeeks(
  history: MarketsJourneyLiveSeriesPointDto[] | null | undefined,
  milestone: number,
  asOfDate?: string | null,
): RoadmapWeek[] {
  const points = [...(history ?? [])]
    .filter((p) => !asOfDate || p.date <= asOfDate)
    .sort((a, b) => a.date.localeCompare(b.date));
  const byWeek = new Map<string, MarketsJourneyLiveSeriesPointDto>();
  for (const p of points) {
    byWeek.set(mondayOf(p.date), p);
  }
  const weeks: RoadmapWeek[] = [];
  let prior: number | null = null;
  for (const [weekOf, last] of byWeek) {
    const end = Number(last.total);
    weeks.push({
      weekOf,
      lastClose: last.date,
      start: prior,
      end,
      change: prior == null ? null : end - prior,
      startPct: pctOf(prior ?? end, milestone),
      endPct: pctOf(end, milestone),
    });
    prior = end;
  }
  return weeks;
}
