/**
 * Individual (3370): the market against what was held, Jun 28 to Dec 13 2026.
 * Sources: Robinhood per-trade realized history (stocks and options), filled stock orders for MRVL, HOOD, MRNA, NBIS, PLTR, SNDK
 * and ANT, daily prices for SPY, QQQ, SMH and each stock, and the nightly account snapshots for Oct 26 to Nov 22 (equity and cash).
 * Weeks start on Monday; a trade counts in the week it closed. Realized results only: open positions are not included.
 */
export const MH_REVIEW_DATE = '2026-12-13';

export interface MhWeek {
  week: string;
  stocks: number;
  options: number;
  total: number;
  spy: number;
  qqq: number;
  smh: number;
}

/** Weekly realized stocks and options against the market (percent move, Friday close against the prior Friday). */
export const MH_WEEKS: MhWeek[] = [
  { week: 'Jun 29', stocks: 673, options: 47725, total: 48398, spy: 2.2, qqq: 0.9, smh: -3.2 },
  { week: 'Jul 6', stocks: -1457, options: -397, total: -1854, spy: 1.4, qqq: 1.8, smh: 3.2 },
  { week: 'Jul 13', stocks: -33141, options: 50, total: -33091, spy: -1.5, qqq: -4.2, smh: -8.9 },
  { week: 'Jul 20', stocks: 8025, options: 27423, total: 35448, spy: -0.6, qqq: -1.6, smh: 0.8 },
  { week: 'Jul 27', stocks: -20488, options: -5217, total: -25705, spy: 1.1, qqq: 0.5, smh: -3.7 },
  { week: 'Aug 3', stocks: -4542, options: 54135, total: 49593, spy: 3.5, qqq: 5.1, smh: 7.8 },
  { week: 'Aug 10', stocks: 30092, options: 49736, total: 79828, spy: 0.4, qqq: 1.1, smh: 0.9 },
  { week: 'Aug 17', stocks: 111511, options: 0, total: 111511, spy: -1.4, qqq: -2.4, smh: -4.7 },
  { week: 'Aug 24', stocks: 7632, options: 0, total: 7632, spy: 0.5, qqq: 0.4, smh: -1.3 },
  { week: 'Aug 31', stocks: -65648, options: -9450, total: -75098, spy: 0.1, qqq: 0.4, smh: 2.5 },
  { week: 'Sep 7', stocks: -31316, options: 0, total: -31316, spy: -0.8, qqq: -0.6, smh: 0.3 },
  { week: 'Sep 14', stocks: 12283, options: 3385, total: 15668, spy: -0.3, qqq: 0.9, smh: 0.8 },
  { week: 'Sep 21', stocks: 15158, options: 6075, total: 21233, spy: 1.3, qqq: 3.2, smh: 5.9 },
  { week: 'Sep 28', stocks: 19352, options: 1150, total: 20502, spy: -0.2, qqq: 0.7, smh: 4.0 },
  { week: 'Oct 19', stocks: 14144, options: 0, total: 14144, spy: -0.4, qqq: -0.8, smh: -2.3 },
  { week: 'Oct 26', stocks: -50154, options: 0, total: -50154, spy: -0.6, qqq: -2.0, smh: -0.9 },
  { week: 'Nov 2', stocks: -72478, options: 0, total: -72478, spy: -2.7, qqq: -5.0, smh: -11.2 },
  { week: 'Nov 16', stocks: -17322, options: 0, total: -17322, spy: -8.6, qqq: -10.5, smh: -17.8 },
  { week: 'Nov 23', stocks: 1938, options: -7691, total: -5753, spy: 5.6, qqq: 7.0, smh: 10.0 },
  { week: 'Nov 30', stocks: 3802, options: 8382, total: 12184, spy: 0.0, qqq: 0.5, smh: 0.2 },
  { week: 'Dec 7', stocks: -13860, options: 1470, total: -12390, spy: -3.1, qqq: -2.1, smh: -3.1 },
];

export interface MhGroup {
  label: string;
  weeks: number;
  net: number;
  spy: number;
  smh: number;
}

/** Weeks grouped by result and by market direction. Averages are of the weekly percent moves. */
export const MH_GROUPS: MhGroup[] = [
  { label: 'Profit weeks', weeks: 11, net: 416141, spy: 0.44, smh: 0.8 },
  { label: 'Loss weeks', weeks: 10, net: -325161, spy: -0.91, smh: -2.97 },
  { label: 'S&P 500 up weeks', weeks: 9, net: 98274, spy: 1.77, smh: 2.45 },
  { label: 'S&P 500 down weeks', weeks: 12, net: -7294, spy: -1.69, smh: -3.58 },
  { label: 'Semiconductor up weeks', weeks: 11, net: 120436, spy: 0.94, smh: 3.29 },
  { label: 'Semiconductor down weeks', weeks: 10, net: -29456, spy: -1.46, smh: -5.71 },
];

