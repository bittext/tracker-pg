import { BUYING_POWER_MULTIPLIER, buyingPowerFrom, stockRoom } from './margin-buying-power';

describe('margin-buying-power', () => {
  it('works buying power out from the Robinhood sidebar figures', () => {
    const bp = buyingPowerFrom(29505.87, 20961.54);
    expect(bp.excess).toBeCloseTo(8544.33, 2);
    expect(bp.cashOnly).toBeCloseTo(8544.33, 2);
    expect(bp.stock).toBeCloseTo(34177.32, 1);
    expect(BUYING_POWER_MULTIPLIER).toBe(4);
  });

  it('stays unknown when a figure is missing', () => {
    expect(buyingPowerFrom(null, 100)).toEqual({ excess: null, cashOnly: null, stock: null });
  });

  it('shows what the excess carries at a 30% ratio', () => {
    expect(stockRoom(8544.33, 30)).toBeCloseTo(28481.1, 1);
    expect(stockRoom(8544.33, 0)).toBeNull();
    expect(stockRoom(null, 30)).toBeNull();
  });
});
