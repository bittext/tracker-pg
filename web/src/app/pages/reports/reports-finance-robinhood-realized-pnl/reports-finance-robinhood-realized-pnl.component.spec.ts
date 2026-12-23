import { RobinhoodBrokerCloseDto } from '../../../models/finance.models';
import { displaySymbol, monthBars, summarize, toRow } from './reports-finance-robinhood-realized-pnl.component';

function close(over: Partial<RobinhoodBrokerCloseDto>): RobinhoodBrokerCloseDto {
  return {
    executedAt: '2026-12-21T09:47:18Z',
    accountSuffix: '3370',
    accountLabel: 'Individual',
    symbol: 'MRNA',
    side: 'sell',
    quantity: 200,
    realizedPnl: 250,
    matched: true,
    price: 243.65,
    assetType: 'stock',
    fillSymbol: 'MRNA',
    orderType: 'limit',
    ...over,
  };
}

describe('Realized P&L rows', () => {
  it('derives opening cost, closing proceeds and percent the way Robinhood shows them', () => {
    const row = toRow(close({}), 0);
    expect(row.closed).toBe(48730);
    expect(row.opened).toBe(-48480);
    expect(row.percent!).toBeCloseTo(0.52, 2);
    expect(row.type).toBe('Limit');
  });

  it('uses the per-contract price for options and labels the contract', () => {
    const row = toRow(
      close({
        symbol: 'MRNA',
        quantity: 4,
        price: 6300,
        realizedPnl: 600,
        assetType: 'option',
        fillSymbol: 'MRNA $270 CALL 2027-04-16',
      }),
      0,
    );
    expect(row.symbol).toBe('MRNA $270 Call 4/16/27');
    expect(row.closed).toBe(25200);
    expect(row.opened).toBe(-24600);
    expect(row.percent!).toBeCloseTo(2.44, 2);
  });

  it('treats an expired option as closed for nothing', () => {
    const row = toRow(close({ side: '', price: 0, quantity: 9, realizedPnl: -9450, assetType: 'option', fillSymbol: null }), 0);
    expect(row.side).toBe('Expired');
    expect(row.closed).toBe(0);
    expect(row.opened).toBe(-9450);
    expect(displaySymbol(close({ fillSymbol: null }), true)).toBe('MRNA option');
  });
});

describe('Realized P&L summary', () => {
  it('counts break-even as a win and divides gains by losses', () => {
    const rows = [
      toRow(close({ realizedPnl: 300 }), 0),
      toRow(close({ realizedPnl: 0 }), 1),
      toRow(close({ realizedPnl: -100 }), 2),
      toRow(close({ realizedPnl: -50 }), 3),
    ];
    const s = summarize(rows, 0.0078853355777021);
    expect(s.realized).toBe(150);
    expect(s.trades).toBe(4);
    expect(s.profitRate).toBe(50);
    expect(s.profitFactor).toBe(2);
    expect(s.avgPerTrade).toBe(37.5);
    expect(s.returnPct!).toBeCloseTo(0.7885, 4);
  });

  it('buckets closes by month', () => {
    const bars = monthBars(
      [
        toRow(close({ executedAt: '2026-12-10T18:00:00Z', realizedPnl: 100 }), 0),
        toRow(close({ executedAt: '2026-12-11T18:00:00Z', realizedPnl: -40 }), 1),
        toRow(close({ executedAt: '2026-02-11T18:00:00Z', realizedPnl: 3593 }), 2),
      ],
      2026,
    );
    expect(bars.length).toBe(12);
    expect(bars[11].value).toBe(60);
    expect(bars[11].trades).toBe(2);
    expect(bars[1].value).toBe(3593);
  });
});
