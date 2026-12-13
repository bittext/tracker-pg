import { RobinhoodBrokerCloseDto } from '../../../models/finance.models';
import { RhPredictCloseDto } from '../../../models/rh-predict.models';

export type DiagClass = 'stock' | 'option' | 'predict';

export const DIAG_CLASS_LABEL: Record<DiagClass, string> = {
  stock: 'Stocks',
  option: 'Options',
  predict: 'Prediction markets',
};

/** One closed trade, whatever it was, in the shape the breakdowns need. */
export interface DiagTrade {
  /** ISO instant of the close. */
  at: string;
  /** Central calendar day, yyyy-mm-dd. */
  day: string;
  /** Central calendar month, yyyy-mm. */
  month: string;
  cls: DiagClass;
  symbol: string;
  pnl: number;
  /** Cash value at the close (quantity x price). Null when the price is unknown. */
  notional: number | null;
  /** Exit price. For prediction markets this is 0 to 1 per contract. */
  price: number | null;
  accountSuffix: string | null;
}

/** Stock close-size cut-offs in dollars. */
export const STOCK_EDGES = [10_000, 30_000, 60_000];
/** Option close-size cut-offs in dollars of premium. */
export const OPTION_EDGES = [2_500, 10_000, 30_000];

const central = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Chicago',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function centralDay(iso: string): string | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return null;
  }
  return central.format(d);
}

export function fromBrokerCloses(closes: RobinhoodBrokerCloseDto[]): DiagTrade[] {
  const out: DiagTrade[] = [];
  for (const c of closes) {
    if (!c.executedAt || !Number.isFinite(c.realizedPnl)) {
      continue;
    }
    const day = centralDay(c.executedAt);
    if (!day) {
      continue;
    }
    const price = c.price ?? null;
    const qty = c.quantity ?? null;
    out.push({
      at: c.executedAt,
      day,
      month: day.slice(0, 7),
      cls: c.assetType === 'option' ? 'option' : 'stock',
      symbol: c.symbol,
      pnl: c.realizedPnl,
      notional: price != null && qty != null && price > 0 ? Math.abs(qty * price) : null,
      price,
      accountSuffix: c.accountSuffix,
    });
  }
  return out;
}

export function fromPredictCloses(closes: RhPredictCloseDto[]): DiagTrade[] {
  const out: DiagTrade[] = [];
  for (const c of closes) {
    if (!c.closedAt || !Number.isFinite(c.realized)) {
      continue;
    }
    const day = centralDay(c.closedAt);
    if (!day) {
      continue;
    }
    out.push({
      at: c.closedAt,
      day,
      month: day.slice(0, 7),
      cls: 'predict',
      symbol: 'Predict',
      pnl: c.realized,
      notional: c.quantity * c.price,
      price: c.price,
      accountSuffix: c.accountSuffix,
    });
  }
  return out;
}

export interface TradeStats {
  n: number;
  net: number;
  wins: number;
  losses: number;
  /** Percent of decided (won or lost) trades that won. */
  winRate: number | null;
  avgWin: number | null;
  /** Negative number. */
  avgLoss: number | null;
  grossWin: number;
  /** Negative number. */
  grossLoss: number;
  /** Gross win divided by gross loss. Null with no losses. */
  profitFactor: number | null;
  /** Win rate (percent) at which the average win and average loss would net to zero. */
  breakEvenWinRate: number | null;
  best: number | null;
  worst: number | null;
}

