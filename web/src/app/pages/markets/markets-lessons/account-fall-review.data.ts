/**
 * Individual (3370): why the account fell from its Aug 25 peak, and what to change. Built Dec 13 2026 from Robinhood's per-trade
 * realized history (Jun 28 to Dec 13) read through the Agentic connection: 54 option closings, 195 stock closings, 762
 * prediction-market closings and the crypto closings. Open positions and unrealized changes are not part of the trade figures.
 */
export const AF_REVIEW_DATE = '2026-12-13';
export const AF_WINDOW = 'Jun 28 to Dec 13 2026';

export const AF_PEAK = 389850;
export const AF_PEAK_DATE = 'Aug 25';
export const AF_NOW = 24600;
export const AF_NET = 73522;

export interface AfClassRow {
  label: string;
  closings: number | null;
  net: number;
  winRate: number | null;
  avgWin: number | null;
  avgLoss: number | null;
  /** Gains divided by losses. */
  ratio: number | null;
  note: string;
}

export const AF_CLASSES: AfClassRow[] = [
  { label: 'Options', closings: 54, net: 176776, winRate: 67, avgWin: null, avgLoss: null, ratio: 3.23, note: 'All of the profit. Six trades made 95% of it.' },
  { label: 'Stocks', closings: 195, net: -85796, winRate: 49, avgWin: null, avgLoss: null, ratio: 0.84, note: 'Two oversized losers and HOOD are most of the loss.' },
  { label: 'Prediction markets', closings: 762, net: -17185, winRate: 62, avgWin: 355, avgLoss: -637, ratio: null, note: 'Needs a 64% win rate to break even; the actual rate is 62%.' },
  { label: 'Crypto', closings: null, net: -273, winRate: null, avgWin: null, avgLoss: null, ratio: null, note: 'Small and not a factor.' },
];

export interface AfBar {
  label: string;
  value: number;
  note?: string;
}

/** Realized net by kind of trade. */
export const AF_CLASS_BARS: AfBar[] = [
  { label: 'Options', value: 176776 },
  { label: 'Stocks', value: -85796 },
  { label: 'Prediction markets', value: -17185 },
  { label: 'Crypto', value: -273 },
];

/** Stock closes by the cash value they closed at: the large ones lost, the small ones made money. */
export const AF_SIZE_BARS: AfBar[] = [
  { label: 'Over $60k at close', value: -101800, note: 'Includes MRVL on Sep 2 and MRNA on Oct 22.' },
  { label: 'Under $60k at close', value: 16000 },
];

export const AF_BIG_LOSSES: { date: string; symbol: string; pnl: number; size: string; note: string }[] = [
  { date: 'Sep 2', symbol: 'MRVL', pnl: -78399, size: 'about 2,366 shares, about $487k', note: 'The position was larger than the account had ever been worth at its peak.' },
  { date: 'Oct 22', symbol: 'MRNA', pnl: -77663, size: 'about $322k', note: 'Three days after a large MRNA win, the same name was sized up and reversed.' },
  { date: 'Sep 10', symbol: 'HOOD', pnl: -55109, size: '5,312 shares in two sales', note: 'Bought after a 16% one-day spike and sold 8.5% lower six days later.' },
];

/** Prediction markets: the win rate needed to break even given the average win and loss. */
export const AF_PREDICT = {
  trades: 762,
  start: 'Oct 4',
  winRate: 62,
  breakEven: 64,
  avgWin: 355,
  avgLoss: -637,
  net: -17185,
};

export const AF_PREDICT_BARS: AfBar[] = [
  { label: 'Win rate needed to break even', value: 64 },
  { label: 'Win rate actually achieved', value: 62 },
];

export interface AfCashRow {
  label: string;
  amount: number;
  note: string;
}

/** Cash taken out is bigger than the money the trading made. Approximate, Jul to Dec. */
export const AF_CASH: AfCashRow[] = [
  { label: 'Deposits', amount: 79700, note: 'Jul to Dec, approximate.' },
  { label: 'Withdrawals', amount: -217900, note: 'Jul to Dec, approximate.' },
  { label: 'Net cash taken out', amount: -138200, note: 'Deposits minus withdrawals.' },
  { label: 'Realized trading result', amount: 73522, note: 'Options +$176,776, stocks -$85,796, Predict -$17,185, crypto -$273.' },
];

export const AF_CASH_BARS: AfBar[] = [
  { label: 'Net cash taken out', value: -138200 },
  { label: 'Realized trading result', value: 73522 },
];

export interface AfPoint {
  title: string;
  text: string;
}

