import { RobinhoodBrokerCloseDto } from '../models/finance.models';

/** What was sold: Robinhood tells stock from option; null means it could not be told. */
export type TradeKind = 'stock' | 'option' | 'unknown';

const DAY_MS = 86_400_000;
const CHICAGO = 'America/Chicago';

/** One Robinhood closing trade, with the figures needed to judge it. */
export interface ReviewTrade {
  id: number;
  at: string;
  atMs: number;
  /** Calendar day in Chicago, yyyy-MM-dd. */
  day: string;
  /** Calendar month in Chicago, yyyy-MM. */
  month: string;
  accountSuffix: string;
  accountLabel: string;
  symbol: string;
  kind: TradeKind;
  side: string;
  quantity: number | null;
  /** Execution price: per share, or per contract in dollars. */
  price: number | null;
  /** Cash received. Zero for an option that expired. */
  proceeds: number | null;
  /** What the position cost: proceeds minus the realized gain. Null when it cannot be worked out. */
  cost: number | null;
  /** Cost divided by quantity, in the same unit as price. */
  avgCost: number | null;
  pnl: number;
  /** Realized gain divided by cost, as a percentage. */
  returnPct: number | null;
  expired: boolean;
  firstBuyAt: string | null;
  lastBuyAt: string | null;
  /** Whole days from the oldest matched buy to the sale; null when no buy was matched. */
  heldDays: number | null;
  /** Why no buy was found: expired contract, no sell order listed, or a sell with no earlier buy on file. */
  noBuyReason: 'expired' | 'no-order' | 'no-buy' | null;
  /** Net of every trade up to and including this one, oldest first, across the whole list. */
  runningNet: number;
}

export interface TradeSummary {
  count: number;
  wins: number;
  losses: number;
  flat: number;
  gains: number;
  lossesTotal: number;
  net: number;
  winRate: number;
  avgWin: number;
  avgLoss: number;
  /** Average win divided by the size of the average loss; null with no losses. */
  payoff: number | null;
  /** Gross gains divided by gross losses; null with no losses. */
  profitFactor: number | null;
  expectancy: number;
  largestWin: number;
  largestLoss: number;
  avgCost: number | null;
}

export interface TradeGroup {
  key: string;
  label: string;
  summary: TradeSummary;
}

export interface DrawdownInfo {
  peak: number;
  peakAt: string | null;
  troughAt: string | null;
  /** Largest fall from a running high, as a positive number. */
  maxDrawdown: number;
  current: number;
  /** How far the running net sits below its high right now. */
  belowPeak: number;
}

export type BreakdownKey = 'month' | 'symbol' | 'type' | 'held' | 'size' | 'account' | 'weekday';

export const BREAKDOWNS: { key: BreakdownKey; label: string }[] = [
  { key: 'month', label: 'Month' },
  { key: 'symbol', label: 'Symbol' },
  { key: 'type', label: 'Stock vs option' },
  { key: 'size', label: 'Position size' },
  { key: 'held', label: 'How long held' },
  { key: 'weekday', label: 'Day of week' },
  { key: 'account', label: 'Account' },
];

function chicagoParts(ms: number): { day: string; month: string; weekday: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: CHICAGO,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  }).formatToParts(new Date(ms));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return {
    day: `${get('year')}-${get('month')}-${get('day')}`,
    month: `${get('year')}-${get('month')}`,
    weekday: weekdays.indexOf(get('weekday')),
  };
}

function kindOf(close: RobinhoodBrokerCloseDto): TradeKind {
  if (close.assetType === 'stock' || close.assetType === 'option') {
    return close.assetType;
  }
  return 'unknown';
}

