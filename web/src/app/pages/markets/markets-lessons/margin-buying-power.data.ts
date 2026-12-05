/**
 * Individual (3370): how margin used, buying power and cash fit together, read from Robinhood's account sidebar
 * on Dec 5 2026, 12:34 AM CT. Figures are as typed from that screen.
 */
export const BP_REVIEW_DATE = '2026-12-05';
export const BP_SCREENSHOT = '/lessons/margin-buying-power-robinhood.png';

export const BP_PORTFOLIO = 29505.87;
export const BP_MAINTENANCE = 20961.54;
export const BP_EXCESS = 8544.33;
export const BP_BUYING_POWER = 34177.31;
export const BP_CASH = -40215.82;
export const BP_MARGIN_USED = 38996.88;
export const BP_PREDICT_GAP = 1218.94;

export interface BpRow {
  label: string;
  amount: number;
  note: string;
}

/** The sidebar, line by line, with what each figure is. */
export const BP_SCREEN_ROWS: BpRow[] = [
  { label: 'Portfolio value', amount: 29505.87, note: 'Equity after the Predict deficit. The margin page showed $30,724.81, which leaves Predict out.' },
  { label: 'Total maintenance requirement', amount: 20961.54, note: 'What Robinhood requires you to hold against the positions. SNDK alone is about 98% of it.' },
  { label: 'Buffer', amount: 11802.64, note: '38.41%. The formula is not published; it is not portfolio value minus the requirement.' },
  { label: 'Buying power', amount: 34177.31, note: 'Four times the excess equity. Robinhood also calls it margin available in this sidebar.' },
  { label: 'Options, futures and crypto buying power', amount: 8544.33, note: 'The excess equity itself, with no multiplier.' },
  { label: 'Margin used', amount: 38996.88, note: 'What you have borrowed to hold the stocks.' },
  { label: 'Cash', amount: -40215.82, note: 'What you owe Robinhood: margin used plus the Predict deficit.' },
];

export interface BpStep {
  label: string;
  amount: number;
  sign: '' | '−' | '×' | '=';
}

export const BP_STEPS: BpStep[] = [
  { label: 'Portfolio value', amount: 29505.87, sign: '' },
  { label: 'Total maintenance requirement', amount: 20961.54, sign: '−' },
  { label: 'Excess equity (also the options, futures and crypto buying power)', amount: 8544.33, sign: '=' },
  { label: 'Multiplied by 4 (a stock that needs 25% held back)', amount: 34177.32, sign: '×' },
];

export const BP_CASH_STEPS: BpStep[] = [
  { label: 'Margin used for the stocks', amount: -38996.88, sign: '' },
  { label: 'Everything else in cash: the Predict deficit', amount: -1218.94, sign: '' },
  { label: 'Cash on the sidebar', amount: -40215.82, sign: '=' },
];

export interface BpBlock {
  title: string;
  text: string;
}

export const BP_WHY: BpBlock[] = [
  {
    title: 'Margin used and buying power are not one pot',
    text: 'Margin used ($38,997) is what you borrowed. Buying power ($34,177) is how much more stock Robinhood would let you buy, worked out from your excess equity. It does not shrink as borrowing grows against a fixed limit, so $34k left beside $39k used is not a contradiction.',
  },
  {
    title: 'Excess equity is the number to watch',
    text: 'Excess equity is portfolio value minus the maintenance requirement: $8,544.33. Every other buying power figure comes from it. When it reaches zero, buying power is zero and a margin call is next.',
  },
  {
    title: 'The 4× is optimistic for your stock',
    text: 'Four times assumes only 25% of the price is held back. SNDK is held back at 30%, so the same excess carries about $28,481 of SNDK, not $34,177.',
  },
  {
    title: 'Cash of −$40k is the loan, not extra spending',
    text: 'Cash is negative because the stocks were bought with borrowed money. Of the −$40,215.82, $38,996.88 is margin used and $1,218.94 is the net money Predict has taken from the account.',
  },
  {
    title: 'Two screens, two portfolio values',
    text: 'The margin page counts equity of $30,724.81 and the sidebar $29,505.87. The $1,218.94 difference is the Predict deficit, so compare readings from the same screen.',
  },
];

export const BP_RISK: BpBlock[] = [
  {
    title: 'How far SNDK can fall',
    text: 'With 699 SNDK shares, each $1 drop lowers the account value by $699 and the requirement by about $210 (30%), so the excess falls about $489 per dollar. From $98.35 the excess reaches zero after roughly a $17 drop, about 18%, if nothing else changes. That is an estimate from the sidebar figures, not Robinhood\u2019s own call price.',
  },
  {
    title: 'Do not size by buying power',
    text: 'Using $34k of buying power would push the excess toward zero in one trade. Decide the smallest excess equity you will accept, and size positions against that, not against the headline.',
  },
];

export const BP_OPEN: string[] = [
  'The $24.18 margin available on robinhood.com/margin/status is not explained: it sits beside the same $38,996.88 margin used, while the sidebar shows $34,177.31. It may be a separate borrowing limit. It is kept as typed in, labelled as shown.',
  'The buffer of $11,802.64 (38.41%) is not portfolio value minus the requirement ($8,544.33). Its formula is still unknown.',
  'Predict showed $7,492.33 available, exactly $1,052.00 below the cash-only buying power. That may be cash held for a pending order. It is not confirmed.',
  'The Predict deficit of $1,218.94 is worked out as cash plus margin used, not read from a Robinhood screen.',
];
