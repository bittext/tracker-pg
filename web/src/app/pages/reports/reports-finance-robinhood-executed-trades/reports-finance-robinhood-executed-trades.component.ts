import { CommonModule, CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, effect, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTabsModule } from '@angular/material/tabs';
import {
  RobinhoodCashIoExternalFlowDto,
  RobinhoodExecutedTradeDto,
  RobinhoodExecutedTradesDto,
  RobinhoodIndividualMarginPeekDto,
  RobinhoodIndividualMarginWatchDto,
} from '../../../models/finance.models';
import { RhPredictCloseDto } from '../../../models/rh-predict.models';
import { FinanceApiService } from '../../../services/finance-api.service';
import { RobinhoodCashIoApiService } from '../../../services/robinhood-cash-io-api.service';
import { RhPredictApiService } from '../../../services/rh-predict-api.service';
import { TradingJournalNavService } from '../../../services/trading-journal-nav.service';
import { UiLayoutService } from '../../../services/ui-layout.service';
import { formatHttpErrorDetail } from '../../../util/http-error';
import {
  PREDICT_DAY_DIALOG_CONFIG,
  PredictDayDialogComponent,
  PredictDayDialogData,
  PredictDaySummary,
  summarizePredictCloses,
} from './predict-day-dialog.component';
import { ReportsFinanceRobinhoodTaxDeskComponent } from '../reports-finance-robinhood-tax-desk/reports-finance-robinhood-tax-desk.component';
import { ReportsFinanceRobinhoodRealizedPnlComponent } from '../reports-finance-robinhood-realized-pnl/reports-finance-robinhood-realized-pnl.component';

/** Fills, cash in and out, and realized P&L for one kind of trade (shares or options). */
export interface AssetSummary {
  fills: number;
  /** Cash spent on buys. */
  bought: number;
  /** Cash received from sells. */
  sold: number;
  gains: number;
  losses: number;
  net: number;
}

interface DayPnlSummary {
  /** Every fill, shares and options together. */
  all: AssetSummary;
  stocks: AssetSummary;
  options: AssetSummary;
  gains: number;
  losses: number;
  net: number;
  closed: number;
}

/** What a sell earned or lost, ready to colour and print. */
export interface SellOutcome {
  amount: number;
  /** Return on what the position cost; null when the cost is unknown. */
  percent: number | null;
  tone: 'win' | 'loss' | 'flat';
  /** True when Robinhood had no closing for this sell and the figure is the FIFO estimate. */
  estimated: boolean;
}

/** How long a sell's position was held, counted from the buy(s) it was matched against. */
export interface HeldInfo {
  text: string;
  title: string;
}

/** How close the margin account is to a call, coloured from light green to red. */
export type MarginTone = 'low' | 'elevated' | 'high' | 'near' | 'call' | 'unknown';

export interface DayMargin {
  peek: RobinhoodIndividualMarginPeekDto;
  tone: MarginTone;
  /** Account value that can be lost before the buffer is gone (the dollar buffer), when known. */
  warning: string | null;
  estimated: boolean;
}

interface TradeDayGroup {
  key: string;
  label: string;
  trades: RobinhoodExecutedTradeDto[];
  summary: DayPnlSummary;
  /** All of the day's Predict closes rolled into one record; null when there were none. */
  predict: PredictDaySummary | null;
}

@Component({
  selector: 'app-reports-finance-robinhood-executed-trades',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatFormFieldModule,
    MatSelectModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatTabsModule,
    CurrencyPipe,
    DecimalPipe,
    ReportsFinanceRobinhoodTaxDeskComponent,
    ReportsFinanceRobinhoodRealizedPnlComponent,
  ],
  templateUrl: './reports-finance-robinhood-executed-trades.component.html',
  styleUrl: './reports-finance-robinhood-executed-trades.component.scss',
})
export class ReportsFinanceRobinhoodExecutedTradesComponent implements OnInit {
  private readonly financeApi = inject(FinanceApiService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly predictApi = inject(RhPredictApiService);
  private readonly cashIoApi = inject(RobinhoodCashIoApiService);
  private readonly dialog = inject(MatDialog);
  readonly journalNav = inject(TradingJournalNavService);
  private readonly uiLayout = inject(UiLayoutService);

  reportYear = new Date().getFullYear();
  sideFilter: 'all' | 'buy' | 'sell' | 'predict' = 'all';
  accountFilter = '';
  monthFilter: number | '' = '';
  dayFilter: number | '' = '';
  symbolFilter = '';
  loading = false;
  /** Latest load; an earlier background reload must not overwrite a newer one. */
  private loadRequest = 0;
  data: RobinhoodExecutedTradesDto | null = null;
  /** Margin standing by day for the Individual account; empty when it could not be loaded. */
  private marginByDay = new Map<string, RobinhoodIndividualMarginPeekDto>();
  /** Money sent to banks and outside accounts for the chosen year, month and account; null until loaded. */
  externalFlow: RobinhoodCashIoExternalFlowDto | null = null;
  /** Predict (event contract) closes; extra context, empty when they could not be loaded. */
  predictCloses: RhPredictCloseDto[] = [];
  /** Listed fills plus Robinhood closings that have no fill here (for example expired options). */
  rows: RobinhoodExecutedTradeDto[] = [];

  readonly monthChoices: { value: number; label: string }[] = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
  ];

