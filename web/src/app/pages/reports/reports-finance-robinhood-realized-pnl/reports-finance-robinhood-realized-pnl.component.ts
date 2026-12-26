import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import {
  RobinhoodBrokerAccountPnlDto,
  RobinhoodBrokerCloseDto,
  RobinhoodBrokerPnlDto,
} from '../../../models/finance.models';
import { FinanceApiService } from '../../../services/finance-api.service';
import { formatHttpErrorDetail } from '../../../util/http-error';

export type AssetFilter = 'all' | 'stock' | 'option';
export type OutcomeFilter = 'all' | 'wins' | 'losses';
type SortKey = 'closed' | 'pnl' | 'pct';

/** Robinhood's realized P&L day runs midnight to midnight in New York, even for an account in Chicago. */
export const PNL_ZONE = 'America/New_York';

/** One closing trade laid out like Robinhood's "Realized profit & loss" list. */
export interface RealizedRow {
  key: string;
  symbol: string;
  side: string;
  type: string;
  quantity: number | null;
  closedAt: string | null;
  closedMs: number;
  realized: number;
  /** Realized gain on what was put in (the opening cost or credit); null when that is zero. */
  percent: number | null;
  /** Cash out (negative) or in (positive) when the position was opened. */
  opened: number;
  /** Cash in (positive) or out (negative) when it was closed; 0 for an option that expired. */
  closed: number;
  option: boolean;
  /** Calendar day in {@link PNL_ZONE}, as yyyy-mm-dd. */
  day: string;
}

export interface RealizedStats {
  realized: number;
  /** Robinhood's realized return as a percent; null when it could not be worked out. */
  returnPct: number | null;
  /** Share of trades that did not lose money, as a percent (Robinhood counts break-even as a win). */
  profitRate: number | null;
  /** Gains divided by losses; null when nothing lost money. */
  profitFactor: number | null;
  avgPerTrade: number | null;
  trades: number;
}

export interface MonthBar {
  /** yyyy-mm */
  key: string;
  label: string;
  value: number;
  trades: number;
}

/** One square on the month calendar. `day` is 0 for the blank squares before the 1st and after the last day. */
export interface CalendarDay {
  day: number;
  key: string;
  trades: number;
  value: number;
  /** Day's realized P&L over what those trades cost to open, as a percent. */
  percent: number | null;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** yyyy-mm-dd of an instant in {@link PNL_ZONE}. */
export function pnlDay(ms: number): string {
  if (!ms) {
    return '';
  }
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: PNL_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(ms));
}

/** Robinhood's closing price is per share, or per contract in dollars for options. */
export function toRow(c: RobinhoodBrokerCloseDto, index: number): RealizedRow {
  const qty = c.quantity ?? 0;
  const price = c.price ?? 0;
  const side = (c.side ?? '').trim().toLowerCase();
  const sign = side.startsWith('buy') ? -1 : side.startsWith('sell') ? 1 : 0;
  const closed = round2(sign * qty * price);
  const opened = round2(c.realizedPnl - closed);
  const option = c.assetType === 'option' || looksLikeOption(c.fillSymbol);
  const closedMs = c.executedAt ? Date.parse(c.executedAt) : Number.NaN;
  return {
    key: `${c.accountSuffix}-${c.executedAt}-${index}`,
    symbol: displaySymbol(c, option),
    side: side.startsWith('buy') ? 'Buy' : side.startsWith('sell') ? 'Sell' : option ? 'Expired' : 'Closed',
    type: orderTypeLabel(c.orderType),
    quantity: c.quantity,
    closedAt: c.executedAt,
    closedMs: Number.isNaN(closedMs) ? 0 : closedMs,
    realized: c.realizedPnl,
    percent: opened !== 0 ? (c.realizedPnl / Math.abs(opened)) * 100 : null,
    opened,
    closed,
    option,
    day: pnlDay(Number.isNaN(closedMs) ? 0 : closedMs),
  };
}

