import { CommonModule, CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { PageHeaderComponent } from '../../../components/page-header/page-header.component';
import {
  TR_ACCOUNT,
  TR_CLOSINGS,
  TR_NET,
  TR_OPTION_NET,
  TR_REVIEW_DATE,
  TR_RULES,
  TR_STOCK_NET,
  TR_WHY,
} from '../markets-lessons/trading-review.data';
import { RobinhoodExecutedTradesDto } from '../../../models/finance.models';
import { FinanceApiService } from '../../../services/finance-api.service';
import { formatHttpErrorDetail } from '../../../util/http-error';
import {
  BREAKDOWNS,
  BreakdownKey,
  ReviewTrade,
  TradeGroup,
  breakdown,
  buildReviewTrades,
  drawdown,
  durationLabel,
  insights,
  summarize,
  withRunningNet,
} from '../../../util/trade-review';

type TypeFilter = 'all' | 'stock' | 'option';
type OutcomeFilter = 'all' | 'win' | 'loss';
type SortKey = 'at' | 'symbol' | 'pnl' | 'returnPct' | 'cost' | 'heldDays';

interface ChartPoint {
  x: number;
  y: number;
}

const CHART_W = 900;
const CHART_H = 240;
const CHART_PAD = 14;

/** Every Robinhood closing trade for the year, what it earned or lost, and how the net was built. */
@Component({
  selector: 'app-markets-trade-review',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatFormFieldModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    PageHeaderComponent,
    RouterLink,
    CurrencyPipe,
    DecimalPipe,
  ],
  templateUrl: './markets-trade-review.component.html',
  styleUrl: './markets-trade-review.component.scss',
})
export class MarketsTradeReviewComponent implements OnInit {
  private readonly api = inject(FinanceApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly breakdowns = BREAKDOWNS;
  readonly yearChoices = (() => {
    const current = new Date().getFullYear();
    const years: number[] = [];
    for (let y = current; y >= 2024; y--) {
      years.push(y);
    }
    return years;
  })();

  readonly year = signal(new Date().getFullYear());
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly data = signal<RobinhoodExecutedTradesDto | null>(null);

  readonly account = signal('ALL');
  readonly type = signal<TypeFilter>('all');
  readonly outcome = signal<OutcomeFilter>('all');
  readonly symbol = signal('ALL');
  readonly by = signal<BreakdownKey>('month');
  readonly sortKey = signal<SortKey>('at');
  readonly sortDesc = signal(true);

  readonly brokerAvailable = computed(() => this.data()?.broker?.available === true);
  readonly warnings = computed(() => this.data()?.broker?.warnings ?? []);

  /** Every closing for the year, oldest first. */
  readonly allTrades = computed(() => buildReviewTrades(this.data()?.broker?.closes ?? []));

  /** Prefer the server's account list so Roth IRA (and others) still appear with no closes yet. */
  readonly accounts = computed(() => {
    const fromApi = this.data()?.accounts ?? [];
    if (fromApi.length > 0) {
      return fromApi.map((a) => ({ suffix: a.accountSuffix, label: a.label }));
    }
    const seen = new Map<string, string>();
    for (const t of this.allTrades()) {
      seen.set(t.accountSuffix, t.accountLabel);
    }
    return [...seen.entries()].map(([suffix, label]) => ({ suffix, label }));
  });

  readonly symbols = computed(() => [...new Set(this.allTrades().map((t) => t.symbol))].sort());
  readonly hasUnknownType = computed(() => this.allTrades().some((t) => t.kind === 'unknown'));

  /** Trades after the account, type and symbol filters; the outcome filter only narrows the table. */
  private readonly scoped = computed(() => {
    const account = this.account();
    const type = this.type();
    const symbol = this.symbol();
    return this.allTrades().filter(
      (t) =>
        (account === 'ALL' || t.accountSuffix === account) &&
        (type === 'all' || t.kind === type) &&
        (symbol === 'ALL' || t.symbol === symbol),
    );
  });

  /** Scoped trades with the running net worked out over just those trades. */
  readonly trades = computed(() => withRunningNet(this.scoped()));

  readonly summary = computed(() => summarize(this.trades()));

  /**
   * The saved review of the Individual account (written on a fixed date) next to the same account today, so you can
   * see what has changed since. The live side is empty until the closings have loaded.
   */
  readonly review = computed(() => {
    const savedOn = new Date(`${TR_REVIEW_DATE}T12:00:00`);
    const days = Math.max(0, Math.floor((Date.now() - savedOn.getTime()) / 86_400_000));
    const mine = this.allTrades().filter((t) => t.accountSuffix === TR_ACCOUNT);
    const live = this.year() === savedOn.getFullYear() && mine.length > 0 ? summarize(mine) : null;
    const liveStocks = live ? summarize(mine.filter((t) => t.kind === 'stock')).net : null;
    const liveOptions = live ? summarize(mine.filter((t) => t.kind === 'option')).net : null;
    return {
      savedOn,
      days,
      saved: { net: TR_NET, closings: TR_CLOSINGS, stocks: TR_STOCK_NET, options: TR_OPTION_NET },
      live: live
        ? {
            net: live.net,
            closings: live.count,
            stocks: liveStocks,
            options: liveOptions,
            netChange: live.net - TR_NET,
            newClosings: live.count - TR_CLOSINGS,
          }
        : null,
      rules: TR_RULES.map((r) => r.title),
      findings: TR_WHY.slice(0, 3).map((w) => w.title),
    };
  });
  readonly groups = computed<TradeGroup[]>(() => breakdown(this.trades(), this.by()));
  readonly maxGroupMagnitude = computed(() =>
    Math.max(1, ...this.groups().map((g) => Math.max(Math.abs(g.summary.net), g.summary.gains, -g.summary.lossesTotal))),
  );
  readonly dd = computed(() => drawdown(this.trades()));
  readonly notes = computed(() => insights(this.trades()));

  readonly rows = computed(() => {
    const outcome = this.outcome();
    const list = this.trades().filter(
      (t) => outcome === 'all' || (outcome === 'win' ? t.pnl > 0.005 : t.pnl < -0.005),
    );
    const key = this.sortKey();
    const dir = this.sortDesc() ? -1 : 1;
    const value = (t: ReviewTrade): number | string => {
      switch (key) {
        case 'at':
          return t.atMs;
        case 'symbol':
          return t.symbol;
        case 'pnl':
          return t.pnl;
        case 'returnPct':
          return t.returnPct ?? Number.NEGATIVE_INFINITY;
        case 'cost':
          return t.cost ?? Number.NEGATIVE_INFINITY;
        case 'heldDays':
          return t.heldDays ?? Number.NEGATIVE_INFINITY;
      }
    };
    return [...list].sort((a, b) => {
      const av = value(a);
      const bv = value(b);
      const cmp = typeof av === 'string' ? av.localeCompare(bv as string) : (av as number) - (bv as number);
      return cmp * dir || b.atMs - a.atMs;
    });
  });

  readonly chart = computed(() => {
    const list = this.trades();
    if (list.length < 2) {
      return null;
    }
    const t0 = list[0].atMs;
    const t1 = list[list.length - 1].atMs;
    const values = [0, ...list.map((t) => t.runningNet)];
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    const span = hi - lo || 1;
    const x = (ms: number) => CHART_PAD + ((ms - t0) / (t1 - t0 || 1)) * (CHART_W - 2 * CHART_PAD);
    const y = (v: number) => CHART_H - CHART_PAD - ((v - lo) / span) * (CHART_H - 2 * CHART_PAD);
    const points: ChartPoint[] = list.map((t) => ({ x: x(t.atMs), y: y(t.runningNet) }));
    const peak = list.reduce((best, t) => (t.runningNet > best.runningNet ? t : best), list[0]);
    return {
      path: points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
      zeroY: y(0),
      peak: { x: x(peak.atMs), y: y(peak.runningNet), label: this.money(peak.runningNet) },
      last: points[points.length - 1],
      from: this.shortDate(list[0].at),
      to: this.shortDate(list[list.length - 1].at),
      width: CHART_W,
      height: CHART_H,
    };
  });

  readonly shown = computed(() => this.rows().length);

  ngOnInit(): void {
    this.load();
  }

  /** Latest load; an earlier background reload must not overwrite a newer one. */
  private loadRequest = 0;

  load(refresh = false): void {
    this.loading.set(true);
    this.error.set(null);
    const request = ++this.loadRequest;
    this.api
      .robinhoodExecutedTrades(this.year(), refresh)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          if (request !== this.loadRequest) {
            return;
          }
          this.data.set(res);
          this.loading.set(false);
          if (this.account() !== 'ALL' && !this.accounts().some((a) => a.suffix === this.account())) {
            this.account.set('ALL');
          }
          if (this.symbol() !== 'ALL' && !this.symbols().includes(this.symbol())) {
            this.symbol.set('ALL');
          }
        },
        error: (err) => {
          if (request !== this.loadRequest) {
            return;
          }
          this.loading.set(false);
          this.error.set(formatHttpErrorDetail(err) || 'Could not load the trades');
        },
      });
  }

  onYearChange(): void {
    this.data.set(null);
    this.load();
  }

  sortBy(key: SortKey): void {
    if (this.sortKey() === key) {
      this.sortDesc.set(!this.sortDesc());
      return;
    }
    this.sortKey.set(key);
    this.sortDesc.set(key !== 'symbol');
  }

  sortIcon(key: SortKey): string {
    if (this.sortKey() !== key) {
      return '';
    }
    return this.sortDesc() ? '↓' : '↑';
  }

  /** Drills from a breakdown row into the trade list for that slice. */
  pickGroup(g: TradeGroup): void {
    if (this.by() === 'symbol') {
      this.symbol.set(g.key);
    } else if (this.by() === 'account') {
      this.account.set(g.key);
    } else if (this.by() === 'type' && (g.key === 'stock' || g.key === 'option')) {
      this.type.set(g.key);
    }
  }

  canPick(): boolean {
    return this.by() === 'symbol' || this.by() === 'account' || this.by() === 'type';
  }

  clearFilters(): void {
    this.account.set('ALL');
    this.type.set('all');
    this.outcome.set('all');
    this.symbol.set('ALL');
  }

  filtered(): boolean {
    return this.account() !== 'ALL' || this.type() !== 'all' || this.outcome() !== 'all' || this.symbol() !== 'ALL';
  }

  tone(n: number | null | undefined): 'win' | 'loss' | 'flat' {
    if (n == null || Math.abs(n) < 0.005) {
      return 'flat';
    }
    return n > 0 ? 'win' : 'loss';
  }

  /** Width of a bar showing `part` against `whole`, capped at the full track. */
  flowWidth(part: number, whole: number): string {
    return whole > 0 ? `${Math.min(100, (Math.abs(part) / whole) * 100).toFixed(1)}%` : '0%';
  }

  barWidth(n: number): string {
    return `${Math.min(100, (Math.abs(n) / this.maxGroupMagnitude()) * 100).toFixed(1)}%`;
  }

  kindLabel(t: ReviewTrade): string {
    return t.kind === 'stock' ? 'Stock' : t.kind === 'option' ? 'Option' : '—';
  }

  money(n: number): string {
    const abs = Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 0 });
    return `${n < 0 ? '-' : ''}$${abs}`;
  }

  shortDate(iso: string | null): string {
    if (!iso) {
      return '';
    }
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'America/Chicago',
    });
  }

  dateTime(iso: string): string {
    return new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'America/Chicago',
    });
  }

  held(t: ReviewTrade): string {
    return t.heldDays == null ? '—' : durationLabel(t.heldDays);
  }

  heldTitle(t: ReviewTrade): string {
    if (!t.firstBuyAt) {
      switch (t.noBuyReason) {
        case 'expired':
          return 'The option expired worthless, so there was no sell order. Robinhood still counts the loss, but the app cannot tie it to a buy date.';
        case 'no-order':
          return 'Robinhood reported this closing but no sell order was listed for it, so the buy could not be traced.';
        default:
          return 'The sell is listed, but no earlier buy for the same account and contract was in the synced orders (bought before the history starts, in another account, or via assignment or transfer).';
      }
    }
    const first = this.shortDate(t.firstBuyAt);
    const last = this.shortDate(t.lastBuyAt);
    return first === last
      ? `Bought ${first}, sold ${this.shortDate(t.at)}`
      : `Bought in lots from ${first} to ${last}, sold ${this.shortDate(t.at)}`;
  }

  priceTitle(t: ReviewTrade): string {
    return t.kind === 'option' ? 'Dollars per contract' : 'Dollars per share';
  }
}
