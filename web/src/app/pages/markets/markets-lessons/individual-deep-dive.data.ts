/**
 * Individual (3370) deep dive, Oct 25 to Nov 27 2026.
 * Sources: nightly 9 PM CT snapshots, Robinhood order history (stock and option fills), the Cash I/O ledger and
 * recorded Predict closes.
 */
export interface DeepDiveDay {
  date: string;
  closeValue: number;
  dayChange: number;
  cashInOut: number;
  mrvlShares: number;
  optionsAndOther: number;
  predict: number;
  everythingElse: number;
  mrvlHeld: number;
  mrvlPrice: number;
  cash: number;
}

export const DEEP_DIVE_START_VALUE = 174548.94;
export const DEEP_DIVE_END_VALUE = 20480.03;
export const DEEP_DIVE_CASH_ADDED = 21750;

/** Losses by cause, Oct 26 to Nov 27 (dollars lost). */
export const DEEP_DIVE_LOSSES: { label: string; amount: number; note?: string }[] = [
  { label: 'MRVL shares', amount: 136934.85 },
  { label: 'Predict (recorded closes)', amount: 14210.76 },
  { label: 'Everything else', amount: 13089.1, note: 'Not tied to a specific trade' },
  { label: 'MRVL call options', amount: 7691 },
  { label: 'MRNA shares', amount: 2835 },
  { label: 'MRNA call options', amount: 568 },
  { label: 'NVDA shares', amount: 490.2 },
];

export const DEEP_DIVE_BIG_DAYS: { title: string; text: string }[] = [
  {
    title: 'Oct 28 to Oct 30: -$62,943',
    text: 'MRVL went from $246 to $198 while you held about 1,400 shares. On Oct 29 you sold the whole position and bought it back about six times. Cash borrowed rose to $149.7k.',
  },
  {
    title: 'Nov 2 to Nov 5: -$86,155',
    text: 'MRVL fell from $173 to $142. Value hit $76.9k on Nov 4 with $149.9k borrowed, about 2 dollars borrowed for every dollar of your own. On Nov 5 you sold 745 shares and cut the loan to $44.7k.',
  },
  {
    title: 'Nov 10 to Nov 13: -$13,262 net',
    text: 'You bought back 400 shares on Nov 10, taking the position to 1,110. Nov 13 lost $26,097, of which $16,197 was MRVL and $4,652 Predict.',
  },
  {
    title: 'Nov 19 to Nov 22: -$34,931',
    text: 'The last 990 shares were sold on Nov 20 at about $133, and Predict lost $10,292 the same day. Nov 21 and Nov 22 lost another $6,265 with Predict closes of -$3,914.',
  },
];

