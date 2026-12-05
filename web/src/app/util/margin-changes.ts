import { RobinhoodMarginHistoryPointDto, RobinhoodMarginPositionLineDto } from '../models/finance.models';

/** How one holding moved the maintenance requirement between two captures. */
export interface MarginLineChange {
  symbol: string;
  /** Shares (or contracts) added or removed; positive means bought. */
  quantityChange: number;
  /** Requirement change from buying or selling at the earlier price. */
  tradeEffect: number;
  /** Requirement change from the price moving on the position held now. */
  priceEffect: number;
  /** Requirement change from Robinhood changing the ratio. */
  ratioEffect: number;
  total: number;
}

export interface MarginStep {
  from: RobinhoodMarginHistoryPointDto;
  to: RobinhoodMarginHistoryPointDto;
  portfolioChange: number;
  marginUsedChange: number;
  requirementChange: number;
  bufferChange: number;
  /** Change in buffer as a share of account value, in percentage points. */
  bufferPercentChange: number;
  tradeTotal: number;
  priceTotal: number;
  ratioTotal: number;
  lines: MarginLineChange[];
}

const round2 = (n: number): number => Math.round(n * 100) / 100;

function unitValue(line: RobinhoodMarginPositionLineDto | undefined): number {
  if (!line || !line.quantity) {
    return 0;
  }
  return line.value / line.quantity;
}

/**
 * Splits the change in each holding's requirement (value × ratio) into three parts that add up exactly:
 * trades at the old price, price moves on the new position, and ratio changes on the old position.
 */
export function lineChange(
  before: RobinhoodMarginPositionLineDto | undefined,
  after: RobinhoodMarginPositionLineDto | undefined,
): MarginLineChange {
  const q0 = before?.quantity ?? 0;
  const q1 = after?.quantity ?? 0;
  const r0 = (before?.ratioPercent ?? after?.ratioPercent ?? 0) / 100;
  const r1 = (after?.ratioPercent ?? before?.ratioPercent ?? 0) / 100;
  // A position that did not exist has no earlier price; one that was sold has no later price.
  const p1 = after ? unitValue(after) : unitValue(before);
  const p0 = before ? unitValue(before) : p1;
  const tradeEffect = (q1 - q0) * p0 * r1;
  const priceEffect = q1 * (p1 - p0) * r1;
  const ratioEffect = q0 * p0 * (r1 - r0);
  const requirement0 = before?.requirement ?? 0;
  const requirement1 = after?.requirement ?? 0;
  return {
    symbol: after?.symbol ?? before?.symbol ?? '',
    quantityChange: q1 - q0,
    tradeEffect: round2(tradeEffect),
    priceEffect: round2(priceEffect),
    ratioEffect: round2(ratioEffect),
    total: round2(requirement1 - requirement0),
  };
}

/** Steps between consecutive captures, newest first; steps where nothing moved are dropped. */
export function marginSteps(points: RobinhoodMarginHistoryPointDto[]): MarginStep[] {
  const steps: MarginStep[] = [];
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1];
    const to = points[i];
    const symbols = new Set<string>([...from.lines.map((l) => l.symbol), ...to.lines.map((l) => l.symbol)]);
    const lines: MarginLineChange[] = [];
    for (const symbol of symbols) {
      const change = lineChange(
        from.lines.find((l) => l.symbol === symbol),
        to.lines.find((l) => l.symbol === symbol),
      );
      if (change.total !== 0 || change.quantityChange !== 0) {
        lines.push(change);
      }
    }
    lines.sort((a, b) => Math.abs(b.total) - Math.abs(a.total));
    steps.push({
      from,
      to,
      portfolioChange: round2(to.portfolioValue - from.portfolioValue),
      marginUsedChange: round2(to.marginUsed - from.marginUsed),
      requirementChange: round2(to.maintenanceRequirement - from.maintenanceRequirement),
      bufferChange: round2(to.bufferAmount - from.bufferAmount),
      bufferPercentChange: round2(to.bufferPercent - from.bufferPercent),
      tradeTotal: round2(lines.reduce((s, l) => s + l.tradeEffect, 0)),
      priceTotal: round2(lines.reduce((s, l) => s + l.priceEffect, 0)),
      ratioTotal: round2(lines.reduce((s, l) => s + l.ratioEffect, 0)),
      lines,
    });
  }
  return steps.reverse();
}