export interface MhMonth {
  month: string;
  stocks: number;
  options: number;
  total: number;
  spy: number;
  qqq: number;
  smh: number;
  note: string;
}

export const MH_MONTHS: MhMonth[] = [
  { month: 'Jul', stocks: -44663, options: 21804, total: -22859, spy: 0.0, qqq: -6.6, smh: -17.6, note: 'Semiconductors fell 17.6%; options carried the month.' },
  { month: 'Aug', stocks: 144693, options: 103871, total: 248564, spy: 2.7, qqq: 4.2, smh: 3.0, note: 'The best month: rising market, MRVL and NBIS trades, option wins.' },
  { month: 'Sep', stocks: -50171, options: 1160, total: -49011, spy: -0.6, qqq: 3.2, smh: 9.4, note: 'Semiconductors rose 9.4% and stocks still lost: bad exits, not a bad market.' },
  { month: 'Oct', stocks: -36011, options: 0, total: -36011, spy: -0.9, qqq: -6.7, smh: -14.2, note: 'MRNA reversed on Oct 22, then MRVL began to fall.' },
  { month: 'Nov', stocks: -87862, options: -3819, total: -91681, spy: -3.0, qqq: -4.7, smh: -14.0, note: 'The semiconductor sell-off hit a leveraged MRVL position.' },
  { month: 'Dec', stocks: -10058, options: 5980, total: -4078, spy: -3.8, qqq: -2.7, smh: -4.9, note: 'Small size: losses and gains stayed small.' },
];

export interface MhStock {
  symbol: string;
  window: string;
  peakShares: number;
  peakValue: number;
  move: number;
  spy: number;
  smh: number;
  stockNet: number;
  optionNet: number;
  total: number;
  verdict: string;
}

/** Each stock over the span between its first and last fill. Moves are price changes over that span. */
export const MH_STOCKS: MhStock[] = [
  { symbol: 'MRVL', window: 'Aug 17 to Nov 23', peakShares: 2477, peakValue: 549000, move: -34.8, spy: -6.5, smh: -22.5, stockNet: -136052, optionNet: -17141, total: -153193, verdict: 'Fell 1.5x the sector while held on margin. The largest loss.' },
  { symbol: 'HOOD', window: 'Jul 2 to Sep 30', peakShares: 5312, peakValue: 655000, move: 3.5, spy: 2.4, smh: 2.8, stockNet: -46143, optionNet: -561, total: -46704, verdict: 'The stock was flat to up; the loss came from buying the Sep 3 spike and selling the dip.' },
  { symbol: 'MRNA', window: 'Sep 11 to Dec 7', peakShares: 3000, peakValue: 570000, move: 89.1, spy: -5.6, smh: -25.5, stockNet: 47946, optionNet: 10117, total: 58063, verdict: 'Rose against a falling market. The +$102k swing hold paid; the Oct 22 reversal took back $78k.' },
  { symbol: 'NBIS', window: 'Jun 30 to Dec 7', peakShares: 1405, peakValue: 363000, move: -64.1, spy: -3.4, smh: -35.5, stockNet: 26101, optionNet: 84327, total: 110428, verdict: 'The stock fell 64% and the account still made $110k, mostly from options and well-timed exits.' },
  { symbol: 'PLTR', window: 'Aug 4 to Dec 7', peakShares: 1809, peakValue: 322000, move: 41.3, spy: -6.5, smh: -26.5, stockNet: 13305, optionNet: 75361, total: 88666, verdict: 'Options were the profit; the stock trades were small and quick.' },
  { symbol: 'SNDK', window: 'Dec 1 to Dec 11', peakShares: 1022, peakValue: 103000, move: -4.7, spy: -4.6, smh: -8.6, stockNet: -13536, optionNet: 0, total: -13536, verdict: 'Eight active days, repeated in and out, each small loss adding up.' },
  { symbol: 'ANT', window: 'Nov 30 to Dec 9', peakShares: 272, peakValue: 32000, move: 28.9, spy: -1.1, smh: -3.0, stockNet: 2407, optionNet: 1480, total: 3887, verdict: 'Small size, small result.' },
  { symbol: 'Other names', window: 'Jun 28 to Dec 13', peakShares: 0, peakValue: 0, move: 0, spy: 0, smh: 0, stockNet: 20176, optionNet: 23193, total: 43369, verdict: 'UBER, SKHY, SPCX, AVGO, AMD, AAPL, MU, IREN and others.' },
];