  yearChoices(): number[] {
    const current = new Date().getFullYear();
    const years: number[] = [];
    for (let y = current; y >= 2024; y--) {
      years.push(y);
    }
    return years;
  }

  constructor() {
    effect(() => {
      const suffix = this.journalNav.insightsAccountSuffix();
      if (!this.uiLayout.usesInsightsRail()) {
        return;
      }
      this.accountFilter = suffix;
    });
  }

  ngOnInit(): void {
    this.load();
  }

  load(refresh = false): void {
    this.loading = true;
    const request = ++this.loadRequest;
    this.financeApi.robinhoodExecutedTrades(this.reportYear, refresh).subscribe({
      next: (res) => {
        if (request !== this.loadRequest) {
          return;
        }
        this.data = res;
        this.rows = this.withUnmatchedClosings(res);
        if (this.accountFilter && !res.accounts.some((a) => a.accountSuffix === this.accountFilter)) {
          this.accountFilter = '';
        }
        this.syncDayFilter();
        this.syncSymbolFilter();
        this.loading = false;
        this.loadMargin();
        this.loadPredicts();
        this.loadExternalFlow();
      },
      error: (err) => {
        if (request !== this.loadRequest) {
          return;
        }
        this.loading = false;
        this.snackBar.open(formatHttpErrorDetail(err) || 'Could not load executed trades', 'Dismiss', {
          duration: 7000,
        });
      },
    });
  }

  /** Cash I/O totals are extra context; if they fail to load the trade list still works. */
  loadExternalFlow(): void {
    const year = this.reportYear;
    this.cashIoApi
      .externalFlow(year, this.monthFilter === '' ? null : this.monthFilter, this.accountFilter || null)
      .subscribe({
        next: (flow) => {
          if (year === this.reportYear) {
            this.externalFlow = flow;
          }
        },
        error: () => (this.externalFlow = null),
      });
  }

  /** Share of the net gain (shares, options and Predict) that has left for banks and outside accounts. */
  takenOutShareOfNet(net: number): number | null {
    const flow = this.externalFlow;
    if (!flow || net <= 0) {
      return null;
    }
    return (Math.max(flow.netTakenOut, 0) / net) * 100;
  }

  /** "Chase $70,000 · Robinhood Coastal Banking ••••6310 $1,000" for the tooltip. */
  destinationsText(flow: RobinhoodCashIoExternalFlowDto): string {
    return flow.destinations.map((d) => `${d.name} ${this.money(d.amount)}`).join(' · ');
  }

  /** Predict closes ride along in the ledger; if they fail to load the trade list still works. */
  private loadPredicts(): void {
    this.predictApi.load().subscribe({
      next: (desk) => {
        this.predictCloses = desk.closes ?? [];
        this.syncDayFilter();
      },
      error: () => (this.predictCloses = []),
    });
  }

  /** Predict closes that pass the current filters (they have no stock, so a stock filter hides them). */
  private predictsMatching(opts: { ignoreDay?: boolean }): RhPredictCloseDto[] {
    if (this.sideFilter === 'buy' || this.symbolFilter) {
      return [];
    }
    return this.predictCloses.filter((c) => {
      const parts = this.localDateParts(c.closedAt);
      if (!parts || parts.year !== this.reportYear) {
        return false;
      }
      if (this.accountFilter && c.accountSuffix !== this.accountFilter) {
        return false;
      }
      if (this.monthFilter !== '' && parts.month !== this.monthFilter) {
        return false;
      }
      if (!opts.ignoreDay && this.dayFilter !== '' && parts.day !== this.dayFilter) {
        return false;
      }
      return true;
    });
  }

