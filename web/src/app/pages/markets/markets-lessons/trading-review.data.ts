/**
 * Individual (3370): trading review from Robinhood realized closings, Jan 1 to Nov 30 2026.
 * 259 closings that add to +$197,078.88 (matches Robinhood YTD realized to the cent). Stock and option labels come from an
 * options-only pull of the same history. Predict event contracts and open positions are not included.
 */
/** Date this review was written (the figures below are as of this day). */
export const TR_REVIEW_DATE = '2026-11-30';
/** Individual account suffix the review covers. */
export const TR_ACCOUNT = '3370';
export const TR_STOCK_NET = -32700;
export const TR_OPTION_NET = 229800;
export const TR_NET = 197078.88;
export const TR_CLOSINGS = 259;
export const TR_GAINS = 882000;
export const TR_LOSSES = -685000;
export const TR_PEAK = 415000;

export interface TradingSplitRow {
  label: string;
  closings: number;
  net: number;
  winRate: number;
  avgWin: number;
  avgLoss: number;
  /** Gains divided by losses (profit factor). */
  ratio: number;
}

export const TR_SPLIT: TradingSplitRow[] = [
  { label: 'All closings', closings: 259, net: 197079, winRate: 57, avgWin: 5960, avgLoss: -6171, ratio: 1.29 },
  { label: 'Stocks', closings: 185, net: -32700, winRate: 55, avgWin: 5206, avgLoss: -6649, ratio: 0.94 },
  { label: 'Options', closings: 74, net: 229800, winRate: 64, avgWin: 7581, avgLoss: -4685, ratio: 2.82 },
];

export const TR_MONTHS: { month: string; net: number }[] = [
  { month: 'Apr', net: 45000 },
  { month: 'May', net: 62000 },
  { month: 'Jun', net: 36000 },
  { month: 'Jul', net: -23000 },
  { month: 'Aug', net: 249000 },
  { month: 'Sep', net: -49000 },
  { month: 'Oct', net: -36000 },
  { month: 'Nov', net: -91000 },
];

export interface TradingPoint {
  title: string;
  text: string;
}

export const TR_STRENGTHS: TradingPoint[] = [
  {
    title: 'Options selection and exits work',
    text: 'Gains divided by losses is 2.82 on 74 closings. Winners average +48% and losers -46%, and the win rate is 64%.',
  },
  {
    title: 'Conviction names paid',
    text: 'NBIS made +$195k (stock +$79k, options +$117k) and PLTR +$89k. Together they cover the whole net.',
  },
  {
    title: 'Early to mid 2026 was strong',
    text: 'April to June and August were profitable. August ran a 74% win rate and made about $249k.',
  },
];

export const TR_WHY: TradingPoint[] = [
  {
    title: 'Win rate is not the problem. Loss size is.',
    text: 'In regular hours you win 63% of stock closings and still lose about $66k. A few large losers outweigh many small wins. The median losing stock closing is only -3%.',
  },
  {
    title: 'A short list of very bad trades',
    text: '14 stock closings worse than -12% cost $291k, about 43% of all losses. The 10 worst closings are half of all losses: MRVL -$78k on Sep 2, MRNA -$78k on Oct 22, HOOD -$39k on Sep 10.',
  },
  {
    title: 'Size grew as accuracy fell',
    text: '76 closings costing $100k or more netted -$40k. Everything smaller netted +$237k. The average stock closing grew from about $130k in August to about $246k in October, while the stock win rate fell from 77% (August) to 38% (Sep and Oct) and 29% (Nov).',
  },
  {
    title: 'Giving gains back',
    text: 'MRNA made +$81k on Oct 19 and lost -$78k on Oct 22. The five biggest wins ($252k) are almost exactly offset by the five biggest losses (-$256k).',
  },
];

export const TR_WEAKNESSES: TradingPoint[] = [
  {
    title: 'MRVL stock',
    text: '40 closings, a 30% win rate and -$136k.',
  },
  {
    title: 'HOOD stock',
    text: '-$49k even with a 64% win rate: small wins, large losses.',
  },
  {
    title: 'The recent stretch',
    text: 'September to November lost about $176k. The net peaked near +$415k on Oct 22 and sits at +$197k. The August approach got bigger positions just as it stopped working.',
  },
];

export const TR_RULES: TradingPoint[] = [
  {
    title: 'Cap the size of a stock position',
    text: 'Stay under about $100k unless the conviction is strong. This is the most data-backed change.',
  },
  {
    title: 'Use a hard stop on stocks',
    text: 'About 7 to 8%. If every losing stock closing had stopped at -8%, losses would have been up to $140k smaller (-10%: $96k, -5%: $243k). These are upper bounds, because a stop would also have cut some trades that later recovered.',
  },
  {
    title: 'Pause a losing name',
    text: 'After about 3 losing closings in a row on one ticker, stop trading it or cut the size. MRVL and HOOD are the clear cases.',
  },
  {
    title: 'Cool off after a very large win',
    text: 'The MRNA +$81k then -$78k round trip took three days. Wait before re-entering the same name.',
  },
  {
    title: 'Leave the options approach alone',
    text: 'Capping option losers at -50% would save at most about $29k, so the stock side matters far more.',
  },
];

export const TR_CAVEATS: string[] = [
  'Each row is a sell. A position sold in slices shows as several rows, so closing counts are inflated; dollar totals are not.',
  'Predict event contracts and open positions are not included. Unrealized losses could change the picture.',
  'Stop-loss savings are upper bounds, not forecasts.',
  'Hold time is shown on the Trade review page where a matching buy is in the synced orders. It was not used here, so whether the big losers were held too long is still open.',
];