/** Turns Robinhood's closing trades into rows ready to read, oldest first with a running net. */
export function buildReviewTrades(closes: RobinhoodBrokerCloseDto[]): ReviewTrade[] {
  const rows: ReviewTrade[] = [];
  for (const c of closes) {
    const atMs = c.executedAt ? Date.parse(c.executedAt) : NaN;
    if (Number.isNaN(atMs)) {
      continue;
    }
    const side = (c.side ?? '').trim().toLowerCase();
    const qty = c.quantity ?? null;
    const price = c.price ?? null;
    const expired = side === '' && price === 0;
    const proceeds = qty != null && price != null ? qty * price : null;
    let cost: number | null = null;
    if (proceeds != null && (side === 'sell' || expired)) {
      const implied = proceeds - c.realizedPnl;
      cost = implied > 0.005 ? implied : null;
    }
    const first = c.firstBuyAt ? Date.parse(c.firstBuyAt) : NaN;
    const last = c.lastBuyAt ? Date.parse(c.lastBuyAt) : NaN;
    const parts = chicagoParts(atMs);
    rows.push({
      id: 0,
      at: c.executedAt as string,
      atMs,
      day: parts.day,
      month: parts.month,
      accountSuffix: c.accountSuffix ?? '',
      accountLabel: c.accountLabel ?? c.accountSuffix ?? '',
      symbol: c.symbol || '(unnamed)',
      kind: kindOf(c),
      side: expired ? 'expired' : side || 'closed',
      quantity: qty,
      price,
      proceeds,
      cost,
      avgCost: cost != null && qty ? cost / qty : null,
      pnl: c.realizedPnl,
      returnPct: cost != null ? (c.realizedPnl / cost) * 100 : null,
      expired,
      firstBuyAt: Number.isNaN(first) ? null : (c.firstBuyAt as string),
      lastBuyAt: Number.isNaN(last) ? null : (c.lastBuyAt as string),
      heldDays: Number.isNaN(first) ? null : Math.max(0, Math.floor((atMs - first) / DAY_MS)),
      noBuyReason: Number.isNaN(first) ? (expired ? 'expired' : c.matched ? 'no-buy' : 'no-order') : null,
      runningNet: 0,
    });
  }
  rows.sort((a, b) => a.atMs - b.atMs);
  rows.forEach((r, i) => {
    r.id = i + 1;
  });
  return withRunningNet(rows);
}

/** Copies of the rows with the running net recalculated over just these rows, oldest first. */
export function withRunningNet(rows: ReviewTrade[]): ReviewTrade[] {
  let net = 0;
  return [...rows]
    .sort((a, b) => a.atMs - b.atMs || a.id - b.id)
    .map((r) => {
      net += r.pnl;
      return { ...r, runningNet: Math.round(net * 100) / 100 };
    });
}

const FLAT = 0.005;

export function summarize(trades: ReviewTrade[]): TradeSummary {
  const wins = trades.filter((t) => t.pnl > FLAT);
  const losses = trades.filter((t) => t.pnl < -FLAT);
  const gains = wins.reduce((s, t) => s + t.pnl, 0);
  const lossesTotal = losses.reduce((s, t) => s + t.pnl, 0);
  const net = gains + lossesTotal;
  const costs = trades.filter((t) => t.cost != null).map((t) => t.cost as number);
  const avgWin = wins.length ? gains / wins.length : 0;
  const avgLoss = losses.length ? lossesTotal / losses.length : 0;
  return {
    count: trades.length,
    wins: wins.length,
    losses: losses.length,
    flat: trades.length - wins.length - losses.length,
    gains,
    lossesTotal,
    net,
    winRate: trades.length ? (wins.length / trades.length) * 100 : 0,
    avgWin,
    avgLoss,
    payoff: avgLoss < 0 ? avgWin / -avgLoss : null,
    profitFactor: lossesTotal < 0 ? gains / -lossesTotal : null,
    expectancy: trades.length ? net / trades.length : 0,
    largestWin: wins.length ? Math.max(...wins.map((t) => t.pnl)) : 0,
    largestLoss: losses.length ? Math.min(...losses.map((t) => t.pnl)) : 0,
    avgCost: costs.length ? costs.reduce((s, c) => s + c, 0) / costs.length : null,
  };
}

const SIZE_BUCKETS: { key: string; label: string; max: number }[] = [
  { key: '1', label: 'Under $5k', max: 5_000 },
  { key: '2', label: '$5k to $20k', max: 20_000 },
  { key: '3', label: '$20k to $50k', max: 50_000 },
  { key: '4', label: '$50k to $100k', max: 100_000 },
  { key: '5', label: '$100k to $250k', max: 250_000 },
  { key: '6', label: '$250k and up', max: Number.POSITIVE_INFINITY },
];

