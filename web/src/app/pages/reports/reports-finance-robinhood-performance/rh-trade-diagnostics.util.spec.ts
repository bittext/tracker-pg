import {
  DiagTrade,
  concentration,
  fromBrokerCloses,
  fromPredictCloses,
  insights,
  monthRows,
  predictDetail,
  sizeBuckets,
  summaryByClass,
  symbolRows,
  tradeStats,
} from './rh-trade-diagnostics.util';

let seq = 0;
function trade(patch: Partial<DiagTrade>): DiagTrade {
  seq++;
  const at = patch.at ?? new Date(Date.UTC(2026, 9, 1, 15, seq)).toISOString();
  return {
    at,
    day: at.slice(0, 10),
    month: at.slice(0, 7),
    cls: 'stock',
    symbol: 'AAA',
    pnl: 0,
    notional: null,
    price: null,
    accountSuffix: '3370',
    ...patch,
  };
}

describe('rh trade diagnostics', () => {
  it('computes win rate, profit factor and break-even win rate', () => {
    const s = tradeStats([{ pnl: 100 }, { pnl: 100 }, { pnl: -300 }, { pnl: 0 }]);
    expect(s.n).toBe(4);
    expect(s.net).toBe(-100);
    expect(s.winRate).toBeCloseTo(66.67, 1);
    expect(s.avgWin).toBe(100);
    expect(s.avgLoss).toBe(-300);
    expect(s.profitFactor).toBeCloseTo(0.667, 2);
    expect(s.breakEvenWinRate).toBe(75);
    expect(s.best).toBe(100);
    expect(s.worst).toBe(-300);
  });

  it('leaves ratios empty when there are no losses or no wins', () => {
    const s = tradeStats([{ pnl: 50 }]);
    expect(s.profitFactor).toBeNull();
    expect(s.breakEvenWinRate).toBeNull();
    expect(tradeStats([]).winRate).toBeNull();
  });

  it('maps broker closes and event-contract closes, dropping rows without a date', () => {
    const broker = fromBrokerCloses([
      { executedAt: '2026-10-01T15:00:00Z', accountSuffix: '3370', accountLabel: null, symbol: 'MRVL', side: 'sell', quantity: 10, realizedPnl: -50, matched: true, price: 200, assetType: 'stock' },
      { executedAt: '2026-10-02T15:00:00Z', accountSuffix: '3370', accountLabel: null, symbol: 'ANT', side: 'sell', quantity: 2, realizedPnl: 80, matched: true, price: 1500, assetType: 'option' },
      { executedAt: null, accountSuffix: '3370', accountLabel: null, symbol: 'X', side: 'sell', quantity: 1, realizedPnl: 1, matched: true },
    ]);
    expect(broker.length).toBe(2);
    expect(broker[0].cls).toBe('stock');
    expect(broker[0].notional).toBe(2000);
    expect(broker[1].cls).toBe('option');
    expect(broker[1].notional).toBe(3000);

    const predict = fromPredictCloses([
      { id: 1, accountSuffix: '3370', accountLabel: 'Individual', closedAt: '2026-10-05T18:00:00Z', quantity: 100, price: 0.4, realized: -20, label: null },
    ]);
    expect(predict[0].cls).toBe('predict');
    expect(predict[0].notional).toBeCloseTo(40, 6);
    expect(predict[0].month).toBe('2026-10');
  });

  it('groups by class', () => {
    const rows = summaryByClass([
      trade({ cls: 'stock', pnl: -10 }),
      trade({ cls: 'option', pnl: 30 }),
      trade({ cls: 'option', pnl: -5 }),
    ]);
    expect(rows.map((r) => r.cls)).toEqual(['option', 'stock']);
    expect(rows[0].net).toBe(25);
  });

  it('measures how much the worst and best trades matter', () => {
    const list = [-100, -90, -10, -10, 20, 30, 300].map((pnl) => trade({ pnl }));
    const c = concentration(list, 2);
    expect(c.worst.map((t) => t.pnl)).toEqual([-100, -90]);
    expect(c.worstSum).toBe(-190);
    expect(c.netWithoutWorst).toBe(c.net + 190);
    expect(c.worstShareOfLosses).toBeCloseTo((190 / 210) * 100, 4);
    expect(c.best[0].pnl).toBe(300);
    expect(c.bestShareOfGains).toBeCloseTo((330 / 350) * 100, 4);
  });

  it('buckets by close size and labels the cut-offs', () => {
    const rows = sizeBuckets(
      [
        trade({ notional: 5_000, pnl: 10 }),
        trade({ notional: 15_000, pnl: -5 }),
        trade({ notional: 70_000, pnl: -100 }),
        trade({ notional: null, pnl: 999 }),
      ],
      [10_000, 30_000, 60_000],
    );
    expect(rows.map((r) => r.label)).toEqual(['Under $10k', '$10k to $30k', '$30k to $60k', '$60k and over']);
    expect(rows.map((r) => r.n)).toEqual([1, 1, 0, 1]);
    expect(rows[3].net).toBe(-100);
  });

  it('flags a name with a long run of losses and a net loss', () => {
    const list = [
      ...[1, 2, 3, 4, 5].map((i) => trade({ symbol: 'BAD', pnl: -10, at: `2026-10-0${i}T15:00:00Z` })),
      trade({ symbol: 'OK', pnl: -10, at: '2026-10-01T15:00:00Z' }),
      trade({ symbol: 'OK', pnl: 40, at: '2026-10-02T15:00:00Z' }),
    ];
    const rows = symbolRows(list);
    expect(rows[0].symbol).toBe('BAD');
    expect(rows[0].maxLossStreak).toBe(5);
    expect(rows[0].flagged).toBeTrue();
    expect(rows.find((r) => r.symbol === 'OK')?.flagged).toBeFalse();
  });

  it('builds a month matrix by class', () => {
    const rows = monthRows([
      trade({ cls: 'stock', pnl: -20, at: '2026-09-10T15:00:00Z' }),
      trade({ cls: 'option', pnl: 50, at: '2026-09-11T15:00:00Z' }),
      trade({ cls: 'predict', pnl: -5, at: '2026-10-02T15:00:00Z' }),
    ]);
    expect(rows.map((r) => r.month)).toEqual(['2026-09', '2026-10']);
    expect(rows[0]).toEqual(jasmine.objectContaining({ stock: -20, option: 50, predict: 0, total: 30, n: 2 }));
    expect(rows[1].predict).toBe(-5);
  });

  it('splits prediction-market closes by how they ended', () => {
    const detail = predictDetail([
      trade({ cls: 'predict', price: 1, pnl: 300, day: '2026-10-01' }),
      trade({ cls: 'predict', price: 0, pnl: -600, day: '2026-10-01' }),
      trade({ cls: 'predict', price: 0.8, pnl: 50, day: '2026-10-02' }),
      trade({ cls: 'predict', price: 0.2, pnl: -40, day: '2026-10-02' }),
      trade({ cls: 'stock', pnl: 1 }),
    ]);
    expect(detail).not.toBeNull();
    expect(detail?.exits.map((e) => e.n)).toEqual([1, 1, 1, 1]);
    expect(detail?.activeDays).toBe(2);
    expect(detail?.tradesPerDay).toBe(2);
    expect(detail?.worstDay).toEqual({ day: '2026-10-01', net: -300 });
    expect(predictDetail([trade({ cls: 'stock' })])).toBeNull();
  });

  it('writes findings for oversized losers and prediction markets', () => {
    const stocks = [
      trade({ cls: 'stock', symbol: 'BIG', pnl: -80_000, notional: 400_000 }),
      trade({ cls: 'stock', symbol: 'BIG2', pnl: -70_000, notional: 300_000 }),
      trade({ cls: 'stock', symbol: 'BIG3', pnl: -5_000, notional: 90_000 }),
      trade({ cls: 'stock', symbol: 'BIG4', pnl: -1_000, notional: 80_000 }),
      ...Array.from({ length: 8 }, (_, i) => trade({ cls: 'stock', symbol: `S${i}`, pnl: 3_000, notional: 5_000 })),
    ];
    const predict = Array.from({ length: 40 }, (_, i) =>
      trade({ cls: 'predict', symbol: 'Predict', pnl: i % 3 === 0 ? -600 : 300, price: i % 3 === 0 ? 0 : 1 }),
    );
    const found = insights([...stocks, ...predict]);
    expect(found.some((f) => f.text.includes('two worst stock trades'))).toBeTrue();
    expect(found.some((f) => f.text.includes('$60k or more'))).toBeTrue();
    expect(found.some((f) => f.text.includes('Prediction markets need'))).toBeTrue();
  });
});
