import {
  OddsRow,
  describeContract,
  edgeCents,
  encodeContract,
  oddsQuery,
  priceError,
  verdictClass,
  verdictLabel,
} from './predict-odds.util';

function row(patch: Partial<OddsRow>): OddsRow {
  return { id: 1, kind: 'above', strike: null, low: null, high: null, yes: null, ...patch };
}

describe('predict odds util', () => {
  it('encodes complete rows the way the server parses them', () => {
    expect(encodeContract(row({ kind: 'above', strike: 48000, yes: 30 }))).toBe('above:48000:30');
    expect(encodeContract(row({ kind: 'below', strike: 46500, yes: 15.5 }))).toBe('below:46500:15.5');
    expect(encodeContract(row({ kind: 'between', low: 46800, high: 48000, yes: 35 }))).toBe(
      'between:46800-48000:35',
    );
  });

  it('leaves the price blank when none is given', () => {
    expect(encodeContract(row({ kind: 'above', strike: 48000 }))).toBe('above:48000:');
  });

  it('skips incomplete or backwards rows', () => {
    expect(encodeContract(row({ kind: 'above' }))).toBeNull();
    expect(encodeContract(row({ kind: 'above', strike: 0 }))).toBeNull();
    expect(encodeContract(row({ kind: 'between', low: 48000, high: 46800 }))).toBeNull();
    expect(encodeContract(row({ kind: 'between', low: 46800 }))).toBeNull();
  });

  it('builds the query with only the usable contracts', () => {
    const query = oddsQuery(
      [row({ strike: 48000, yes: 30 }), row({ id: 2 }), row({ id: 3, kind: 'below', strike: 46500 })],
      { bankroll: 500, feeCents: 1, minEdgeCents: 5 },
    );
    expect(query['c']).toEqual(['above:48000:30', 'below:46500:']);
    expect(query['bankroll']).toBe('500');
    expect(query['fee']).toBe('1');
    expect(query['minEdge']).toBe('5');
  });

  it('omits bankroll when blank or zero', () => {
    expect(oddsQuery([], { bankroll: null, feeCents: 0, minEdgeCents: 5 })['bankroll']).toBeUndefined();
    expect(oddsQuery([], { bankroll: 0, feeCents: 0, minEdgeCents: 5 })['bankroll']).toBeUndefined();
  });

  it('flags prices outside 1 to 99 cents', () => {
    expect(priceError(row({ yes: 30 }))).toBeNull();
    expect(priceError(row({ yes: null }))).toBeNull();
    expect(priceError(row({ yes: 0 }))).not.toBeNull();
    expect(priceError(row({ yes: 100 }))).not.toBeNull();
  });

  it('describes contracts', () => {
    expect(describeContract({ kind: 'above', strike: 48000, low: null, high: null })).toBe('Above $48,000');
    expect(describeContract({ kind: 'below', strike: 46500, low: null, high: null })).toBe('Below $46,500');
    expect(describeContract({ kind: 'between', strike: null, low: 46800, high: 48000 })).toBe(
      '$46,800 – $48,000',
    );
  });

  it('labels verdicts and edge', () => {
    expect(verdictLabel('BUY_YES')).toBe('Buy Yes');
    expect(verdictLabel('BUY_NO')).toBe('Buy No');
    expect(verdictLabel('SKIP')).toBe('Skip');
    expect(verdictLabel(null)).toBe('—');
    expect(verdictClass('BUY_NO')).toBe('odds__verdict--buy');
    expect(verdictClass('SKIP')).toBe('odds__verdict--skip');
    expect(edgeCents({ bestEv: 0.0821 })).toBe(8.2);
    expect(edgeCents({ bestEv: null })).toBeNull();
  });
});