export interface MhTiming {
  symbol: string;
  date: string;
  pnl: number;
  sell: number;
  high10: number;
  close10: number;
  read: string;
}

/** The largest losing sales and where the stock went in the next 10 trading days (percent against the sale price). */
export const MH_LOSS_SALES: MhTiming[] = [
  { symbol: 'MRVL', date: 'Sep 2', pnl: -78399, sell: 206.0, high10: 20.3, close10: 16.9, read: 'Sold the low. The stock was 17% higher 10 days later.' },
  { symbol: 'MRNA', date: 'Oct 22', pnl: -70322, sell: 212.15, high10: 23.0, close10: 13.8, read: 'Sold into the same-day crash; recovered 14% within 10 days.' },
  { symbol: 'HOOD', date: 'Sep 10', pnl: -55109, sell: 112.23, high10: 12.9, close10: 7.7, read: 'Sold the dip after buying the spike; higher 10 days later.' },
  { symbol: 'NBIS', date: 'Aug 7', pnl: -40914, sell: 192.63, high10: 45.8, close10: 13.8, read: 'Sold before a 46% rise.' },
  { symbol: 'MRVL', date: 'Nov 5', pnl: -36367, sell: 147.45, high10: 18.4, close10: -6.1, read: 'Margin-pressure sale; it bounced 18% and then gave it back.' },
  { symbol: 'MRVL', date: 'Oct 30', pnl: -25887, sell: 198.19, high10: -3.0, close10: -20.9, read: 'A good cut: the stock kept falling.' },
  { symbol: 'MRVL', date: 'Nov 2', pnl: -24882, sell: 179.63, high10: -1.3, close10: -19.1, read: 'A good cut: the stock kept falling.' },
  { symbol: 'MRVL', date: 'Oct 29', pnl: -24229, sell: 213.23, high10: -2.6, close10: -22.9, read: 'A good cut: the stock kept falling.' },
  { symbol: 'NBIS', date: 'Jul 27', pnl: -24001, sell: 188.27, high10: 21.9, close10: -2.2, read: 'Mixed: it bounced 22% but closed lower.' },
  { symbol: 'MRVL', date: 'Nov 20', pnl: -17254, sell: 132.58, high10: 25.0, close10: 10.7, read: 'Sold near the bottom; 11% higher 10 days later.' },
];

/** All 23 days with a stock loss of $2,000 or more. */
export const MH_LOSS_SALE_SUMMARY = {
  days: 23,
  loss: -508268,
  higherDays: 9,
  higherLoss: -299245,
  lowerDays: 14,
  lowerLoss: -209023,
  bouncedFivePct: 16,
};

/** All 19 days with a stock gain of $2,000 or more. */
export const MH_WIN_SALE_SUMMARY = {
  days: 19,
  gain: 391356,
  higherDays: 12,
  avgHigh10: 18.2,
  tenPctHigher: 14,
};

export interface MhMargin {
  date: string;
  equity: number;
  mrvlValue: number;
  borrowed: number;
  /** Equity as a percent of the MRVL position value. */
  ratio: number;
}

/** The nightly close from Oct 26 to Nov 19 while MRVL was held, then Nov 22 after the sale. Equity is the whole account. */
export const MH_MARGIN: MhMargin[] = [
  { date: '10-26', equity: 185612, mrvlValue: 329994, borrowed: 144382, ratio: 56 },
  { date: '10-27', equity: 195356, mrvlValue: 344470, borrowed: 149114, ratio: 57 },
  { date: '10-28', equity: 176196, mrvlValue: 322070, borrowed: 145874, ratio: 55 },
  { date: '10-29', equity: 146862, mrvlValue: 288932, borrowed: 142070, ratio: 51 },
  { date: '10-30', equity: 132413, mrvlValue: 282022, borrowed: 149668, ratio: 47 },
  { date: '11-02', equity: 102615, mrvlValue: 251792, borrowed: 149337, ratio: 41 },
  { date: '11-03', equity: 88056, mrvlValue: 237994, borrowed: 149939, ratio: 37 },
  { date: '11-04', equity: 76852, mrvlValue: 226791, borrowed: 149939, ratio: 34 },
  { date: '11-05', equity: 56467, mrvlValue: 101118, borrowed: 44652, ratio: 56 },
  { date: '11-09', equity: 65761, mrvlValue: 110263, borrowed: 44502, ratio: 60 },
  { date: '11-10', equity: 71836, mrvlValue: 178155, borrowed: 106319, ratio: 40 },
  { date: '11-12', equity: 78596, mrvlValue: 185570, borrowed: 106974, ratio: 42 },
  { date: '11-13', equity: 52499, mrvlValue: 169375, borrowed: 118431, ratio: 31 },
  { date: '11-14', equity: 51044, mrvlValue: 169375, borrowed: 118329, ratio: 30 },
  { date: '11-16', equity: 52291, mrvlValue: 149359, borrowed: 97067, ratio: 35 },
  { date: '11-17', equity: 56458, mrvlValue: 166181, borrowed: 109723, ratio: 34 },
  { date: '11-18', equity: 52337, mrvlValue: 145659, borrowed: 93322, ratio: 36 },
  { date: '11-19', equity: 41068, mrvlValue: 134402, borrowed: 93335, ratio: 31 },
];

