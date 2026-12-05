import { RobinhoodMarginHistoryPointDto, RobinhoodMarginPositionLineDto } from '../models/finance.models';
import { lineChange, marginSteps } from './margin-changes';

function line(symbol: string, quantity: number, value: number, ratio: number): RobinhoodMarginPositionLineDto {
  return {
    symbol,
    kind: 'STOCK',
    quantity,
    price: value / quantity,
    value,
    ratioPercent: ratio,
    ratioIsDefault: false,
    requirement: Math.round(value * ratio) / 100,
  };
}

function point(date: string, lines: RobinhoodMarginPositionLineDto[], portfolio: number, used: number): RobinhoodMarginHistoryPointDto {
  const requirement = Math.round(lines.reduce((s, l) => s + l.requirement, 0) * 100) / 100;
  const buffer = Math.round((portfolio - requirement) * 100) / 100;
  return {
    capturedAt: `${date}T03:00:00Z`,
    snapshotDate: date,
    captureKind: 'SCHEDULED',
    portfolioValue: portfolio,
    equityValue: lines.reduce((s, l) => s + l.value, 0),
    marginUsed: used,
    maintenanceRequirement: requirement,
    bufferAmount: buffer,
    bufferPercent: Math.round((buffer / portfolio) * 10000) / 100,
    riskStatus: 'LOW',
    riskLabel: 'Low risk',
    lines,
  };
}

describe('margin changes', () => {
  it('splits a requirement change into trades, price moves and ratio changes that add up', () => {
    const before = line('SNDK', 100, 10000, 30); // $100 a share, requirement 3000
    const after = line('SNDK', 150, 18000, 35); // $120 a share, requirement 6300
    const c = lineChange(before, after);
    expect(c.quantityChange).toBe(50);
    expect(c.tradeEffect).toBe(1750); // 50 × $100 × 35%
    expect(c.priceEffect).toBe(1050); // 150 × $20 × 35%
    expect(c.ratioEffect).toBe(500); // 100 × $100 × 5%
    expect(c.total).toBe(3300);
    expect(c.tradeEffect + c.priceEffect + c.ratioEffect).toBe(c.total);
  });

  it('treats a new position as all trade effect and a sold one as all trade effect too', () => {
    const bought = lineChange(undefined, line('MU', 2, 1500, 30));
    expect(bought.tradeEffect).toBe(450);
    expect(bought.priceEffect).toBe(0);
    const sold = lineChange(line('MU', 2, 1500, 30), undefined);
    expect(sold.tradeEffect).toBe(-450);
    expect(sold.total).toBe(-450);
  });

  it('builds steps newest first with what moved the requirement', () => {
    const d1 = point('2026-12-01', [line('SNDK', 100, 10000, 30)], 5000, 5000);
    const d2 = point('2026-12-02', [line('SNDK', 100, 9000, 30)], 4000, 5000);
    const d3 = point('2026-12-03', [line('SNDK', 150, 13500, 30), line('ANT', 1, 125, 100)], 4000, 9625);
    const steps = marginSteps([d1, d2, d3]);
    expect(steps.length).toBe(2);
    expect(steps[0].to.snapshotDate).toBe('2026-12-03');
    expect(steps[0].marginUsedChange).toBe(4625);
    expect(steps[0].tradeTotal).toBe(1350 + 125); // 50 more SNDK at $90 × 30%, plus the new ANT share
    expect(steps[0].lines[0].symbol).toBe('SNDK');
    expect(steps[1].priceTotal).toBe(-300); // price fell $10 a share on 100 shares at 30%
    expect(steps[1].requirementChange).toBe(-300);
  });
});