/** Same figures as Robinhood's header: total, win rate, gains ÷ losses, average and count. */
export function summarize(rows: RealizedRow[], robinhoodRate: number | null): RealizedStats {
  let realized = 0;
  let gains = 0;
  let losses = 0;
  let wins = 0;
  let invested = 0;
  for (const r of rows) {
    realized += r.realized;
    invested += Math.abs(r.opened);
    if (r.realized >= 0) {
      wins += 1;
      gains += r.realized;
    } else {
      losses += -r.realized;
    }
  }
  const n = rows.length;
  realized = round2(realized);
  return {
    realized,
    returnPct: robinhoodRate != null ? robinhoodRate * 100 : invested > 0 ? (realized / invested) * 100 : null,
    profitRate: n ? (wins / n) * 100 : null,
    profitFactor: losses > 0 ? gains / losses : null,
    avgPerTrade: n ? realized / n : null,
    trades: n,
  };
}

export function monthBars(rows: RealizedRow[], year: number): MonthBar[] {
  return rangeBars(rows, `${year}-01`, `${year}-12`);
}

/** One bar per month from `from` to `to` (both yyyy-mm, inclusive). */
export function rangeBars(rows: RealizedRow[], from: string, to: string): MonthBar[] {
  const bars: MonthBar[] = [];
  const index = new Map<string, MonthBar>();
  let y = Number(from.slice(0, 4));
  let m = Number(from.slice(5, 7));
  const endY = Number(to.slice(0, 4));
  const endM = Number(to.slice(5, 7));
  while (y < endY || (y === endY && m <= endM)) {
    const key = monthKey(y, m);
    const bar = { key, label: `${MONTHS[m - 1]} ${String(y).slice(2)}`, value: 0, trades: 0 };
    bars.push(bar);
    index.set(key, bar);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  for (const r of rows) {
    const bar = index.get(r.day.slice(0, 7));
    if (bar) {
      bar.value += r.realized;
      bar.trades += 1;
    }
  }
  return bars.map((b) => ({ ...b, value: round2(b.value) }));
}

export function monthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

/** Sunday-first month grid. Percent is the day's P&L over the opening cost of that day's trades. */
export function calendarDays(rows: RealizedRow[], year: number, month: number): CalendarDay[] {
  const prefix = `${year}-${String(month).padStart(2, '0')}-`;
  const byDay = new Map<string, { trades: number; value: number; cost: number }>();
  for (const r of rows) {
    if (!r.day.startsWith(prefix)) {
      continue;
    }
    const cell = byDay.get(r.day) ?? { trades: 0, value: 0, cost: 0 };
    cell.trades += 1;
    cell.value += r.realized;
    cell.cost += Math.abs(r.opened);
    byDay.set(r.day, cell);
  }
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: CalendarDay[] = [];
  for (let i = 0; i < firstWeekday; i++) {
    cells.push({ day: 0, key: `pad-start-${i}`, trades: 0, value: 0, percent: null });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const key = `${prefix}${String(day).padStart(2, '0')}`;
    const cell = byDay.get(key);
    const value = cell ? round2(cell.value) : 0;
    cells.push({
      day,
      key,
      trades: cell?.trades ?? 0,
      value,
      percent: cell && cell.cost > 0 ? (value / cell.cost) * 100 : null,
    });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ day: 0, key: `pad-end-${cells.length}`, trades: 0, value: 0, percent: null });
  }
  return cells;
}