export interface MhEntry {
  trade: string;
  buy: number;
  sell: number;
  pnl: number;
  /** Entry price against the highest price of the 20 trading days before it, in percent. */
  fromHigh: number;
  /** Move in the 5 trading days before entry, in percent. */
  priorRun: number;
  peak: number;
  trough: number;
  read: string;
}

/** The biggest holds: how they were entered and what happened during them (percent moves from the average buy price). */
export const MH_ENTRIES: MhEntry[] = [
  { trade: 'MRVL Aug 17 to 21', buy: 224.26, sell: 246.7, pnl: 47080, fromHigh: -3.1, priorRun: 1.5, peak: 12.6, trough: -5.9, read: 'Sold into strength. Good.' },
  { trade: 'MRVL Aug 27 to Sep 2', buy: 239.14, sell: 206.0, pnl: -78399, fromHigh: -5.3, priorRun: 3.3, peak: 6.5, trough: -16.1, read: 'Bought near the high; a gap down 7% the next day.' },
  { trade: 'HOOD Sep 4 to 10', buy: 122.6, sell: 112.23, pnl: -55109, fromHigh: -1.8, priorRun: 13.6, peak: 2.2, trough: -8.7, read: 'Bought after a 16% one-day spike.' },
  { trade: 'MRNA Sep 22 to Oct 19', buy: 187.75, sell: 217.8, pnl: 102422, fromHigh: 6.2, priorRun: 17.9, peak: 29.1, trough: -10.4, read: 'Held through a 10% dip; sold after a 16% gain.' },
  { trade: 'MRNA Oct 22', buy: 230.89, sell: 186.08, pnl: -77663, fromHigh: -9.3, priorRun: 8.6, peak: 4.5, trough: -21.7, read: 'Bought and sold inside one crashing day.' },
  { trade: 'MRVL Oct 26 to Nov 20', buy: 226.15, sell: 138.18, pnl: -141002, fromHigh: 0, priorRun: 0, peak: 12.2, trough: -46, read: 'Up $36k at the Oct 28 close; no sale, no stop; sold 39% lower.' },
];

export interface MhPoint {
  title: string;
  text: string;
}

export const MH_MARKET_ANSWER: MhPoint[] = [
  {
    title: 'Profits came in rising or steady markets',
    text: 'The 11 profit weeks made $416,141 and the semiconductor index (SMH) averaged +0.8% in them. The 10 loss weeks lost $325,161 with SMH averaging -3.0% and the S&P 500 -0.9%.',
  },
  {
    title: 'But the market does not explain most of it',
    text: 'The weekly result and the SMH move have a correlation of only 0.24. The account made $111,511 in the week of Aug 17 when SMH fell 4.7%, and lost $75,098 and $31,316 in the weeks of Aug 31 and Sep 7 when SMH rose.',
  },
  {
    title: 'September lost money in a rising market',
    text: 'SMH rose 9.4% in September and stocks lost $50,171. Both big losses (MRVL Sep 2, HOOD Sep 10) were sold at the lows of dips and the stocks recovered afterwards.',
  },
  {
    title: 'November was the market and the leverage together',
    text: 'SMH fell 14% in November and 17.8% in the week of Nov 16 alone. MRVL fell 34.8% over its holding span, about 1.5 times the sector, on a position that was borrowed against.',
  },
];