const HELD_BUCKETS: { key: string; label: string; max: number }[] = [
  { key: '1', label: 'Same day', max: 0 },
  { key: '2', label: '1 to 6 days', max: 6 },
  { key: '3', label: '1 to 4 weeks', max: 29 },
  { key: '4', label: '1 to 3 months', max: 89 },
  { key: '5', label: '3 months and more', max: Number.POSITIVE_INFINITY },
];

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const KIND_LABELS: Record<TradeKind, string> = { stock: 'Stocks', option: 'Options', unknown: 'Type unknown' };

function bucket(value: number, buckets: { key: string; label: string; max: number }[]) {
  return buckets.find((b) => value <= b.max) ?? buckets[buckets.length - 1];
}

function groupKey(t: ReviewTrade, by: BreakdownKey): { key: string; label: string } {
  switch (by) {
    case 'month':
      return { key: t.month, label: monthLabel(t.month) };
    case 'symbol':
      return { key: t.symbol, label: t.symbol };
    case 'type':
      return { key: t.kind, label: KIND_LABELS[t.kind] };
    case 'account':
      return { key: t.accountSuffix, label: t.accountLabel };
    case 'size': {
      if (t.cost == null) {
        return { key: '9', label: 'Size unknown' };
      }
      const b = bucket(t.cost, SIZE_BUCKETS);
      return { key: b.key, label: b.label };
    }
    case 'held': {
      if (t.heldDays == null) {
        switch (t.noBuyReason) {
          case 'expired':
            return { key: '91', label: 'No buy matched: expired worthless' };
          case 'no-order':
            return { key: '92', label: 'No buy matched: no sell order listed' };
          default:
            return { key: '93', label: 'No buy matched: no earlier buy on file' };
        }
      }
      const b = bucket(t.heldDays, HELD_BUCKETS);
      return { key: b.key, label: b.label };
    }
    case 'weekday': {
      const wd = chicagoParts(t.atMs).weekday;
      return { key: String(wd), label: WEEKDAYS[wd] };
    }
  }
}

export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** Groups trades and sums each group. Time-ordered groups keep their order; the rest go worst to best. */
export function breakdown(trades: ReviewTrade[], by: BreakdownKey): TradeGroup[] {
  const map = new Map<string, { label: string; rows: ReviewTrade[] }>();
  for (const t of trades) {
    const { key, label } = groupKey(t, by);
    const entry = map.get(key) ?? { label, rows: [] };
    entry.rows.push(t);
    map.set(key, entry);
  }
  const groups: TradeGroup[] = [...map.entries()].map(([key, v]) => ({
    key,
    label: v.label,
    summary: summarize(v.rows),
  }));
  const ordered = by === 'month' || by === 'size' || by === 'held' || by === 'weekday';
  if (ordered) {
    return groups.sort((a, b) => (by === 'weekday' ? Number(a.key) - Number(b.key) : a.key.localeCompare(b.key)));
  }
  return groups.sort((a, b) => a.summary.net - b.summary.net);
}

/** Running net, its high, and how far it has fallen from that high. Expects oldest-first rows. */
export function drawdown(trades: ReviewTrade[]): DrawdownInfo {
  let net = 0;
  let peak = 0;
  let peakAt: string | null = null;
  let maxDrawdown = 0;
  let troughAt: string | null = null;
  let maxPeakAt: string | null = null;
  for (const t of trades) {
    net += t.pnl;
    if (net > peak) {
      peak = net;
      peakAt = t.at;
    }
    if (peak - net > maxDrawdown) {
      maxDrawdown = peak - net;
      troughAt = t.at;
      maxPeakAt = peakAt;
    }
  }
  return {
    peak,
    peakAt: maxPeakAt ?? peakAt,
    troughAt,
    maxDrawdown,
    current: net,
    belowPeak: Math.max(0, peak - net),
  };
}

/** Share of all losses that came from the worst `n` trades, as a percentage. */
export function worstShare(trades: ReviewTrade[], n: number): number {
  const losses = trades.filter((t) => t.pnl < -FLAT).sort((a, b) => a.pnl - b.pnl);
  const total = losses.reduce((s, t) => s + t.pnl, 0);
  if (total === 0) {
    return 0;
  }
  return (losses.slice(0, n).reduce((s, t) => s + t.pnl, 0) / total) * 100;
}

