import { RobinhoodMarginPositionLineDto } from '../models/finance.models';
import { splitMarginUsed } from './margin-used-split';

function line(
  symbol: string,
  kind: 'STOCK' | 'OPTION',
  value: number,
): RobinhoodMarginPositionLineDto {
  return {
    symbol,
    kind,
    quantity: 1,
    price: value,
    value,
    ratioPercent: kind === 'OPTION' ? 100 : 30,
    ratioIsDefault: false,
    requirement: kind === 'OPTION' ? value : value * 0.3,
  };
}

describe('splitMarginUsed', () => {
  it('splits the loan across stocks by market value and leaves options at zero', () => {
    const shares = splitMarginUsed(1000, [
      line('SNDK', 'STOCK', 900),
      line('ANT', 'STOCK', 100),
      line('XYZ 2026-01-01 50 CALL', 'OPTION', 200),
    ]);
    expect(shares.find((s) => s.symbol === 'SNDK')?.marginUsed).toBe(900);
    expect(shares.find((s) => s.symbol === 'ANT')?.marginUsed).toBe(100);
    expect(shares.find((s) => s.symbol.startsWith('XYZ'))?.marginUsed).toBe(0);
    const stockSum = shares
      .filter((s) => s.kind === 'STOCK')
      .reduce((n, s) => n + s.marginUsed, 0);
    expect(stockSum).toBe(1000);
  });

  it('puts leftover cents on the largest stock so the parts add up', () => {
    const shares = splitMarginUsed(100, [line('A', 'STOCK', 1), line('B', 'STOCK', 1), line('C', 'STOCK', 1)]);
    const sum = shares.reduce((n, s) => n + s.marginUsed, 0);
    expect(sum).toBe(100);
  });

  it('returns nothing when there is no loan or no lines', () => {
    expect(splitMarginUsed(null, [line('A', 'STOCK', 10)])).toEqual([]);
    expect(splitMarginUsed(500, [])).toEqual([]);
  });
});
