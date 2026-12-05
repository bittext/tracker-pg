import { RobinhoodBrokerCloseDto } from '../models/finance.models';
import { breakdown, buildReviewTrades, drawdown, durationLabel, summarize, worstShare } from './trade-review';

function close(over: Partial<RobinhoodBrokerCloseDto>): RobinhoodBrokerCloseDto {
  return {
    executedAt: '2026-11-30T19:14:17Z',
    accountSuffix: '3370',
    accountLabel: 'Individual',
    symbol: 'ANT',
    side: 'sell',
    quantity: 1,
    realizedPnl: 0,
    matched: true,
    price: 0,
    assetType: 'stock',
    ...over,
  };
}

describe('trade-review', () => {
  it('works the cost out of proceeds and the realized gain', () => {
    const [t] = buildReviewTrades([
      close({ quantity: 240, price: 104.2, realizedPnl: 1119.99, executedAt: '2026-12-01T04:17:25Z' }),
    ]);
    expect(t.proceeds).toBeCloseTo(25008, 2);
    expect(t.cost).toBeCloseTo(23888.01, 2);
    expect(t.avgCost).toBeCloseTo(99.53, 2);
    expect(t.returnPct).toBeCloseTo(4.69, 1);
    // 04:17 UTC on Dec 1 is still Nov 30 in Chicago.
    expect(t.day).toBe('2026-11-30');
  });

  it('treats an option that expired as a total loss of what it cost', () => {
    const [t] = buildReviewTrades([
      close({ side: '', quantity: 9, price: 0, realizedPnl: -9450, assetType: 'option' }),
    ]);
    expect(t.expired).toBeTrue();
    expect(t.cost).toBeCloseTo(9450, 2);
    expect(t.returnPct).toBeCloseTo(-100, 5);
  });

  it('keeps unknown figures unknown instead of guessing', () => {
    const [t] = buildReviewTrades([close({ price: null, quantity: null, realizedPnl: 50, assetType: null })]);
    expect(t.cost).toBeNull();
    expect(t.returnPct).toBeNull();
    expect(t.kind).toBe('unknown');
  });

  it('counts whole days held from the oldest matched buy', () => {
    const [t] = buildReviewTrades([
      close({ firstBuyAt: '2026-11-20T15:00:00Z', lastBuyAt: '2026-11-25T15:00:00Z', price: 1, quantity: 1 }),
    ]);
    expect(t.heldDays).toBe(10);
    expect(durationLabel(10)).toBe('1 wk 3 d (10 d)');
    expect(durationLabel(0)).toBe('same day');
  });

  it('says why no buy was found', () => {
    const rows = buildReviewTrades([
      close({ executedAt: '2026-11-01T15:00:00Z', side: '', quantity: 1, price: 0, realizedPnl: -100, assetType: 'option' }),
      close({ executedAt: '2026-11-02T15:00:00Z', matched: false, quantity: 1, price: 5, realizedPnl: 10 }),
      close({ executedAt: '2026-11-03T15:00:00Z', matched: true, quantity: 1, price: 5, realizedPnl: -10 }),
    ]);
    expect(rows.map((r) => r.noBuyReason)).toEqual(['expired', 'no-order', 'no-buy']);
    const labels = breakdown(rows, 'held').map((g) => g.label);
    expect(labels).toEqual([
      'No buy matched: expired worthless',
      'No buy matched: no sell order listed',
      'No buy matched: no earlier buy on file',
    ]);
  });

  const sample = () =>
    buildReviewTrades([
      close({ executedAt: '2026-09-01T15:00:00Z', symbol: 'AAA', realizedPnl: 300, quantity: 1, price: 1000 }),
      close({ executedAt: '2026-09-02T15:00:00Z', symbol: 'BBB', realizedPnl: -100, quantity: 1, price: 500, assetType: 'option' }),
      close({ executedAt: '2026-10-03T15:00:00Z', symbol: 'AAA', realizedPnl: -250, quantity: 1, price: 800 }),
      close({ executedAt: '2026-10-04T15:00:00Z', symbol: 'AAA', realizedPnl: 50, quantity: 1, price: 600 }),
    ]);

  it('runs the net oldest first and sums gains and losses', () => {
    const rows = sample();
    expect(rows.map((r) => r.runningNet)).toEqual([300, 200, -50, 0]);
    const s = summarize(rows);
    expect(s.gains).toBe(350);
    expect(s.lossesTotal).toBe(-350);
    expect(s.net).toBe(0);
    expect(s.winRate).toBe(50);
    expect(s.profitFactor).toBe(1);
    expect(s.payoff).toBe(1);
  });

  it('groups by month and by symbol and the groups add back up to the whole', () => {
    const rows = sample();
    const months = breakdown(rows, 'month');
    expect(months.map((m) => m.key)).toEqual(['2026-09', '2026-10']);
    expect(months.map((m) => m.summary.net)).toEqual([200, -200]);
    const symbols = breakdown(rows, 'symbol');
    expect(symbols[0].label).toBe('BBB');
    expect(symbols.reduce((s, g) => s + g.summary.net, 0)).toBe(summarize(rows).net);
    expect(breakdown(rows, 'type').map((g) => g.label).sort()).toEqual(['Options', 'Stocks']);
  });

  it('finds the high and the fall from it', () => {
    const dd = drawdown(sample());
    expect(dd.peak).toBe(300);
    expect(dd.maxDrawdown).toBe(350);
    expect(dd.belowPeak).toBe(300);
  });

  it('measures how much of the loss the worst trades carry', () => {
    expect(worstShare(sample(), 1)).toBeCloseTo((250 / 350) * 100, 5);
  });
});