export function monthLabel(year: number, month: number): string {
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

/** "Dec 2026", like the label on Robinhood's month picker. */
export function shortMonthLabel(key: string): string {
  return key ? `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}` : '';
}

/** "MRNA $270 CALL 2027-04-16" → "MRNA $270 Call 4/16/27"; the ticker alone when there was no fill. */
export function displaySymbol(c: RobinhoodBrokerCloseDto, option: boolean): string {
  const fill = (c.fillSymbol ?? '').trim();
  const m = /^([A-Z.]+)\s+\$([\d.]+)\s+(CALL|PUT)\s+(\d{4})-(\d{2})-(\d{2})$/i.exec(fill);
  if (m) {
    const [, ticker, strike, kind, y, mo, d] = m;
    const label = kind.charAt(0).toUpperCase() + kind.slice(1).toLowerCase();
    return `${ticker.toUpperCase()} $${Number(strike)} ${label} ${Number(mo)}/${Number(d)}/${y.slice(2)}`;
  }
  if (fill && option && fill.includes(' ')) {
    return fill;
  }
  return option ? `${c.symbol} option` : c.symbol;
}

function orderTypeLabel(raw: string | null | undefined): string {
  const t = (raw ?? '').trim().toLowerCase().replace(/_/g, ' ');
  if (!t) {
    return '';
  }
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function looksLikeOption(symbol: string | null | undefined): boolean {
  const s = (symbol ?? '').toUpperCase();
  return s.includes(' CALL') || s.includes(' PUT');
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** First year the app can pull; "Max" covers this year through today. */
export const FIRST_YEAR = 2024;

/** A year for the chart, or every year for "Max". */
export type ChartSpan = number | 'max';

@Component({
  selector: 'app-reports-finance-robinhood-realized-pnl',
  standalone: true,
  imports: [
    CurrencyPipe,
    DecimalPipe,
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
  ],
  templateUrl: './reports-finance-robinhood-realized-pnl.component.html',
  styleUrl: './reports-finance-robinhood-realized-pnl.component.scss',
})
export class ReportsFinanceRobinhoodRealizedPnlComponent implements OnInit {
  private readonly financeApi = inject(FinanceApiService);
  private readonly snackBar = inject(MatSnackBar);

  readonly currentYear = new Date().getFullYear();

  /** Bar chart over a span, or one month as a calendar. Clicking a bar never changes the view. */
  readonly view = signal<'chart' | 'calendar'>('chart');
  /** Chart span: a year (the current one is "YTD") or "max". */
  readonly span = signal<ChartSpan>(this.currentYear);
  /** Bar picked on the chart (yyyy-mm), or '' for the whole span. */
  readonly selMonth = signal('');
  /** Month shown on the calendar (yyyy-mm). */
  readonly calMonth = signal('');
  /** Year shown inside the month picker. */
  readonly pickerYear = signal(this.currentYear);
  /** Calendar day picked (yyyy-mm-dd), or '' for the whole month. */
  readonly day = signal('');
  readonly account = signal('3370');
  readonly asset = signal<AssetFilter>('all');
  readonly outcome = signal<OutcomeFilter>('all');
  readonly search = signal('');
  readonly searchOpen = signal(false);
  readonly sortKey = signal<SortKey>('closed');
  readonly sortDesc = signal(true);

  /** Robinhood pulls by calendar year; each loaded year is kept so switching back is instant. */
  readonly byYear = signal<ReadonlyMap<number, RobinhoodBrokerPnlDto>>(new Map());
  private readonly pending = signal<ReadonlySet<number>>(new Set());
  readonly loading = computed(() => this.pending().size > 0);

  readonly yearChoices: number[] = Array.from(
    { length: this.currentYear - FIRST_YEAR + 1 },
    (_, i) => this.currentYear - i,
  );

  readonly monthChoices = MONTHS.map((label, i) => ({ value: i + 1, label }));

  /** Years the current view needs. */
  readonly neededYears = computed<number[]>(() => {
    if (this.view() === 'calendar') {
      const key = this.calMonth();
      return [key ? Number(key.slice(0, 4)) : this.currentYear];
    }
    const span = this.span();
    return span === 'max' ? [...this.yearChoices].reverse() : [span];
  });

  /** Loaded pulls for the needed years, oldest first. */
  readonly pulls = computed(() =>
    this.neededYears()
      .map((y) => this.byYear().get(y))
      .filter((b): b is RobinhoodBrokerPnlDto => !!b),
  );

  /** The first needed pull that failed, so the page can say why nothing shows. */
  readonly failure = computed(() => this.pulls().find((b) => !b.available) ?? null);

  readonly accounts = computed<RobinhoodBrokerAccountPnlDto[]>(() => {
    for (const b of [...this.byYear().values()]) {
      if (b.accounts?.length) {
        return b.accounts;
      }
    }
    return [];
  });

  readonly accountLabel = computed(() => {
    const a = this.accounts().find((x) => x.accountSuffix === this.account());
    return a ? `${a.accountLabel} ••••${a.accountSuffix}` : `••••${this.account()}`;
  });

  /** Robinhood's own figures for the account when the chart shows one whole year. */
  readonly accountTotals = computed(() => {
    const span = this.span();
    if (this.view() !== 'chart' || span === 'max') {
      return null;
    }
    const pull = this.byYear().get(span);
    return pull?.accounts?.find((a) => a.accountSuffix === this.account()) ?? null;
  });

  private readonly accountRows = computed(() => {
    const suffix = this.account();
    const rows: RealizedRow[] = [];
    for (const pull of this.pulls()) {
      if (!pull.available) {
        continue;
      }
      pull.closes.forEach((c, i) => {
        if (c.accountSuffix === suffix) {
          rows.push(toRow(c, i));
        }
      });
    }
    return rows;
  });

  /** Account, asset and search applied; the period is applied after. */
  private readonly assetRows = computed(() => {
    const asset = this.asset();
    const q = this.search().trim().toUpperCase();
    return this.accountRows().filter(
      (r) =>
        (asset === 'all' || (asset === 'option' ? r.option : !r.option)) &&
        (!q || r.symbol.toUpperCase().includes(q)),
    );
  });

  /** Everything in the chart span or the calendar month. */
  private readonly scopeRows = computed(() => {
    if (this.view() === 'calendar') {
      const prefix = `${this.calMonth()}-`;
      return this.assetRows().filter((r) => r.day.startsWith(prefix));
    }
    const span = this.span();
    return span === 'max' ? this.assetRows() : this.assetRows().filter((r) => r.day.startsWith(`${span}-`));
  });

  /** The scope narrowed to the clicked bar, when there is one. */
  readonly periodRows = computed(() => {
    const sel = this.view() === 'chart' ? this.selMonth() : '';
    return sel ? this.scopeRows().filter((r) => r.day.startsWith(`${sel}-`)) : this.scopeRows();
  });

  readonly rows = computed(() => {
    const day = this.view() === 'calendar' ? this.day() : '';
    const outcome = this.outcome();
    const list = this.periodRows().filter((r) => {
      if (day && r.day !== day) {
        return false;
      }
      if (outcome === 'wins' && r.realized < 0) {
        return false;
      }
      if (outcome === 'losses' && r.realized >= 0) {
        return false;
      }
      return true;
    });
    const dir = this.sortDesc() ? -1 : 1;
    const key = this.sortKey();
    const value = (r: RealizedRow) =>
      key === 'pnl' ? r.realized : key === 'pct' ? (r.percent ?? Number.NEGATIVE_INFINITY) : r.closedMs;
    return [...list].sort((a, b) => (value(a) - value(b)) * dir);
  });

  /** True when the list is exactly Robinhood's whole-year window, so its own figures apply. */
  private readonly wholeYear = computed(
    () =>
      this.accountTotals() != null &&
      !this.selMonth() &&
      this.outcome() === 'all' &&
      this.asset() === 'all' &&
      !this.search().trim(),
  );

  readonly stats = computed(() =>
    summarize(this.rows(), this.wholeYear() ? (this.accountTotals()?.windowRate ?? null) : null),
  );

  /** Robinhood's year total, shown when the year's trades do not add up to it. */
  readonly mismatch = computed(() => {
    const totals = this.accountTotals();
    if (!this.wholeYear() || !totals || totals.windowTotal == null) {
      return null;
    }
    return Math.abs(this.stats().realized - totals.windowTotal) > 0.05 ? totals.windowTotal : null;
  });

  readonly bars = computed<MonthBar[]>(() => {
    const span = this.span();
    if (span !== 'max') {
      return rangeBars(this.scopeRows(), `${span}-01`, `${span}-12`);
    }
    const now = new Date();
    return rangeBars(this.scopeRows(), `${FIRST_YEAR}-01`, monthKey(now.getFullYear(), now.getMonth() + 1));
  });

  /** Every nth month is labelled so "Max" stays readable. */
  readonly labelEvery = computed(() => Math.max(1, Math.ceil(this.bars().length / 12)));

  readonly chartMax = computed(() => {
    const peak = Math.max(1, ...this.bars().map((b) => Math.abs(b.value)));
    const step = 10 ** Math.floor(Math.log10(peak));
    return Math.ceil(peak / step) * step;
  });

  readonly calendar = computed(() => {
    const key = this.calMonth();
    return this.view() === 'calendar' && key
      ? calendarDays(this.scopeRows(), Number(key.slice(0, 4)), Number(key.slice(5, 7)))
      : [];
  });

  readonly spanLabel = computed(() => {
    const span = this.span();
    return span === 'max' ? 'Max' : span === this.currentYear ? 'YTD' : String(span);
  });

  readonly calLabel = computed(() => shortMonthLabel(this.calMonth()));

  /** "December 2026", "Aug 2026" for a clicked bar, or the span. */
  readonly periodTitle = computed(() => {
    if (this.view() === 'calendar') {
      const key = this.calMonth();
      return key ? monthLabel(Number(key.slice(0, 4)), Number(key.slice(5, 7))) : '';
    }
    const sel = this.selMonth();
    if (sel) {
      return monthLabel(Number(sel.slice(0, 4)), Number(sel.slice(5, 7)));
    }
    const span = this.span();
    return span === 'max' ? `${FIRST_YEAR} to today` : span === this.currentYear ? `${span} to date` : String(span);
  });

  readonly chartHeight = 240;
  readonly chartWidth = 720;
  readonly chartLeft = 64;

  ngOnInit(): void {
    this.ensureLoaded();
  }

  /** Pulls the years the view needs that are not loaded yet; Refresh re-pulls the current year. */
  ensureLoaded(refresh = false): void {
    for (const year of this.neededYears()) {
      const have = this.byYear().has(year);
      if (this.pending().has(year) || (have && !(refresh && year === this.currentYear))) {
        continue;
      }
      this.pending.update((s) => new Set([...s, year]));
      this.financeApi.robinhoodExecutedTrades(year, refresh).subscribe({
        next: (res) => {
          const pull: RobinhoodBrokerPnlDto = res.broker ?? {
            available: false,
            pulledAt: null,
            total: 0,
            closings: 0,
            reconciled: false,
            warnings: [res.note ?? 'Robinhood realized P&L was not returned.'],
            closes: [],
          };
          this.byYear.update((m) => new Map(m).set(year, pull));
          this.done(year);
          const suffixes = this.accounts().map((a) => a.accountSuffix);
          if (suffixes.length && !suffixes.includes(this.account())) {
            this.account.set(suffixes[0]);
          }
        },
        error: (err) => {
          this.done(year);
          this.snackBar.open(formatHttpErrorDetail(err) || `Could not load realized P&L for ${year}`, 'Dismiss', {
            duration: 7000,
          });
        },
      });
    }
  }

  private done(year: number): void {
    this.pending.update((s) => {
      const next = new Set(s);
      next.delete(year);
      return next;
    });
  }

  refresh(): void {
    this.ensureLoaded(true);
  }

  setSpan(span: ChartSpan): void {
    this.span.set(span);
    this.selMonth.set('');
    this.ensureLoaded();
  }

  setAccount(suffix: string): void {
    this.account.set(suffix);
    this.day.set('');
  }

  setAsset(asset: AssetFilter): void {
    this.asset.set(asset);
    this.day.set('');
  }

  toggleSearch(): void {
    const open = !this.searchOpen();
    this.searchOpen.set(open);
    if (!open) {
      this.search.set('');
    }
  }

  /** Lists only that month's trades and stays on the chart; clicking the same bar again shows the span. */
  pickBar(bar: MonthBar): void {
    if (!bar.trades) {
      return;
    }
    this.selMonth.set(this.selMonth() === bar.key ? '' : bar.key);
  }

  /** Index-based form of {@link pickBar} for callers that only know the bar position. */
  openMonth(index: number): void {
    const bar = this.bars()[index];
    if (bar) {
      this.pickBar(bar);
    }
  }

  /** The calendar opens on the clicked bar, else the latest month with trades, else this month. */
  setView(view: 'chart' | 'calendar'): void {
    if (view === 'calendar') {
      let key = this.selMonth() || this.calMonth();
      if (!key) {
        const withTrades = this.bars().filter((b) => b.trades);
        const now = new Date();
        key = withTrades.length
          ? withTrades[withTrades.length - 1].key
          : monthKey(now.getFullYear(), now.getMonth() + 1);
      }
      this.calMonth.set(key);
      this.pickerYear.set(Number(key.slice(0, 4)));
    }
    this.day.set('');
    this.view.set(view);
    this.ensureLoaded();
  }

  pickCalMonth(year: number, month: number): void {
    this.calMonth.set(monthKey(year, month));
    this.pickerYear.set(year);
    this.day.set('');
    this.ensureLoaded();
  }

  shiftCalMonth(delta: number): void {
    const key = this.calMonth();
    if (!key) {
      return;
    }
    let y = Number(key.slice(0, 4));
    let m = Number(key.slice(5, 7)) + delta;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    if (!this.monthSelectable(y, m)) {
      return;
    }
    this.pickCalMonth(y, m);
  }

  canShiftCal(delta: number): boolean {
    const key = this.calMonth();
    if (!key) {
      return false;
    }
    const y = Number(key.slice(0, 4));
    const m = Number(key.slice(5, 7)) + delta;
    if (m < 1) {
      return this.monthSelectable(y - 1, 12);
    }
    if (m > 12) {
      return this.monthSelectable(y + 1, 1);
    }
    return this.monthSelectable(y, m);
  }

  /** Months from January of the first year through the current month. */
  monthSelectable(year: number, month: number): boolean {
    const now = new Date();
    return year >= FIRST_YEAR && monthKey(year, month) <= monthKey(now.getFullYear(), now.getMonth() + 1);
  }

  shiftPickerYear(delta: number): void {
    const next = this.pickerYear() + delta;
    if (next >= FIRST_YEAR && next <= this.currentYear) {
      this.pickerYear.set(next);
    }
  }

  /** A day with trades lists only that day; clicking it again shows the whole month. */
  pickDay(cell: CalendarDay): void {
    if (!cell.day || !cell.trades) {
      return;
    }
    this.day.set(this.day() === cell.key ? '' : cell.key);
  }

  sortBy(key: SortKey): void {
    if (this.sortKey() === key) {
      this.sortDesc.set(!this.sortDesc());
    } else {
      this.sortKey.set(key);
      this.sortDesc.set(true);
    }
  }

  sortMark(key: SortKey): string {
    return this.sortKey() === key ? (this.sortDesc() ? '↓' : '↑') : '';
  }

  barSlotWidth(): number {
    return (this.chartWidth - this.chartLeft) / Math.max(1, this.bars().length);
  }

  barSlotX(index: number): number {
    return this.chartLeft + index * this.barSlotWidth();
  }

  /** Bar geometry inside the SVG; positive bars rise from the middle line, negative ones drop. */
  barRect(index: number, value: number): { x: number; y: number; width: number; height: number } {
    const slot = this.barSlotWidth();
    const width = slot * 0.6;
    const mid = this.chartHeight / 2;
    const height = (Math.abs(value) / this.chartMax()) * (mid - 8);
    return {
      x: this.chartLeft + index * slot + (slot - width) / 2,
      y: value >= 0 ? mid - height : mid,
      width,
      height,
    };
  }

  barLabelX(index: number): number {
    return this.barSlotX(index) + this.barSlotWidth() / 2;
  }

  /** Closed-on time in Robinhood's P&L timezone, so it lines up with the calendar day. */
  closedLabel(iso: string | null): string {
    if (!iso) {
      return '';
    }
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) {
      return '';
    }
    const date = d.toLocaleDateString('en-US', { timeZone: PNL_ZONE, month: 'short', day: 'numeric' });
    const time = d.toLocaleTimeString('en-US', {
      timeZone: PNL_ZONE,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    return `${date} ${time}`;
  }

  signedMoney(n: number): string {
    const abs = Math.abs(n).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
    return `${n < 0 ? '−' : '+'}${abs}`;
  }

  compactMoney(n: number): string {
    return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  }

  assetLabel(): string {
    return this.asset() === 'stock' ? 'Stocks' : this.asset() === 'option' ? 'Options' : 'All assets';
  }

  outcomeLabel(): string {
    return this.outcome() === 'wins' ? 'Gains' : this.outcome() === 'losses' ? 'Losses' : 'All outcomes';
  }
}

