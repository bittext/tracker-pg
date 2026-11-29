/**
 * Individual (3370): why Robinhood "YTD realized" ($191,814.01) is larger than "YTD" ($140,177.38).
 * Sources: Robinhood realized P&L (weekly buckets and per-trade history, Jan 1 to Nov 29 2026), filled stock and option orders,
 * open option positions and the portfolio breakdown. All figures were read from the account on Nov 29 2026.
 */
export const YTD_REALIZED = 191814.01;
export const YTD_PNL = 140177.38;
export const YTD_GAP = YTD_REALIZED - YTD_PNL;

export interface YtdBridgeRow {
  label: string;
  amount: number;
  note: string;
  /** Verified from account data; false means the amount is what is left over. */
  verified: boolean;
}

/** From YTD realized down to YTD. The rows add up to the gap. */
export const YTD_BRIDGE: YtdBridgeRow[] = [
  {
    label: 'Prediction (event contract) trades',
    amount: -19445.39,
    note: '714 closed trades between Oct 4 and Nov 23. The realized figure leaves them out.',
    verified: true,
  },
  {
    label: 'Open MRNA calls (10, expire Dec 11)',
    amount: -568,
    note: 'Cost $20,118, current value $19,550. Unrealized, so not in realized.',
    verified: true,
  },
  {
    label: 'Stock order fees, 2026',
    amount: -460.23,
    note: 'Option fees are not exposed by the data source.',
    verified: true,
  },
  {
    label: 'Not attributable from the data available',
    amount: -31163.01,
    note: 'No transfer ledger, dividend, interest, margin-interest or portfolio-value history was available to split this.',
    verified: false,
  },
];

export const YTD_TRADE_SPLIT: { label: string; trades: number; amount: number; note: string }[] = [
  { label: 'Stocks, options, crypto', trades: 266, amount: 191814.01, note: 'Equals YTD realized exactly' },
  { label: 'Prediction (event contracts)', trades: 714, amount: -19445.39, note: 'Oct 4 to Nov 23 only' },
  { label: 'All closed trades', trades: 980, amount: 172368.62, note: '' },
];

export const YTD_RULED_OUT: string[] = [
  'Gains carried over from 2025: no option closed in 2026 was opened in 2025, and the account held no meaningful stock position on Jan 1 (net -1 HOOD share).',
  'Crypto: realized crypto is about -$273 for the year.',
  'A different trade list: the weekly realized buckets and the per-trade history match to the cent (Nov 16 week: 9 stock and option trades, -$17,322.28, with 120 more prediction trades sitting outside it).',
];
