/** The account has to fall this far under a milestone before climbing back counts as reaching it again. */
export const MILESTONE_RESET_DROP = 0.1;

export interface MilestoneReach {
  date: string;
  value: number;
  /** First close under the line in the drop that ended this reach; null while it still holds. */
  fellOn: string | null;
  /** Days from reaching it to falling back, or to the latest point while it still holds. */
  heldDays: number;
}

interface Point {
  date: string;
  value: number;
}

export function milestoneReaches(points: Point[], amount: number): MilestoneReach[] {
  const reset = amount * (1 - MILESTONE_RESET_DROP);
  const reaches: MilestoneReach[] = [];
  let current: MilestoneReach | null = null;
  let dipStart: string | null = null;
  for (const p of points) {
    if (!current) {
      if (p.value >= amount) {
        current = { date: p.date, value: p.value, fellOn: null, heldDays: 0 };
        reaches.push(current);
        dipStart = null;
      }
      continue;
    }
    if (p.value >= amount) {
      dipStart = null;
      continue;
    }
    dipStart ??= p.date;
    if (p.value <= reset) {
      current.fellOn = dipStart;
      current.heldDays = daysBetween(current.date, dipStart);
      current = null;
    }
  }
  if (current && points.length) {
    current.heldDays = daysBetween(current.date, points[points.length - 1].date);
  }
  return reaches;
}

function daysBetween(a: string, b: string): number {
  return Math.max(0, Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000));
}