  /** Year-to-date (or filtered) Predict summary; null when there are no closes. */
  predictTotal(): PredictDaySummary | null {
    const closes = this.predictsMatching({});
    return closes.length ? summarizePredictCloses(closes) : null;
  }

  /** Share and option gains, losses and net with the Predict closes added in. */
  withPredict(
    base: { gains: number; losses: number; net: number },
    predict: PredictDaySummary,
  ): { gains: number; losses: number; net: number } {
    return {
      gains: base.gains + predict.gains,
      losses: base.losses + predict.lossAmount,
      net: base.net + predict.net,
    };
  }

  openPredict(group: TradeDayGroup): void {
    if (!group.predict) {
      return;
    }
    const data: PredictDayDialogData = { dayLabel: group.label, summary: group.predict };
    this.dialog.open(PredictDayDialogComponent, { ...PREDICT_DAY_DIALOG_CONFIG, data });
  }

  /** Margin figures are extra context; if they fail to load the trade list still works. */
  private loadMargin(): void {
    this.financeApi.robinhoodMarginWatch(this.reportYear).subscribe({
      next: (watch) => (this.marginByDay = this.indexMargin(watch)),
      error: () => (this.marginByDay = new Map()),
    });
  }

  private indexMargin(watch: RobinhoodIndividualMarginWatchDto): Map<string, RobinhoodIndividualMarginPeekDto> {
    const map = new Map<string, RobinhoodIndividualMarginPeekDto>();
    for (const day of watch.days ?? []) {
      const peeks = [day.close, ...(day.peeks ?? [])].filter((p): p is RobinhoodIndividualMarginPeekDto => !!p);
      const newest = peeks.reduce<RobinhoodIndividualMarginPeekDto | null>(
        (best, p) => (!best || Date.parse(p.capturedAt) > Date.parse(best.capturedAt) ? p : best),
        null,
      );
      if (newest) {
        map.set(day.date, newest);
      }
    }
    return map;
  }

  /** Margin standing at the end of a day (latest reading that day). Only for the Individual account. */
  marginFor(dayKey: string): DayMargin | null {
    if (this.accountFilter && this.accountFilter !== '3370') {
      return null;
    }
    const peek = this.marginByDay.get(dayKey);
    if (!peek) {
      return null;
    }
    const tone = this.marginTone(peek);
    const buffer = peek.bufferAmount;
    const warning =
      (tone === 'near' || tone === 'call' || tone === 'high') && buffer != null
        ? tone === 'call'
          ? 'At or below the maintenance requirement: a margin call is likely.'
          : `Account value only has to fall about ${this.money(buffer)} (${this.pct(peek.bufferPercent)}) before a margin call.`
        : null;
    return { peek, tone, warning, estimated: !(peek.maintenanceSource ?? '').startsWith('ROBINHOOD') };
  }

  /** Switches to the Margin tab and scrolls to the margin history once that tab has drawn. */
  openMarginView(): void {
    this.journalNav.openMarginWatch();
    this.scrollToMarginHistory(0);
  }

  private scrollToMarginHistory(attempt: number): void {
    const el = document.getElementById('margin-history');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (attempt < 20) {
      setTimeout(() => this.scrollToMarginHistory(attempt + 1), 250);
    }
  }

  marginTone(peek: RobinhoodIndividualMarginPeekDto): MarginTone {
    switch (peek.riskStatus) {
      case 'LOW':
        return 'low';
      case 'ELEVATED':
        return 'elevated';
      case 'HIGH':
        return 'high';
      case 'NEAR_CALL':
        return 'near';
      case 'CALL':
        return 'call';
      default:
        return 'unknown';
    }
  }

  private money(n: number): string {
    return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  }

  private pct(n: number | null | undefined): string {
    return n == null ? '' : `${n.toFixed(1)}%`;
  }

  /** Tickers currently in the list below (other filters applied; stock filter ignored). */
  symbolChoices(): string[] {
    const symbols = new Set<string>();
    for (const trade of this.tradesMatching({ ignoreSymbol: true })) {
      const ticker = this.underlying(trade.symbol);
      if (ticker) {
        symbols.add(ticker);
      }
    }
    return [...symbols].sort((a, b) => a.localeCompare(b));
  }

