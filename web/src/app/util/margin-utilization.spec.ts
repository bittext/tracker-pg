import { RobinhoodMarginUtilizationDayDto } from '../models/finance.models';
import { shareTone, utilizationRows } from './margin-utilization';

function day(date: string, total: number, margin: number, predictions: number | null): RobinhoodMarginUtilizationDayDto {
  return {
    date,
    capturedAt: `${date}T03:00:00Z`,
    totalMarketValue: total,
    equity: total - margin,
    predictions,
    marginUsed: margin,
    equityPercent: ((total - margin) / total) * 100,
    marginPercent: (margin / total) * 100,
    predictionsPercent: predictions == null ? null : Math.abs(predictions / total) * 100,
    source: 'ESTIMATED',
  };
}

describe('margin-utilization', () => {
  it('lists newest first with the change since the day before', () => {
    const rows = utilizationRows([
      day('2026-12-03', 70000, 40000, -1000),
      day('2026-12-04', 69721.69, 38996.88, -1272.58),
    ]);
    expect(rows.map((r) => r.day.date)).toEqual(['2026-12-04', '2026-12-03']);
    expect(rows[0].marginChange).toBeCloseTo(-1003.12, 2);
    expect(rows[0].totalChange).toBeCloseTo(-278.31, 2);
    expect(rows[0].predictionsChange).toBeCloseTo(-272.58, 2);
    expect(rows[1].marginChange).toBeNull();
  });

  it('keeps a missing Predictions change unknown', () => {
    const rows = utilizationRows([day('2026-12-03', 70000, 40000, null), day('2026-12-04', 70000, 40000, -5)]);
    expect(rows[0].predictionsChange).toBeNull();
  });

  it('tones the borrowed share', () => {
    expect(shareTone(40)).toBe('good');
    expect(shareTone(50)).toBe('watch');
    expect(shareTone(55.93)).toBe('warn');
    expect(shareTone(70)).toBe('danger');
  });
});