export const AF_WHAT_WENT_WRONG: AfPoint[] = [
  {
    title: 'Two stock positions were too big',
    text: 'MRVL on Sep 2 lost $78,399 on roughly $487k of stock, more than the account had ever been worth. MRNA on Oct 22 lost $77,663 on roughly $322k. Together with HOOD (-$55,109 on Sep 10) they are more than the whole stock loss of $85,796.',
  },
  {
    title: 'Size, not accuracy, decided the result',
    text: 'Stock closes over $60k netted -$101.8k. Everything smaller netted +$16.0k. The stock win rate was 49%, which is normal; the damage came from how much was at risk on one name.',
  },
  {
    title: 'The same name was traded again after it hurt',
    text: 'MRVL cost $153.2k across stock and options, and the trades on Oct 13 were all losers. A losing name was sized back up instead of being left alone.',
  },
  {
    title: 'The option profit was narrow',
    text: 'Options made $176,776, but six trades made 95% of it, and the account has made only about $3.3k from options since Aug 17. It is a real edge, but one that depends on a few big winners.',
  },
  {
    title: 'Prediction markets had a negative edge',
    text: 'Across 762 closings the average win was $355 and the average loss $637, so 64% wins were needed to break even. The actual rate was 62%. The result was -$17,185, before fees, from the busiest trading of the period.',
  },
  {
    title: 'More cash left the account than trading made',
    text: 'About $138k net was taken out from July to December while trading made about $73.5k. Taking out profit is fine, but it also means the account shrank by every dollar the trading did not cover.',
  },
];

export const AF_BETTER: AfPoint[] = [
  {
    title: 'December is healthier',
    text: 'Options made +$5,980 in December on small size, with no large stock loser. That is the behavior to keep.',
  },
  {
    title: 'The remaining position is concentrated',
    text: 'ANT call options (10 contracts, average cost $2,050, expiry 2027-03-19) are about 88% of the account. The account now depends on one idea.',
  },
];

export interface AfStep {
  step: string;
  rule: string;
  why: string;
}

/** Key steps, in order of how much they matter. */
export const AF_STEPS: AfStep[] = [
  { step: '1', rule: 'Cap any single stock position near $5,000.', why: 'Both big losers were $300k to $490k positions. A cap this size makes a -20% move cost about $1,000.' },
  { step: '2', rule: 'Risk 1% to 2% of the account on a trade, with a stop set before you buy.', why: 'Decide the exit first. Do not let a stock decide it for you.' },
  { step: '3', rule: 'No margin for stock positions.', why: 'Borrowed money made the large positions possible and turned drops into account-size events.' },
  { step: '4', rule: 'Two losses on one name and you are out of it for a month.', why: 'MRVL cost $153.2k and HOOD $46.1k through repeated trades on a name that had already hurt.' },
  { step: '5', rule: 'Keep options small and defined-risk, and take partial profit at about 2x.', why: 'Options are the edge, but six trades carried it. Locking in part of a win turns that into a steadier result.' },
  { step: '6', rule: 'Pause prediction markets, or cap them at a small fixed amount per week.', why: 'The edge is negative at the current win rate and size. Trading 762 times makes it worse, not better.' },
  { step: '7', rule: 'Set a weekly loss limit of 5% of the account; stop trading for the week if you hit it.', why: 'Stops a bad run from becoming a big loss.' },
  { step: '8', rule: 'Trim the ANT calls toward 20% to 25% of the account.', why: 'At 88% one idea decides the account. Reduce it so a miss is survivable.' },
  { step: '9', rule: 'Keep sweeping profits out, but out of profit, not out of the base.', why: 'Withdrawals were bigger than trading profit. Take cash out only after the account has made it.' },
  { step: '10', rule: 'Check the day-trade rule for accounts under $25,000.', why: 'The account is below that level and frequent same-day round trips can restrict it.' },
];

export interface AfResearch {
  topic: string;
  finding: string;
}

/** The market research done in the same session, as short findings. */
export const AF_RESEARCH: AfResearch[] = [
  {
    topic: 'Penny-stock swing trading (backtest)',
    finding: 'Tested dip-buy (RSI(2) under 10 above the 200-day average), pullback-to-20-day in an uptrend, and 55-day breakout, with signals on the close and fills at the next open, and costs of 0.05% to 0.5% a side. No robust edge on a penny stock. Only the dip-buy showed a thin one.',
  },
  {
    topic: 'A good trade with $25k',
    finding: 'A good setup is judged by the size of the stop, the position size and the reward-to-risk before it is entered, not by the stock chosen. The same limits are in the key steps above.',
  },
  {
    topic: 'Industries and shortages',
    finding: 'Memory for AI (HBM) is the tightest market. ASML holds all of the EUV lithography machines, TSMC about 72.5% of foundry output, and Nvidia about 70% to 80% of AI accelerators. Gas turbines and transformers have multi-year lead times.',
  },
  {
    topic: 'Cybersecurity companies',
    finding: 'Researched Tenable (including partnerships and clients), Okta and Palo Alto Networks in detail, covering the business, financials, ratings and risks.',
  },
  {
    topic: 'Bitcoin bounce',
    finding: 'The jump on Dec 12 to 13 (mark near $48.4k) was led by derivatives rather than spot buying, after the Fed raised rates to 4.00%-4.25% on Dec 9 and during ETF outflows.',
  },
];

export const AF_CAVEATS: string[] = [
  'Figures are Robinhood realized results for Jun 28 to Dec 13 2026 and do not include open positions. The drop from the $389,850 peak (Aug 25) to about $24,600 is not split into realized and unrealized parts here.',
  'Deposits and withdrawals are rounded from the period summary. The two largest stock losers are sized from the trade records and rounded.',
  'Prediction-market figures are before the Gold commission and the exchange fee.',
  'This is a review of past results, not advice. No orders were placed.',
];