  dayChoices(): number[] {
    if (this.monthFilter === '') {
      return [];
    }
    const days = new Set<number>();
    for (const trade of this.tradesMatching({ ignoreDay: true })) {
      const parts = this.localDateParts(trade.executedAt);
      if (parts && parts.month === this.monthFilter) {
        days.add(parts.day);
      }
    }
    for (const close of this.predictsMatching({ ignoreDay: true })) {
      const parts = this.localDateParts(close.closedAt);
      if (parts && parts.month === this.monthFilter) {
        days.add(parts.day);
      }
    }
    return [...days].sort((a, b) => a - b);
  }

  onMonthChange(): void {
    this.syncDayFilter();
    this.syncSymbolFilter();
    this.loadExternalFlow();
  }

  onListFiltersChange(): void {
    this.syncSymbolFilter();
    this.loadExternalFlow();
  }

  visibleTrades(): RobinhoodExecutedTradeDto[] {
    return this.tradesMatching({});
  }

  private tradesMatching(opts: { ignoreDay?: boolean; ignoreSymbol?: boolean }): RobinhoodExecutedTradeDto[] {
    if (this.sideFilter === 'predict') {
      return [];
    }
    return this.rows.filter((t) => {
      if (this.sideFilter === 'buy' && !this.isBuy(t.side)) {
        return false;
      }
      if (this.sideFilter === 'sell' && !this.isSell(t.side)) {
        return false;
      }
      if (this.accountFilter && t.accountSuffix !== this.accountFilter) {
        return false;
      }
      if (!opts.ignoreSymbol && this.symbolFilter && this.underlying(t.symbol) !== this.symbolFilter) {
        return false;
      }
      const parts = this.localDateParts(t.executedAt);
      if (this.monthFilter !== '' && (!parts || parts.month !== this.monthFilter)) {
        return false;
      }
      if (!opts.ignoreDay && this.dayFilter !== '' && (!parts || parts.day !== this.dayFilter)) {
        return false;
      }
      return true;
    });
  }

  private syncDayFilter(): void {
    if (this.monthFilter === '') {
      this.dayFilter = '';
      return;
    }
    if (this.dayFilter !== '' && !this.dayChoices().includes(this.dayFilter)) {
      this.dayFilter = '';
    }
  }

  private syncSymbolFilter(): void {
    if (this.symbolFilter && !this.symbolChoices().includes(this.symbolFilter)) {
      this.symbolFilter = '';
    }
  }

  private underlying(symbol: string | null | undefined): string {
    if (!symbol?.trim()) {
      return '';
    }
    return symbol.trim().split(/\s+/)[0].toUpperCase();
  }