/** Years, months, weeks and days (two largest units), with the day count when it helps. */
export function durationLabel(totalDays: number): string {
  if (totalDays < 1) {
    return 'same day';
  }
  let rest = totalDays;
  const years = Math.floor(rest / 365);
  rest -= years * 365;
  const months = Math.floor(rest / 30);
  rest -= months * 30;
  const weeks = Math.floor(rest / 7);
  rest -= weeks * 7;
  const parts: string[] = [];
  if (years) {
    parts.push(`${years} yr`);
  }
  if (months) {
    parts.push(`${months} mo`);
  }
  if (weeks) {
    parts.push(`${weeks} wk`);
  }
  if (rest) {
    parts.push(`${rest} d`);
  }
  const label = parts.slice(0, 2).join(' ');
  return totalDays >= 7 ? `${label} (${totalDays} d)` : label;
}

export interface TradeInsight {
  tone: 'good' | 'bad' | 'info';
  text: string;
}

function money(n: number): string {
  const abs = Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 0 });
  return `${n < 0 ? '-' : ''}$${abs}`;
}

/** Plain-language observations worked out from the trades on screen. */
export function insights(trades: ReviewTrade[]): TradeInsight[] {
  const out: TradeInsight[] = [];
  if (trades.length < 5) {
    return out;
  }
  const all = summarize(trades);
  if (all.lossesTotal < 0) {
    out.push({
      tone: 'info',
      text:
        `Gains of ${money(all.gains)} and losses of ${money(all.lossesTotal)} leave ${money(all.net)}. ` +
        `Losses took back ${Math.round((-all.lossesTotal / all.gains) * 100)} cents of every dollar won.`,
    });
  }
  const kinds = breakdown(trades, 'type').filter((g) => g.key !== 'unknown');
  if (kinds.length === 2) {
    const [worse, better] = kinds;
    if (worse.summary.net < 0 && better.summary.net > 0) {
      out.push({
        tone: 'bad',
        text:
          `${worse.label} lost ${money(worse.summary.net)} over ${worse.summary.count} closings while ` +
          `${better.label.toLowerCase()} made ${money(better.summary.net)}.`,
      });
    }
  }
  const symbols = breakdown(trades, 'symbol');
  const drag = symbols[0];
  if (drag && drag.summary.net < 0) {
    out.push({
      tone: 'bad',
      text:
        `${drag.label} is the biggest drag: ${money(drag.summary.net)} across ${drag.summary.count} closings, ` +
        `${Math.round(drag.summary.winRate)}% of them winners.`,
    });
  }
  const lead = symbols[symbols.length - 1];
  if (lead && lead.summary.net > 0) {
    out.push({
      tone: 'good',
      text: `${lead.label} is the biggest contributor: ${money(lead.summary.net)} across ${lead.summary.count} closings.`,
    });
  }
  const share = worstShare(trades, 10);
  if (share > 0) {
    out.push({
      tone: 'bad',
      text: `The 10 worst closings account for ${Math.round(share)}% of all losses, so a few trades decide the result.`,
    });
  }
  const sizes = breakdown(trades, 'size').filter((g) => g.key !== '9');
  const big = sizes[sizes.length - 1];
  if (sizes.length >= 3 && big && big.summary.count >= 5) {
    const rest = summarize(trades.filter((t) => t.cost != null && groupKey(t, 'size').key !== big.key));
    out.push({
      tone: big.summary.net < 0 ? 'bad' : 'info',
      text:
        `Closings costing ${big.label.toLowerCase().replace('and up', 'or more')} netted ${money(big.summary.net)} ` +
        `over ${big.summary.count} trades; everything smaller netted ${money(rest.net)}.`,
    });
  }
  const dd = drawdown(trades);
  if (dd.belowPeak > 0 && dd.peak > 0) {
    out.push({
      tone: 'bad',
      text: `The running net peaked at ${money(dd.peak)} and now sits ${money(dd.belowPeak)} below that high.`,
    });
  }
  return out;
}