export function tradeStats(trades: { pnl: number }[]): TradeStats {
  let net = 0;
  let wins = 0;
  let losses = 0;
  let grossWin = 0;
  let grossLoss = 0;
  let best: number | null = null;
  let worst: number | null = null;
  for (const t of trades) {
    net += t.pnl;
    if (t.pnl > 0) {
      wins++;
      grossWin += t.pnl;
    } else if (t.pnl < 0) {
      losses++;
      grossLoss += t.pnl;
    }
    best = best === null ? t.pnl : Math.max(best, t.pnl);
    worst = worst === null ? t.pnl : Math.min(worst, t.pnl);
  }
  const decided = wins + losses;
  const avgWin = wins ? grossWin / wins : null;
  const avgLoss = losses ? grossLoss / losses : null;
  return {
    n: trades.length,
    net,
    wins,
    losses,
    winRate: decided ? (wins / decided) * 100 : null,
    avgWin,
    avgLoss,
    grossWin,
    grossLoss,
    profitFactor: grossLoss < 0 ? grossWin / -grossLoss : null,
    breakEvenWinRate:
      avgWin !== null && avgLoss !== null ? (-avgLoss / (avgWin + -avgLoss)) * 100 : null,
    best,
    worst,
  };
}

export interface ClassRow extends TradeStats {
  cls: DiagClass;
  label: string;
}

export function summaryByClass(trades: DiagTrade[]): ClassRow[] {
  const order: DiagClass[] = ['option', 'stock', 'predict'];
  return order
    .map((cls) => ({ cls, label: DIAG_CLASS_LABEL[cls], ...tradeStats(trades.filter((t) => t.cls === cls)) }))
    .filter((r) => r.n > 0);
}

export interface Concentration {
  n: number;
  net: number;
  worst: DiagTrade[];
  best: DiagTrade[];
  /** Sum of the worst `k` trades (negative). */
  worstSum: number;
  /** Net with the worst `k` trades removed. */
  netWithoutWorst: number;
  /** Share of all losses (percent) that came from the worst `k` trades. */
  worstShareOfLosses: number | null;
  /** Share of all gains (percent) that came from the best `k` trades. */
  bestShareOfGains: number | null;
}

export function concentration(trades: DiagTrade[], k = 5): Concentration {
  const sorted = [...trades].sort((a, b) => a.pnl - b.pnl);
  const worst = sorted.filter((t) => t.pnl < 0).slice(0, k);
  const best = sorted
    .filter((t) => t.pnl > 0)
    .slice(-k)
    .reverse();
  const stats = tradeStats(trades);
  const worstSum = worst.reduce((s, t) => s + t.pnl, 0);
  const bestSum = best.reduce((s, t) => s + t.pnl, 0);
  return {
    n: trades.length,
    net: stats.net,
    worst,
    best,
    worstSum,
    netWithoutWorst: stats.net - worstSum,
    worstShareOfLosses: stats.grossLoss < 0 ? (worstSum / stats.grossLoss) * 100 : null,
    bestShareOfGains: stats.grossWin > 0 ? (bestSum / stats.grossWin) * 100 : null,
  };
}

export interface BucketRow extends TradeStats {
  label: string;
  /** Lower bound, inclusive. */
  from: number;
  /** Upper bound, exclusive. Null for the open top bucket. */
  to: number | null;
}

