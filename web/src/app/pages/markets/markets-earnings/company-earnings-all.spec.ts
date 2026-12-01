import { ALL_COMPANY_EARNINGS, findCompany } from './company-earnings-all';
import { formatEarnings, formatEarningsChange } from './earnings-format';

describe('company earnings registry', () => {
  it('has unique slugs and finds a company by slug', () => {
    const slugs = ALL_COMPANY_EARNINGS.map((c) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(findCompany('MU')?.symbol).toBe('MU');
    expect(findCompany('nope')).toBeUndefined();
  });

  it('covers the nine requested companies plus the originals', () => {
    const symbols = ALL_COMPANY_EARNINGS.map((c) => c.symbol);
    for (const s of ['MU', 'LRCX', 'AMZN', 'SPCX', 'LLY', 'META', 'TSLA', 'ANT', 'AAPL', 'AVGO', 'HOOD', 'MRVL', 'MRNA']) {
      expect(symbols).toContain(s);
    }
  });

  it('keeps each cash flow grid and quarter list consistent', () => {
    for (const c of ALL_COMPANY_EARNINGS) {
      for (const r of c.cashFlow.rows) {
        expect(r.cells.length).withContext(`${c.symbol} ${r.label}`).toBe(c.cashFlow.columns.length);
      }
      expect(c.quarters.length === 0 || c.cashFlow.rows.length > 0).withContext(c.symbol).toBeTrue();
    }
  });

  it('lets only newly public companies have no quarterly history', () => {
    const none = ALL_COMPANY_EARNINGS.filter((c) => c.quarters.length === 0).map((c) => c.symbol);
    expect(none).toEqual(['ANT']);
  });

  it('gives every outlook a next report and ratings that add up', () => {
    for (const c of ALL_COMPANY_EARNINGS.filter((x) => x.outlook)) {
      const o = c.outlook!;
      expect(o.next).withContext(c.symbol).not.toBeNull();
      expect(o.buy + o.hold + o.sell).withContext(c.symbol).toBeGreaterThan(0);
      expect(o.targetLow).toBeLessThanOrEqual(o.targetMean);
      expect(o.targetMean).toBeLessThanOrEqual(o.targetHigh);
    }
  });

  it('formats per-share values and percent changes', () => {
    expect(formatEarnings('eps', 1.894)).toBe('$1.89');
    expect(formatEarnings('eps', -0.09)).toBe('-$0.09');
    expect(formatEarningsChange('eps', 2.2, 2)).toBe('+10%');
  });
});