export const DEEP_DIVE_DAYS: DeepDiveDay[] = (
  [
    ["2026-10-26", 185612.26, 11063.32, -3000.0, 11046.0, 0, 309.75, 2707.57, 1400.0, 235.71, -144381.74],
    ["2026-10-27", 195356.12, 9743.86, 5150.0, 14476.0, 0, -3791.51, -6090.63, 1400.0, 246.05, -149113.88],
    ["2026-10-28", 176196.25, -19159.87, 0, -22400.0, 0, 1264.87, 1975.26, 1400.0, 230.05, -145873.75],
    ["2026-10-29", 146861.77, -29334.48, 0, -32418.7, 55.8, 4706.63, -1678.21, 1400.0, 206.38, -142070.23],
    ["2026-10-30", 132413.42, -14448.35, 0, -14488.67, 0, 0, 40.32, 1425.0, 197.91, -149667.6],
    ["2026-10-31", 132440.49, 27.07, 0, 0.0, 0, -281.58, 308.65, 1425.0, 197.91, -149913.9],
    ["2026-11-01", 142622.14, 10181.65, 5000.0, 6115.96, 0, -592.94, -341.37, 1425.0, 202.2, -145644.46],
    ["2026-11-02", 102614.68, -40007.46, 0, -40174.56, 0, 0, 167.1, 1450.0, 173.65, -149337.12],
    ["2026-11-03", 88055.52, -14559.16, 0, -14394.85, 0, -145.06, -19.25, 1455.0, 163.57, -149938.83],
    ["2026-11-04", 76852.02, -11203.5, 0, -11203.5, 0, 0, 0.0, 1455.0, 155.87, -149938.83],
    ["2026-11-05", 56466.66, -20385.36, 0, -20374.75, 0, 0, -10.61, 710.0, 142.42, -44651.54],
    ["2026-11-06", 56165.62, -301.04, 0, -301.04, 0, 0, -0.0, 710.0, 142.0, -44651.54],
    ["2026-11-07", 56165.62, 0.0, 0, 0.0, 0, 0, 0.0, 710.0, 142.0, -44651.54],
    ["2026-11-08", 56097.46, -68.16, 0, -68.16, 0, 0, 0.0, 710.0, 141.9, -44651.54],
    ["2026-11-09", 65761.46, 9664.0, 150.0, 9514.0, 0, 562.14, -562.14, 710.0, 155.3, -44501.54],
    ["2026-11-10", 71835.89, 6074.43, 0, 5092.0, 0, 554.05, 428.38, 1110.0, 160.5, -106319.11],
    ["2026-11-11", 74928.62, 3092.73, 0, 4906.2, 0, -1356.81, -456.66, 1110.0, 164.92, -108132.58],
    ["2026-11-12", 78596.22, 3667.6, 0, 2508.6, 0, -1061.76, 2220.76, 1110.0, 167.18, -106973.58],
    ["2026-11-13", 52498.91, -26097.31, 0, -16196.79, 0, -4652.26, -5248.26, 1110.0, 152.59, -118430.55],
    ["2026-11-14", 51044.06, -1454.85, 5000.0, 0.0, 0, -309.02, -6145.83, 1110.0, 152.59, -118328.95],
    ["2026-11-15", 58346.14, 7302.08, 0, 934.29, 0, 2210.71, 4157.08, 1110.0, 153.43, -111961.16],
    ["2026-11-16", 52291.31, -6054.83, 150.0, -6414.5, 0, -332.18, 541.85, 1010.0, 147.88, -97067.49],
    ["2026-11-17", 56458.23, 4166.92, 0, 4767.22, 0, 1779.25, -2379.55, 1090.0, 152.46, -109723.17],
    ["2026-11-18", 52336.51, -4121.72, 0, -5883.7, 0, 568.48, 1193.5, 990.0, 147.13, -93322.19],
    ["2026-11-19", 41067.71, -11268.8, 0, -11256.3, 0, 561.94, -574.44, 990.0, 135.76, -93334.69],
    ["2026-11-20", 23670.8, -17396.91, 0, -3148.0, -2890.8, -10291.93, -1066.18, 0, 0, 23670.8],
    ["2026-11-21", 20780.8, -2890.0, 0, 0, 0, -882.01, -2007.99, 0, 0, 17010.66],
    ["2026-11-22", 17405.85, -3374.95, 0, -247.0, 0, -3031.52, -96.43, 130.0, 126.6, 947.85],
    ["2026-11-23", 19080.45, 1674.6, 300.0, 2675.4, -1150.0, 0, -150.8, 0, 0, 2630.45],
    ["2026-11-24", 13310.58, -5769.87, 0, 0, -5769.0, 0, -0.87, 0, 0, 620.58],
    ["2026-11-25", 10508.58, -2802.0, 0, 0, -2802.0, 0, 0.0, 0, 0, 620.58],
    ["2026-11-26", 10508.58, 0.0, 0, 0, 0.0, 0, 0.0, 0, 0, 620.58],
    ["2026-11-27", 20480.03, 9971.45, 9000.0, 0, 971.8, 0, -0.35, 0, 0, 930.03]
  ] as [string, number, number, number, number, number, number, number, number, number, number][]
).map((d) => ({
  date: d[0],
  closeValue: d[1],
  dayChange: d[2],
  cashInOut: d[3],
  mrvlShares: d[4],
  optionsAndOther: d[5],
  predict: d[6],
  everythingElse: d[7],
  mrvlHeld: d[8],
  mrvlPrice: d[9],
  cash: d[10],
}));