function fmtEdge(v: number): string {
  return v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${v}`;
}

/** Splits closes by the cash value they closed at. `edges` are ascending dollar cut-offs. */
export function sizeBuckets(trades: DiagTrade[], edges: number[]): BucketRow[] {
  const rows: BucketRow[] = [];
  const bounds = [0, ...edges];
  for (let i = 0; i < bounds.length; i++) {
    const from = bounds[i];
    const to = i + 1 < bounds.length ? bounds[i + 1] : null;
    const label = i === 0 ? `Under ${fmtEdge(bounds[1])}` : to === null ? `${fmtEdge(from)} and over` : `${fmtEdge(from)} to ${fmtEdge(to)}`;
    const inBucket = trades.filter((t) => t.notional !== null && t.notional >= from && (to === null || t.notional < to));
    rows.push({ label, from, to, ...tradeStats(inBucket) });
  }
  return rows;
}

export interface SymbolRow extends TradeStats {
  symbol: string;
  /** Longest run of losing closes in a row. */
  maxLossStreak: number;
  /** Losing closes in a row at the end. */
  lossStreak: number;
  /** Three or more losses in a row now, or five or more at any point, and a net loss. */
  flagged: boolean;
}

export function symbolRows(trades: DiagTrade[]): SymbolRow[] {
  const by = new Map<string, DiagTrade[]>();
  for (const t of trades) {
    const list = by.get(t.symbol) ?? [];
    list.push(t);
    by.set(t.symbol, list);
  }
  const rows: SymbolRow[] = [];
  for (const [symbol, list] of by) {
    list.sort((a, b) => a.at.localeCompare(b.at));
    let run = 0;
    let max = 0;
    for (const t of list) {
      if (t.pnl < 0) {
        run++;
        max = Math.max(max, run);
      } else if (t.pnl > 0) {
        run = 0;
      }
    }
    const stats = tradeStats(list);
    rows.push({
      symbol,
      ...stats,
      maxLossStreak: max,
      lossStreak: run,
      flagged: stats.net < 0 && (run >= 3 || max >= 5),
    });
  }
  return rows.sort((a, b) => a.net - b.net);
}

export interface MonthRow {
  month: string;
  stock: number;
  option: number;
  predict: number;
  total: number;
  n: number;
  /** Stock win rate that month (percent). */
  stockWinRate: number | null;
}

export function monthRows(trades: DiagTrade[]): MonthRow[] {
  const months = [...new Set(trades.map((t) => t.month))].sort();
  return months.map((month) => {
    const list = trades.filter((t) => t.month === month);
    const sum = (cls: DiagClass) => list.filter((t) => t.cls === cls).reduce((s, t) => s + t.pnl, 0);
    return {
      month,
      stock: sum('stock'),
      option: sum('option'),
      predict: sum('predict'),
      total: list.reduce((s, t) => s + t.pnl, 0),
      n: list.length,
      stockWinRate: tradeStats(list.filter((t) => t.cls === 'stock')).winRate,
    };
  });
}

export interface ExitRow {
  key: 'won' | 'lost' | 'high' | 'low';
  label: string;
  n: number;
  net: number;
}

export interface PredictDetail {
  stats: TradeStats;
  exits: ExitRow[];
  activeDays: number;
  tradesPerDay: number;
  busiestDay: { day: string; n: number } | null;
  worstDay: { day: string; net: number } | null;
}

/** Prediction-market closes by how they ended, plus how often they were traded. */
export function predictDetail(trades: DiagTrade[]): PredictDetail | null {
  const list = trades.filter((t) => t.cls === 'predict');
  if (!list.length) {
    return null;
  }
  const exits: ExitRow[] = [
    { key: 'won', label: 'Settled at $1 (won)', n: 0, net: 0 },
    { key: 'lost', label: 'Settled at $0 (lost)', n: 0, net: 0 },
    { key: 'high', label: 'Sold at 50¢ to 99¢', n: 0, net: 0 },
    { key: 'low', label: 'Sold under 50¢', n: 0, net: 0 },
  ];
  const days = new Map<string, { n: number; net: number }>();
  for (const t of list) {
    const p = t.price ?? 0;
    const row = p >= 0.995 ? exits[0] : p <= 0.005 ? exits[1] : p >= 0.5 ? exits[2] : exits[3];
    row.n++;
    row.net += t.pnl;
    const d = days.get(t.day) ?? { n: 0, net: 0 };
    d.n++;
    d.net += t.pnl;
    days.set(t.day, d);
  }
  let busiest: { day: string; n: number } | null = null;
  let worst: { day: string; net: number } | null = null;
  for (const [day, d] of days) {
    if (!busiest || d.n > busiest.n) {
      busiest = { day, n: d.n };
    }
    if (!worst || d.net < worst.net) {
      worst = { day, net: d.net };
    }
  }
  return {
    stats: tradeStats(list),
    exits,
    activeDays: days.size,
    tradesPerDay: list.length / days.size,
    busiestDay: busiest,
    worstDay: worst,
  };
}

export type InsightTone = 'bad' | 'warn' | 'good' | 'info';

export interface Insight {
  tone: InsightTone;
  text: string;
}

function money(v: number): string {
  const abs = Math.abs(Math.round(v));
  return `${v < 0 ? '-' : ''}$${abs.toLocaleString('en-US')}`;
}

/** Plain-language findings drawn from the same numbers, in the order they matter. */
export function insights(trades: DiagTrade[], stockEdges: number[] = STOCK_EDGES): Insight[] {
  const out: Insight[] = [];
  const stocks = trades.filter((t) => t.cls === 'stock');
  const options = trades.filter((t) => t.cls === 'option');
  const predict = trades.filter((t) => t.cls === 'predict');

  if (stocks.length >= 10) {
    const c = concentration(stocks, 2);
    if (c.worstShareOfLosses !== null && c.worstShareOfLosses >= 40) {
      out.push({
        tone: 'bad',
        text: `The two worst stock trades lost ${money(c.worstSum)}, ${c.worstShareOfLosses.toFixed(0)}% of all stock losses. Without them stocks would net ${money(c.netWithoutWorst)}.`,
      });
    }
    const buckets = sizeBuckets(stocks, stockEdges);
    const big = buckets[buckets.length - 1];
    if (big.from > 0 && big.n >= 3 && big.net < 0) {
      const rest = stocks.filter((t) => t.notional === null || t.notional < big.from);
      out.push({
        tone: 'bad',
        text: `${big.n} stock closes of ${fmtEdge(big.from)} or more netted ${money(big.net)}; every smaller stock close netted ${money(tradeStats(rest).net)}.`,
      });
    }
  }

  const repeat = symbolRows(trades.filter((t) => t.cls !== 'predict')).filter((r) => r.flagged);
  for (const r of repeat.slice(0, 3)) {
    out.push({
      tone: 'warn',
      text: `${r.symbol}: ${r.losses} losing closes of ${r.n}, longest run ${r.maxLossStreak} in a row, net ${money(r.net)}. Stop after two losses on one name.`,
    });
  }

  if (options.length >= 10) {
    const c = concentration(options, 3);
    if (c.net > 0 && c.bestShareOfGains !== null && c.bestShareOfGains >= 60) {
      out.push({
        tone: 'info',
        text: `The three best option trades made ${c.bestShareOfGains.toFixed(0)}% of all option gains. The option edge is real but it leans on a few winners.`,
      });
    }
  }

  if (predict.length >= 30) {
    const s = tradeStats(predict);
    if (s.winRate !== null && s.breakEvenWinRate !== null) {
      const short = s.winRate < s.breakEvenWinRate;
      out.push({
        tone: short ? 'bad' : 'good',
        text: `Prediction markets need a ${s.breakEvenWinRate.toFixed(0)}% win rate to break even at the current average win and loss; the actual rate is ${s.winRate.toFixed(0)}% over ${s.n} closes (net ${money(s.net)}).`,
      });
    }
  }

  const traded = trades.filter((t) => t.cls !== 'predict');
  if (traded.length >= 20) {
    const latest = traded.reduce((m, t) => (t.at > m ? t.at : m), traded[0].at);
    const cut = new Date(new Date(latest).getTime() - 90 * 86_400_000).toISOString();
    const recent = tradeStats(traded.filter((t) => t.at >= cut));
    const earlier = tradeStats(traded.filter((t) => t.at < cut));
    if (earlier.n >= 10 && recent.n >= 10 && earlier.net > 0 && recent.net < 0) {
      out.push({
        tone: 'warn',
        text: `Stocks and options netted ${money(earlier.net)} before the last 90 days and ${money(recent.net)} in them.`,
      });
    }
  }
  return out;
}