import {
  RobinhoodRhDailySnapshotHoldingDto,
  RobinhoodRhDailyTradeDto,
  RobinhoodRhDayTapePointDto,
  RobinhoodRhHoldingDto,
} from '../../../models/finance.models';

/** One plain sentence about what happened to a position. */
export interface PositionStory {
  key: string;
  /** "Closed", "Opened", "Added", "Reduced", "Went up", "Went down". */
  action: string;
  position: string;
  detail: string;
  /** Price moves only; buys and sells are not gains or losses by themselves. */
  tone: number;
}

export function money(value: number): string {
  return Math.abs(value).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

function qty(value: number): string {
  return Math.abs(value).toLocaleString('en-US', { maximumFractionDigits: 4 });
}

function isOption(h: RobinhoodRhHoldingDto): boolean {
  return (h.positionType ?? '').trim().toLowerCase() === 'option';
}

export function positionName(h: RobinhoodRhHoldingDto): string {
  const symbol = (h.symbol ?? '').trim();
  if (!isOption(h)) {
    return symbol;
  }
  const kind = (h.optionType ?? '').trim().toLowerCase();
  const label = kind === 'call' || kind === 'put' ? kind : 'option';
  const strike = h.strikePrice ? ` $${Number(h.strikePrice)}` : '';
  return `${symbol}${strike} ${label}${expiry(h.expirationDate)}`;
}

function expiry(value: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(typeof value === 'string' ? value : '');
  if (!m) {
    return '';
  }
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return ` (expires ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })})`;
}

/** "NVDA $135 CALL 2027-03-19" becomes "NVDA $135 call (expires Mar 19, 2027)". */
function tradeName(symbol: string | null | undefined): string {
  const raw = (symbol ?? '').trim();
  const m = /^([A-Z.]+)\s+\$([\d.]+)\s+(CALL|PUT)(?:\s+(\d{4}-\d{2}-\d{2}))?/i.exec(raw);
  return m ? `${m[1]} $${Number(m[2])} ${m[3].toLowerCase()}${expiry(m[4])}` : raw;
}

function units(h: RobinhoodRhHoldingDto, n: number): string {
  const one = Math.abs(n) === 1;
  const unit = isOption(h) ? (one ? 'contract' : 'contracts') : one ? 'share' : 'shares';
  return `${qty(n)} ${unit}`;
}

function moved(value: number | null | undefined): boolean {
  return value != null && value !== 0;
}

/** Describes a position's change since the previous snapshot in everyday words. */
export function positionStory(row: RobinhoodRhDailySnapshotHoldingDto, names?: Map<string, string>): PositionStory {
  const h = row.holding;
  const key = `${h.symbol}|${h.positionType}|${h.positionKey ?? ''}|${row.exited ? 'out' : 'in'}`;
  const position = names?.get(h.positionKey ?? '') ?? positionName(h);
  const now = h.marketValue ?? 0;
  const change = row.marketValueChange ?? 0;
  const before = now - change;
  const q = row.quantityChange ?? 0;

  if (moved(q)) {
    const held = h.quantity ?? 0;
    if (row.exited || held === 0) {
      return { key, action: 'Closed', position, detail: `${units(h, q)}, previously worth ${money(before)}`, tone: 0 };
    }
    if (Math.abs(held - q) < 0.00005) {
      return { key, action: 'Opened', position, detail: `${units(h, q)}, now worth ${money(now)}`, tone: 0 };
    }
    const grew = Math.abs(held) > Math.abs(held - q);
    return {
      key,
      action: grew ? 'Added' : 'Reduced',
      position,
      detail: `${units(h, q)}; now holding ${units(h, held)} worth ${money(now)}`,
      tone: 0,
    };
  }

  const price = row.currentUnitPriceChange;
  const priceNote = moved(price) ? ` (price ${price! > 0 ? 'up' : 'down'} ${money(price!)})` : '';
  return {
    key,
    action: change >= 0 ? 'Went up' : 'Went down',
    position,
    detail: `${money(change)}${priceNote}, now worth ${money(now)}`,
    tone: change,
  };
}

export function tradeStory(t: RobinhoodRhDailyTradeDto): string {
  const side = (t.side ?? '').toLowerCase() === 'sell' ? 'Sold' : 'Bought';
  const amount = t.quantity != null ? `${qty(t.quantity)} ` : '';
  const price = t.averagePrice != null ? ` at ${money(t.averagePrice)}` : '';
  return `${side} ${amount}${tradeName(t.symbol)}${price}`;
}

/** Whether a fill belongs to this position change: same ticker, same kind, same direction. */
function sameTrade(row: RobinhoodRhDailySnapshotHoldingDto, t: RobinhoodRhDailyTradeDto): boolean {
  const fill = (t.symbol ?? '').trim().toUpperCase();
  const ticker = (row.holding.chainSymbol || row.holding.symbol || '').trim().toUpperCase();
  const fillIsOption = / (CALL|PUT)\b/.test(fill);
  if (!ticker || fill.split(' ')[0] !== ticker.split(' ')[0] || fillIsOption !== isOption(row.holding)) {
    return false;
  }
  const side = (t.side ?? '').toLowerCase();
  return (row.quantityChange ?? 0) < 0 ? side === 'sell' : side === 'buy';
}

/** What the account holds at this moment: cash plus everything invested. */
export function holdingsNow(total: number, cash: number): string {
  const invested = Math.round(((total ?? 0) - (cash ?? 0)) * 100) / 100;
  if (Math.abs(invested) < 0.01) {
    return (cash ?? 0) > 0 ? 'All in cash' : 'Nothing held';
  }
  if ((cash ?? 0) < 0) {
    return `Holding ${money(invested)} invested, with ${money(cash)} borrowed on margin`;
  }
  return `Holding ${money(cash ?? 0)} cash and ${money(invested)} invested`;
}

export interface TapeStory {
  positions: PositionStory[];
  hidden: number;
  trades: string[];
  cash: string | null;
  now: string;
  quiet: string | null;
}

const MAX_POSITIONS = 5;

/** Learns each option's full contract name from the fills that opened or closed it. */
export function contractNames(tape: RobinhoodRhDayTapePointDto[] | null | undefined): Map<string, string> {
  const names = new Map<string, string>();
  for (const p of tape ?? []) {
    const changes = (p.holdingMoves ?? []).filter((r) => moved(r.quantityChange));
    for (const row of changes) {
      const key = row.holding.positionKey;
      if (!key || !isOption(row.holding)) {
        continue;
      }
      const fills = fillsFor(row, changes, p.trades ?? []);
      if (fills.length && fills.every((f) => f.symbol === fills[0].symbol)) {
        names.set(key, tradeName(fills[0].symbol));
      }
    }
  }
  return names;
}

function fillsFor(
  row: RobinhoodRhDailySnapshotHoldingDto,
  changes: RobinhoodRhDailySnapshotHoldingDto[],
  trades: RobinhoodRhDailyTradeDto[],
): RobinhoodRhDailyTradeDto[] {
  return trades.filter((t) => sameTrade(row, t) && changes.filter((o) => sameTrade(o, t)).length === 1);
}

export function tapeStory(p: RobinhoodRhDayTapePointDto, names?: Map<string, string>): TapeStory {
  const moves = (p.holdingMoves ?? []).filter((r) => moved(r.marketValueChange) || moved(r.quantityChange));
  // Buys and sells first, then the biggest price moves.
  const changes = moves.filter((r) => moved(r.quantityChange));
  const ordered = [
    ...changes,
    ...moves.filter((r) => !moved(r.quantityChange)),
  ];
  const unmatched = [...(p.trades ?? [])];
  const positions = ordered.slice(0, MAX_POSITIONS).map((row) => {
    const story = positionStory(row, names);
    if (!moved(row.quantityChange)) {
      return story;
    }
    const fills = fillsFor(row, changes, unmatched);
    if (!fills.length) {
      return story;
    }
    for (const f of fills) {
      unmatched.splice(unmatched.indexOf(f), 1);
    }
    const filled = fills.reduce((sum, f) => sum + (f.quantity ?? 0), 0);
    const priced = filled > 0 && fills.every((f) => f.averagePrice != null);
    const price = priced ? fills.reduce((sum, f) => sum + f.averagePrice! * (f.quantity ?? 0), 0) / filled : null;
    const verb = (row.quantityChange ?? 0) < 0 ? 'sold' : 'bought';
    const sameContract = isOption(row.holding) && fills.every((f) => f.symbol === fills[0].symbol);
    return {
      ...story,
      position: sameContract ? tradeName(fills[0].symbol) : story.position,
      detail: price != null ? `${story.detail} · ${verb} at ${money(price)}` : story.detail,
    };
  });
  const trades = unmatched.map(tradeStory);
  const cashChange = p.cashBalanceChange ?? 0;
  const cash = moved(cashChange)
    ? `Cash went from ${signedBalance(p.cashBalance - cashChange)} to ${signedBalance(p.cashBalance)}`
    : null;
  let quiet: string | null = null;
  if (!positions.length && !trades.length && !cash && !(p.flows?.length ?? 0)) {
    quiet = moved(p.valueChange) ? 'Small price changes across the account' : 'No change';
  }
  return {
    positions,
    hidden: Math.max(0, ordered.length - MAX_POSITIONS),
    trades,
    cash,
    now: holdingsNow(p.totalAccountValue, p.cashBalance),
    quiet,
  };
}

function signedBalance(value: number): string {
  return value < 0 ? `-${money(value)}` : money(value);
}
