import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import {
  RobinhoodBrokerAccountPnlDto,
  RobinhoodBrokerCloseDto,
  RobinhoodBrokerPnlDto,
} from '../../../models/finance.models';
import { FinanceApiService } from '../../../services/finance-api.service';
import { formatHttpErrorDetail } from '../../../util/http-error';

export type AssetFilter = 'all' | 'stock' | 'option';
type SortKey = 'closed' | 'pnl' | 'pct';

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
  label: string;
  value: number;
  trades: number;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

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
  const bars = MONTHS.map((m) => ({ label: `${m} ${String(year).slice(2)}`, value: 0, trades: 0 }));
  for (const r of rows) {
    if (!r.closedMs) {
      continue;
    }
    const d = new Date(r.closedMs);
    if (d.getFullYear() !== year) {
      continue;
    }
    bars[d.getMonth()].value += r.realized;
    bars[d.getMonth()].trades += 1;
  }
  return bars.map((b) => ({ ...b, value: round2(b.value) }));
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

@Component({
  selector: 'app-reports-finance-robinhood-realized-pnl',
  standalone: true,
  imports: [
    CurrencyPipe,
    DecimalPipe,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSnackBarModule,
  ],
  templateUrl: './reports-finance-robinhood-realized-pnl.component.html',
  styleUrl: './reports-finance-robinhood-realized-pnl.component.scss',
})
export class ReportsFinanceRobinhoodRealizedPnlComponent implements OnInit {
  private readonly financeApi = inject(FinanceApiService);
  private readonly snackBar = inject(MatSnackBar);

  readonly year = signal(new Date().getFullYear());
  readonly account = signal('3370');
  readonly asset = signal<AssetFilter>('all');
  readonly sortKey = signal<SortKey>('closed');
  readonly sortDesc = signal(true);
  readonly loading = signal(false);
  readonly broker = signal<RobinhoodBrokerPnlDto | null>(null);

  readonly accounts = computed<RobinhoodBrokerAccountPnlDto[]>(() => this.broker()?.accounts ?? []);

  readonly accountTotals = computed(
    () => this.accounts().find((a) => a.accountSuffix === this.account()) ?? null,
  );

  private readonly accountRows = computed(() => {
    const b = this.broker();
    if (!b?.available) {
      return [];
    }
    return b.closes.filter((c) => c.accountSuffix === this.account()).map((c, i) => toRow(c, i));
  });

  readonly rows = computed(() => {
    const asset = this.asset();
    const list = this.accountRows().filter(
      (r) => asset === 'all' || (asset === 'option' ? r.option : !r.option),
    );
    const dir = this.sortDesc() ? -1 : 1;
    const key = this.sortKey();
    const value = (r: RealizedRow) =>
      key === 'pnl' ? r.realized : key === 'pct' ? (r.percent ?? Number.NEGATIVE_INFINITY) : r.closedMs;
    return [...list].sort((a, b) => (value(a) - value(b)) * dir);
  });

  readonly stats = computed(() =>
    summarize(this.rows(), this.asset() === 'all' ? (this.accountTotals()?.windowRate ?? null) : null),
  );

  /** Robinhood's own window total for the account, shown when the rows do not add up to it. */
  readonly mismatch = computed(() => {
    const totals = this.accountTotals();
    if (this.asset() !== 'all' || !totals || totals.windowTotal == null) {
      return null;
    }
    const diff = this.stats().realized - totals.windowTotal;
    return Math.abs(diff) > 0.05 ? totals.windowTotal : null;
  });

  readonly bars = computed(() => monthBars(this.rows(), this.year()));

  readonly chartMax = computed(() => {
    const peak = Math.max(1, ...this.bars().map((b) => Math.abs(b.value)));
    const step = 10 ** Math.floor(Math.log10(peak));
    return Math.ceil(peak / step) * step;
  });

  readonly chartHeight = 240;
  readonly chartWidth = 720;
  readonly chartLeft = 64;

  yearChoices(): number[] {
    const current = new Date().getFullYear();
    const years: number[] = [];
    for (let y = current; y >= 2024; y--) {
      years.push(y);
    }
    return years;
  }

  ngOnInit(): void {
    this.load();
  }

  load(refresh = false): void {
    this.loading.set(true);
    const year = this.year();
    this.financeApi.robinhoodExecutedTrades(year, refresh).subscribe({
      next: (res) => {
        if (year !== this.year()) {
          return;
        }
        this.broker.set(res.broker ?? null);
        const suffixes = (res.broker?.accounts ?? []).map((a) => a.accountSuffix);
        if (suffixes.length && !suffixes.includes(this.account())) {
          this.account.set(suffixes[0]);
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.snackBar.open(formatHttpErrorDetail(err) || 'Could not load realized P&L', 'Dismiss', {
          duration: 7000,
        });
      },
    });
  }

  onYearChange(year: number): void {
    this.year.set(year);
    this.load();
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

  /** Bar geometry inside the SVG; positive bars rise from the middle line, negative ones drop. */
  barRect(index: number, value: number): { x: number; y: number; width: number; height: number } {
    const plotWidth = this.chartWidth - this.chartLeft;
    const slot = plotWidth / 12;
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
    const slot = (this.chartWidth - this.chartLeft) / 12;
    return this.chartLeft + index * slot + slot / 2;
  }

  closedLabel(iso: string | null): string {
    if (!iso) {
      return '';
    }
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) {
      return '';
    }
    const date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    return `${date} ${time}`;
  }

  compactMoney(n: number): string {
    return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  }
}