  private localDateParts(iso: string | null): { year: number; month: number; day: number } | null {
    if (!iso) {
      return null;
    }
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) {
      return null;
    }
    return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
  }

  dayGroups(): TradeDayGroup[] {
    const groups = new Map<string, RobinhoodExecutedTradeDto[]>();
    for (const trade of this.visibleTrades()) {
      const key = this.dayKey(trade.executedAt);
      const list = groups.get(key) ?? [];
      list.push(trade);
      groups.set(key, list);
    }
    const predictByDay = new Map<string, RhPredictCloseDto[]>();
    for (const close of this.predictsMatching({})) {
      const key = this.dayKey(close.closedAt);
      const list = predictByDay.get(key) ?? [];
      list.push(close);
      predictByDay.set(key, list);
      if (!groups.has(key)) {
        groups.set(key, []);
      }
    }
    return [...groups.entries()]
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([key, trades]) => {
        const ordered = [...trades].sort(
          (a, b) => this.executedMs(a.executedAt) - this.executedMs(b.executedAt),
        );
        return {
          key,
          label: this.dayLabel(key),
          trades: ordered,
          summary: this.pnlSummary(ordered),
          predict: predictByDay.has(key) ? summarizePredictCloses(predictByDay.get(key)!) : null,
        };
      });
  }

  private executedMs(iso: string | null | undefined): number {
    if (!iso) {
      return Number.POSITIVE_INFINITY;
    }
    const t = Date.parse(iso);
    return Number.isNaN(t) ? Number.POSITIVE_INFINITY : t;
  }

  buyCount(): number {
    return this.visibleTrades().filter((t) => this.isBuy(t.side)).length;
  }

  sellCount(): number {
    return this.visibleTrades().filter((t) => this.isSell(t.side)).length;
  }

  isBuy(side: string | null | undefined): boolean {
    return (side ?? '').trim().toLowerCase().startsWith('buy');
  }

  isSell(side: string | null | undefined): boolean {
    return (side ?? '').trim().toLowerCase().startsWith('sell');
  }

  sideLabel(side: string | null | undefined): string {
    const s = (side ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');
    if (!s) {
      return 'Trade';
    }
    if (s.startsWith('buy_to_open') || s === 'bto') {
      return 'BTO';
    }
    if (s.startsWith('buy_to_close') || s === 'btc') {
      return 'BTC';
    }
    if (s.startsWith('sell_to_open') || s === 'sto') {
      return 'STO';
    }
    if (s.startsWith('sell_to_close') || s === 'stc') {
      return 'STC';
    }
    if (s.startsWith('buy')) {
      return 'Buy';
    }
    if (s.startsWith('sell')) {
      return 'Sell';
    }
    return side!.charAt(0).toUpperCase() + side!.slice(1).toLowerCase();
  }

  isOption(trade: RobinhoodExecutedTradeDto | string | null | undefined): boolean {
    if (trade && typeof trade === 'object') {
      if (this.symbolLooksLikeOption(trade.symbol)) {
        return true;
      }
      if (trade.quantity != null && trade.averagePrice != null && trade.notional != null) {
        const raw = trade.quantity * trade.averagePrice;
        const x100 = raw * 100;
        if (Math.abs(trade.notional - x100) < 0.06 && Math.abs(trade.notional - raw) > 0.06) {
          return true;
        }
      }
      const side = (trade.side ?? '').trim();
      const tickerOnly = !!trade.symbol?.trim() && !/\s/.test(trade.symbol.trim());
      const whole = trade.quantity != null && Number.isInteger(Number(trade.quantity));
      const type = (trade.orderType ?? '').toLowerCase();
      return !side && tickerOnly && whole && (type === 'limit' || type === 'market');
    }
    return this.symbolLooksLikeOption(typeof trade === 'string' ? trade : null);
  }

  private symbolLooksLikeOption(symbol: string | null | undefined): boolean {
    const s = (symbol ?? '').trim().toUpperCase();
    if (!s) {
      return false;
    }
    if (s.includes(' CALL') || s.includes(' PUT') || s.includes(' $')) {
      return true;
    }
    return /^[A-Z]{1,6}\d{6}[CP]\d{8}$/.test(s.replace(/\s+/g, ''));
  }

  qtyLabel(trade: RobinhoodExecutedTradeDto): string {
    const qty = trade.quantity;
    if (qty == null) {
      return '';
    }
    const formatted = new Intl.NumberFormat('en-US', { maximumFractionDigits: 6 }).format(qty);
    const option = this.isOption(trade);
    const unit = option ? (qty === 1 ? 'contract' : 'contracts') : qty === 1 ? 'share' : 'shares';
    return `${formatted} ${unit}`;
  }

  /** True when Robinhood's realized P&L was pulled; gains, losses and net are hidden otherwise. */
  brokerAvailable(): boolean {
    return this.data?.broker?.available === true;
  }

  /** Robinhood's realized P&L for this row (never the FIFO estimate). */
  rowPnl(trade: RobinhoodExecutedTradeDto): number | null {
    return trade.brokerRealizedPnl ?? null;
  }

  /**
   * Profit or loss on a sell. Robinhood's figure when it has a closing for the fill, otherwise the
   * FIFO estimate (marked as such). Null for buys and for sells that have not closed anything yet.
   */
  sellOutcome(trade: RobinhoodExecutedTradeDto): SellOutcome | null {
    const broker = trade.brokerRealizedPnl ?? null;
    let amount: number | null = broker;
    let estimated = false;
    let percent: number | null = null;
    if (broker != null) {
      if (trade.notional != null) {
        const cost = trade.notional - broker;
        percent = cost > 0 ? (broker / cost) * 100 : null;
      }
    } else if (this.isSell(trade.side) && trade.realizedPnl != null) {
      amount = trade.realizedPnl;
      percent = trade.realizedPnlPercent;
      estimated = true;
    }
    if (amount == null) {
      return null;
    }
    const tone = amount > 0.004 ? 'win' : amount < -0.004 ? 'loss' : 'flat';
    return { amount, percent, tone, estimated };
  }

  /** True for a sell that has no profit or loss yet (opening sale, or nothing closed against it). */
  sellIsOpen(trade: RobinhoodExecutedTradeDto): boolean {
    return this.isSell(trade.side) && this.sellOutcome(trade) == null;
  }

  /** "Held 2 wk 5 d" from the buy(s) matched to this sell; null when no earlier buy was found. */
  heldInfo(trade: RobinhoodExecutedTradeDto): HeldInfo | null {
    if (!this.isSell(trade.side) || !trade.executedAt || !trade.firstBuyAt) {
      return null;
    }
    const sold = Date.parse(trade.executedAt);
    const first = Date.parse(trade.firstBuyAt);
    const last = Date.parse(trade.lastBuyAt ?? trade.firstBuyAt);
    if ([sold, first, last].some((n) => Number.isNaN(n))) {
      return null;
    }
    const day = 86_400_000;
    const longest = Math.max(0, Math.floor((sold - first) / day));
    const shortest = Math.max(0, Math.floor((sold - last) / day));
    const fmtDate = (ms: number) =>
      new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const soldDay = fmtDate(sold);
    if (longest === shortest) {
      return {
        text: `Held ${this.durationLabel(longest)}`,
        title: `Bought ${fmtDate(first)}, sold ${soldDay} (${this.plural(longest, 'day')})`,
      };
    }
    return {
      text: `Held ${this.durationLabel(shortest)} to ${this.durationLabel(longest)}`,
      title:
        `Bought in lots from ${fmtDate(first)} to ${fmtDate(last)}, sold ${soldDay} ` +
        `(${this.plural(shortest, 'day')} to ${this.plural(longest, 'day')})`,
    };
  }

  /** Years, months, weeks and days (two largest units), with the day count when it helps. */
  durationLabel(totalDays: number): string {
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

  private plural(n: number, unit: string): string {
    return `${n} ${unit}${n === 1 ? '' : 's'}`;
  }

  /** Robinhood closings with no fill in the list become rows so day and year totals stay complete. */
  private withUnmatchedClosings(res: RobinhoodExecutedTradesDto): RobinhoodExecutedTradeDto[] {
    const closings = res.broker?.available ? res.broker.closes.filter((c) => !c.matched) : [];
    const extra: RobinhoodExecutedTradeDto[] = closings.map((c) => ({
      symbol: c.symbol,
      side: c.side?.trim() ? c.side : 'closed',
      orderType: 'Robinhood closing',
      quantity: c.quantity,
      averagePrice: null,
      notional: null,
      state: 'closed',
      executedAt: c.executedAt,
      accountSuffix: c.accountSuffix,
      accountLabel: c.accountLabel,
      realizedPnl: null,
      realizedPnlPercent: null,
      brokerRealizedPnl: c.realizedPnl,
    }));
    return [...res.trades, ...extra];
  }

  yearPnl(): DayPnlSummary {
    return this.pnlSummary(this.visibleTrades());
  }

  pnlSummary(trades: RobinhoodExecutedTradeDto[]): DayPnlSummary {
    const blank = (): AssetSummary => ({ fills: 0, bought: 0, sold: 0, gains: 0, losses: 0, net: 0 });
    const all = blank();
    const stocks = blank();
    const options = blank();
    let gains = 0;
    let losses = 0;
    let net = 0;
    let closed = 0;
    for (const trade of trades) {
      const kind = this.isOption(trade) ? options : stocks;
      if (trade.notional != null) {
        for (const bucket of [all, kind]) {
          bucket.fills += 1;
          if (this.isSell(trade.side)) {
            bucket.sold += trade.notional;
          } else {
            bucket.bought += trade.notional;
          }
        }
      }
      const pnl = this.rowPnl(trade);
      if (pnl == null) {
        continue;
      }
      closed += 1;
      net += pnl;
      for (const bucket of [all, kind]) {
        bucket.net += pnl;
        if (pnl > 0) {
          bucket.gains += pnl;
        } else if (pnl < 0) {
          bucket.losses += Math.abs(pnl);
        }
      }
      if (pnl > 0) {
        gains += pnl;
      } else if (pnl < 0) {
        losses += Math.abs(pnl);
      }
    }
    return { all, stocks, options, gains, losses, net, closed };
  }

  timeLabel(iso: string | null): string {
    if (!iso) {
      return '';
    }
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) {
      return '';
    }
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }

  private dayKey(iso: string | null): string {
    if (!iso) {
      return 'unknown';
    }
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) {
      return 'unknown';
    }
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  private dayLabel(key: string): string {
    if (key === 'unknown') {
      return 'Unknown date';
    }
    const [year, month, day] = key.split('-').map((p) => Number(p));
    const date = new Date(year, month - 1, day);
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const yest = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
    const yestKey = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, '0')}-${String(yest.getDate()).padStart(2, '0')}`;
    if (key === todayKey) {
      return 'Today';
    }
    if (key === yestKey) {
      return 'Yesterday';
    }
    return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  }
}