export const MH_FORCED_ANSWER: MhPoint[] = [
  {
    title: 'No sale was marked as a forced liquidation',
    text: 'Every filled order on the seven stocks was placed by you (limit or market). Only one of the sell orders was a stop order. Robinhood margin-call notices and forced-sale flags are not in the data, so a call cannot be proved or ruled out.',
  },
  {
    title: 'Sep 2, Sep 10 and Oct 22 look like cutting a loss',
    text: 'These were swing positions of $200k to $490k sold after drops of 8% to 20%. Account value before Oct 25 is not available, so the borrowing at the time cannot be checked. All three were sold close to the low and recovered afterwards.',
  },
  {
    title: 'Oct 29 to Nov 5 and Nov 13 to 20 look like margin pressure',
    text: 'Your equity fell from 56% of the MRVL position on Oct 26 to 34% on Nov 4, with $149.9k borrowed. You sold 745 shares on Nov 5 and the ratio went back to 56%. It fell to 30% to 31% again on Nov 13, 14 and 19, and the last 990 shares were sold on Nov 20. Selling when the cushion thins is a margin-driven cut even without a forced order.',
  },
  {
    title: 'Part of it was churn, not a decision',
    text: 'On Oct 26, 29 and 30 the position of 1,400 shares was sold and bought back many times in a day at falling prices, losing about $1k to $7k each cycle. Those are not cuts; they are repeated losses on the same name.',
  },
];

export const MH_HELD_ANSWER: MhPoint[] = [
  {
    title: 'Yes: MRVL was not sold when it was up',
    text: 'At the Oct 28 close the 1,400 shares were about $36,000 ahead of the buy price ($251.70 against $226). There was no sale and no stop. The snapshot that night already showed $230, and MRVL closed 13% lower the next day and was at $133 by Nov 5. A stop at the buy price or a sale of half would have kept most of that gain.',
  },
  {
    title: 'Entries were bought after the run-up',
    text: 'HOOD was bought on Sep 3 to 4 after a 16% one-day spike and sold 8.5% lower six days later. MRVL was bought on Aug 27 near its high and gapped down 7% the next morning.',
  },
  {
    title: 'Selling winners early cost less than holding losers',
    text: 'Of the 19 days with a gain of $2,000 or more, 12 closed higher 10 days later and the average 10-day high was 18% above the sale price. That is money left on the table. Those sales still banked $391,356, while the 23 days of large losses lost $508,268.',
  },
  {
    title: 'The best hold shows what works',
    text: 'MRNA from Sep 22 to Oct 19 was held through a 10% dip and sold after a 16% gain for +$102,422. It was a plan with room to be wrong, at a size the account could stand.',
  },
];

export interface MhStep {
  step: string;
  rule: string;
  why: string;
}

export const MH_STEPS: MhStep[] = [
  { step: '1', rule: 'Set the exit before you buy: a stop near 8% to 10% below and a first target near +10%.', why: 'MRVL was $36k up on Oct 28 and was sold 39% lower with no exit in place.' },
  { step: '2', rule: 'Sell half when a position is up 10% and move the stop on the rest to the buy price.', why: 'It locks in gains and still keeps part of a winner.' },
  { step: '3', rule: 'Keep equity at 60% or more of any one stock; borrow nothing against a single name.', why: 'At 34% to 30% there was no room left for a further fall.' },
  { step: '4', rule: 'Do not buy a stock after a spike of 10% or more in a day or 15% in five days.', why: 'HOOD and MRVL were bought after run-ups and both reversed.' },
  { step: '5', rule: 'Do not sell at the day low in a panic: use limit orders and wait for the close if the stop is not hit.', why: 'The three largest loss sales were 8% to 17% higher 10 days later.' },
  { step: '6', rule: 'One cut per position: after two losing trades on a name, stay out for a month.', why: 'MRVL was sold and bought back many times on falling days.' },
  { step: '7', rule: 'Size for the sector, not the stock: cap semiconductors together at about 25% of the account.', why: 'MRVL and SNDK moved with a sector that fell 22% to 35%.' },
  { step: '8', rule: 'In a week where the sector is down 5% or more, add no new stock positions.', why: 'The loss weeks averaged SMH -3.0%; the worst two were -11% and -18%.' },
  { step: '9', rule: 'Keep using options for the profits, in small defined-risk sizes.', why: 'Options made $176,776; the stock trades lost $85,796.' },
];

export const MH_LIMITS: string[] = [
  'Results are realized trades from Robinhood for Jun 28 to Dec 13 2026. Open positions are not included, and the weekly figures are by the date a trade closed.',
  'Equity against the MRVL position uses the whole-account value against the MRVL shares only. It is a guide, not Robinhood\'s margin requirement, which for MRVL is not in the data.',
  'Margin-call notices from Robinhood are not in the data. The "pressure" reading comes from the timing of sales against the cushion.',
  'The "after the sale" figures use daily prices and the 10 trading days after each sale. Prices after a sale do not show what would have happened if you had held through the dips in between.',
  'Prediction markets are not part of this lesson. This is a review of past results, not advice. No orders were placed.',
];
