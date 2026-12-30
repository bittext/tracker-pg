import {
  RobinhoodRhDailySnapshotHoldingDto,
  RobinhoodRhDayTapePointDto,
  RobinhoodRhHoldingDto,
} from '../../../models/finance.models';
import { contractNames, holdingsNow, positionStory, tapeStory } from './robinhood-snapshot-story.util';

function holding(over: Partial<RobinhoodRhHoldingDto> = {}): RobinhoodRhHoldingDto {
  return {
    symbol: 'NVDA',
    positionType: 'option',
    quantity: 3,
    averageBuyPrice: 16.4,
    currentUnitPrice: 17.25,
    marketValue: 5175,
    costBasis: 4920,
    unrealizedPnL: 255,
    optionType: 'long',
    ...over,
  };
}

const closed: RobinhoodRhDailySnapshotHoldingDto = {
  holding: holding({ quantity: 0, marketValue: 0 }),
  quantityChange: -3,
  currentUnitPriceChange: null,
  marketValueChange: -5175,
  exited: true,
};

function point(over: Partial<RobinhoodRhDayTapePointDto> = {}): RobinhoodRhDayTapePointDto {
  return {
    snapshotId: 1,
    snapshotAt: '2026-12-29T16:00:00Z',
    captureKind: 'INTRADAY',
    totalAccountValue: 6616.51,
    cashBalance: 6616.51,
    equityMarketValue: 0,
    valueChange: -30.17,
    cashBalanceChange: 5144.83,
    equityMarketValueChange: null,
    trades: [],
    holdingMoves: [closed],
    flows: [],
    ...over,
  };
}

describe('snapshot story', () => {
  it('explains a closed option position in plain words', () => {
    const s = tapeStory(point());
    expect(s.positions[0].action).toBe('Closed');
    expect(s.positions[0].position).toBe('NVDA option');
    expect(s.positions[0].detail).toBe('3 contracts, previously worth $5,175.00');
    expect(s.positions[0].tone).toBe(0);
    expect(s.cash).toBe('Cash went from $1,471.68 to $6,616.51');
    expect(s.now).toBe('All in cash');
  });

  it('folds a matching fill into the position line', () => {
    const s = tapeStory(
      point({
        trades: [
          {
            symbol: 'NVDA $135 CALL 2027-03-19',
            side: 'sell',
            orderType: 'limit',
            quantity: 3,
            averagePrice: 17.15,
            limitPrice: null,
            state: 'filled',
            executedAt: '2026-12-29T15:49:47Z',
            accountSuffix: '2835',
            accountLabel: null,
          },
        ],
      }),
    );
    expect(s.trades).toEqual([]);
    expect(s.positions[0].position).toBe('NVDA $135 call (expires Mar 19, 2027)');
    expect(s.positions[0].detail).toContain('sold at $17.15');
  });

  it('describes price moves and new positions', () => {
    const up = positionStory({ holding: holding(), quantityChange: null, currentUnitPriceChange: 0.1, marketValueChange: 30, exited: false });
    expect(up.action).toBe('Went up');
    expect(up.detail).toBe('$30.00 (price up $0.10), now worth $5,175.00');
    const opened = positionStory({
      holding: holding({ symbol: 'SNDK', positionType: 'equity', quantity: 1, marketValue: 86 }),
      quantityChange: 1,
      currentUnitPriceChange: null,
      marketValueChange: 86,
      exited: false,
    });
    expect(opened.action).toBe('Opened');
    expect(opened.detail).toBe('1 share, now worth $86.00');
  });

  it('does not call an options-only account all cash', () => {
    expect(holdingsNow(6646.68, 1471.68)).toBe('Holding $1,471.68 cash and $5,175.00 invested');
  });

  it('reuses a contract name learned from a fill elsewhere in the day', () => {
    const sold: RobinhoodRhDailySnapshotHoldingDto = { ...closed, holding: holding({ quantity: 0, marketValue: 0, positionKey: 'k1' }) };
    const fill = { symbol: 'NVDA $135 CALL 2027-03-19', side: 'sell', orderType: 'limit', quantity: 3, averagePrice: 17.15, limitPrice: null, state: 'filled', executedAt: '2026-12-29T15:49:47Z', accountSuffix: '2835', accountLabel: null };
    const names = contractNames([point({ trades: [fill], holdingMoves: [sold] })]);
    const earlier = positionStory({ holding: holding({ positionKey: 'k1' }), quantityChange: null, currentUnitPriceChange: 0.1, marketValueChange: 30, exited: false }, names);
    expect(earlier.position).toBe('NVDA $135 call (expires Mar 19, 2027)');
  });

  it('says when nothing changed', () => {
    expect(tapeStory(point({ valueChange: null, cashBalanceChange: null, holdingMoves: [] })).quiet).toBe('No change');
  });
});
