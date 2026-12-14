import { CommonModule, CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, DestroyRef, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { interval } from 'rxjs';
import { filter } from 'rxjs/operators';
import {
  RobinhoodRhDailyTrackerReportDto,
  RobinhoodRhPeriodAccountFigureDto,
  RobinhoodRhPeriodBalancesDto,
} from '../../../models/finance.models';
import { RobinhoodAccountDataService } from '../../../services/robinhood-account-data.service';
import { formatHttpErrorDetail } from '../../../util/http-error';
import { latestForAccount } from '../../reports/reports-finance-robinhood-account-tracker/robinhood-account-latest.util';

interface SummaryRow {
  suffix: string;
  label: string;
  value: number | null;
  sinceClose: number | null;
  yearChange: number | null;
  at: string | null;
  kind: 'CLOSE' | 'LIVE' | null;
}

/** Display order of the account cards; any account not listed follows in report order. */
const ACCOUNT_ORDER = ['3370', '3550', '8696', '4123', '2835'];

/**
 * All-accounts scoreboard. Each account card selects which account's full details the page shows below;
 * the page owns the selection and passes it back in.
 */
@Component({
  selector: 'app-accounts-summary-header',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    CurrencyPipe,
    DecimalPipe,
  ],
  template: `
    <section class="sum" aria-label="All accounts summary">
      <div class="sum__top">
        <article class="sum__total">
          <span class="sum__label">All accounts</span>
          <strong class="sum__big">{{ hasData() ? (combinedValue() | currency) : '—' }}</strong>
          <small class="muted">{{ asOfLabel() }}</small>
        </article>
        <article class="sum__stat">
          <span class="sum__label">Since last close</span>
          <strong
            class="sum__num"
            [class.sum__pos]="isGain(combinedSinceClose())"
            [class.sum__neg]="isLoss(combinedSinceClose())"
          >
            {{ combinedSinceClose() != null ? (combinedSinceClose()! | currency) : '—' }}
            @if (pct(combinedPriorTotal(), combinedSinceClose()); as p) {
              <em>{{ p | number: '1.2-2' }}%</em>
            }
          </strong>
          <small class="muted">Latest capture vs last 9:00 PM CT close</small>
        </article>
        <article class="sum__stat">
          <span class="sum__label">Year {{ year }}</span>
          @if (yearCombined(); as y) {
            <strong
              class="sum__num"
              [class.sum__pos]="isGain(y.afterCash)"
              [class.sum__neg]="isLoss(y.afterCash)"
            >
              {{ y.afterCash != null ? (y.afterCash | currency) : '—' }}
            </strong>
            <small class="muted">
              After cash · Added {{ y.added | currency }} · Taken out {{ y.removed | currency }}
            </small>
          } @else {
            <strong class="sum__num">—</strong>
            <small class="muted">Needs at least one 9:00 PM CT close</small>
          }
        </article>
        <div class="sum__actions">
          <button
            mat-flat-button
            type="button"
            (click)="captureLive()"
            [disabled]="capturing"
            title="Pull the latest balances, holdings and trades from Robinhood for every account"
          >
            @if (capturing) {
              <mat-spinner diameter="18" />
            } @else {
              <mat-icon>bolt</mat-icon>
            }
            Pull live
          </button>
        </div>
      </div>

      @if (rows().length) {
        <ul class="sum__accounts">
          @for (r of rows(); track r.suffix) {
            <li>
              <button
                type="button"
                class="sum__acct"
                [class.sum__acct--open]="selected === r.suffix"
                [attr.aria-pressed]="selected === r.suffix"
                (click)="select(r.suffix)"
              >
                <span class="sum__acct-name">
                  {{ r.label }} <span class="muted">••••{{ r.suffix }}</span>
                </span>
                <strong class="sum__acct-value">{{ r.value != null ? (r.value | currency) : '—' }}</strong>
                <span
                  class="sum__acct-year muted"
                  [class.sum__pos]="isGain(r.yearChange)"
                  [class.sum__neg]="isLoss(r.yearChange)"
                  title="Year to date, after cash"
                >
                  YTD {{ r.yearChange != null ? (r.yearChange | currency) : '—' }}
                </span>
                <span
                  class="sum__acct-change"
                  [class.sum__pos]="isGain(r.sinceClose)"
                  [class.sum__neg]="isLoss(r.sinceClose)"
                  title="Since last close"
                >
                  {{ r.sinceClose != null ? (r.sinceClose | currency) : '—' }}
                </span>
              </button>
            </li>
          }
        </ul>
      } @else if (!loading) {
        <p class="muted sum__empty">No account captures yet. Use Pull live to take the first one.</p>
      }
    </section>
  `,
  styles: `
    .sum {
      margin: 0.35rem 0 0.4rem;
      padding: 0.85rem 0.95rem 0.8rem;
      border: 1px solid var(--app-border, rgba(15, 23, 42, 0.12));
      border-radius: 14px;
      background: color-mix(in srgb, var(--mat-sys-primary, #1a5f4a) 6%, var(--app-surface, #fff));
    }
    .sum__top {
      display: grid;
      grid-template-columns: minmax(12rem, 1.3fr) repeat(2, minmax(10rem, 1fr)) auto;
      gap: 0.75rem 1.1rem;
      align-items: start;
    }
    .sum__label {
      display: block;
      margin-bottom: 0.25rem;
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: var(--app-text-muted, #64748b);
    }
    .sum__big {
      display: block;
      font-size: 1.7rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.025em;
      line-height: 1.15;
    }
    .sum__num {
      display: block;
      font-size: 1.2rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.02em;
      line-height: 1.2;
    }
    .sum__num em {
      margin-left: 0.3rem;
      font-style: normal;
      font-size: 0.78rem;
      font-weight: 650;
    }
    .sum small {
      display: block;
      margin-top: 0.25rem;
      font-size: 0.72rem;
      line-height: 1.35;
    }
    .sum__actions {
      display: flex;
      align-items: center;
      justify-content: flex-end;
    }
    .sum__accounts {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
      gap: 0.5rem;
      margin: 0.8rem 0 0;
      padding: 0.7rem 0 0;
      list-style: none;
      border-top: 1px solid var(--app-border, rgba(15, 23, 42, 0.1));
    }
    .sum__acct {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 0.1rem 0.6rem;
      width: 100%;
      padding: 0.5rem 0.65rem;
      border: 1px solid var(--app-border, rgba(15, 23, 42, 0.1));
      border-radius: 10px;
      background: var(--app-surface, #fff);
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    .sum__acct:hover,
    .sum__acct:focus-visible {
      outline: none;
      border-color: color-mix(in srgb, var(--mat-sys-primary, #1a5f4a) 45%, transparent);
    }
    .sum__acct--open {
      border-color: var(--mat-sys-primary, #1a5f4a);
      background: color-mix(in srgb, var(--mat-sys-primary, #1a5f4a) 8%, var(--app-surface, #fff));
    }
    .sum__acct-name {
      grid-column: 1;
      font-size: 0.8rem;
      font-weight: 600;
      min-width: 0;
    }
    .sum__acct-value {
      grid-column: 2;
      grid-row: 1;
      font-size: 0.95rem;
      font-variant-numeric: tabular-nums;
      text-align: right;
    }
    .sum__acct-change {
      grid-column: 2;
      grid-row: 2;
      font-size: 0.78rem;
      font-variant-numeric: tabular-nums;
      text-align: right;
    }
    .sum__acct-year {
      grid-column: 1;
      grid-row: 2;
      font-size: 0.74rem;
      font-variant-numeric: tabular-nums;
    }
    .sum__empty {
      margin: 0.7rem 0 0;
    }
    .sum__pos {
      color: #047857;
    }
    .sum__neg {
      color: #b91c1c;
    }
    @media (max-width: 900px) {
      .sum__top {
        grid-template-columns: 1fr 1fr;
      }
      .sum__total {
        grid-column: 1 / -1;
      }
      .sum__actions {
        grid-column: 1 / -1;
        justify-content: flex-start;
      }
    }
  `,
})
export class AccountsSummaryHeaderComponent implements OnInit {
  private readonly data = inject(RobinhoodAccountDataService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  private static readonly AUTO_REFRESH_MS = 60_000;

  /** Suffix of the card whose details the page is showing. */
  @Input() selected: string | null = null;
  @Output() selectedChange = new EventEmitter<string>();

  readonly year = new Date().getFullYear();
  loading = false;
  capturing = false;

  daily: RobinhoodRhDailyTrackerReportDto | null = null;
  balances: RobinhoodRhPeriodBalancesDto | null = null;

  ngOnInit(): void {
    // Paint the last known numbers straight away, then refresh quietly behind them.
    this.daily = this.data.dailyCached(this.year);
    this.balances = this.data.balancesCached(this.year);
    this.load();
    interval(AccountsSummaryHeaderComponent.AUTO_REFRESH_MS)
      .pipe(
        filter(() => !document.hidden && !this.loading),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.load());
    this.data.changed$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.load());
  }

  load(): void {
    this.loading = true;
    let pending = 2;
    const settle = (): void => {
      pending -= 1;
      if (pending <= 0) {
        this.loading = false;
      }
    };
    this.data.refreshDaily(this.year).subscribe({
      next: (daily) => (this.daily = daily),
      error: settle,
      complete: settle,
    });
    this.data.refreshBalances(this.year).subscribe({
      next: (balances) => (this.balances = balances),
      error: settle,
      complete: settle,
    });
  }

  select(suffix: string): void {
    this.selected = suffix;
    this.selectedChange.emit(suffix);
  }

  captureLive(): void {
    if (this.capturing) {
      return;
    }
    this.capturing = true;
    this.data.captureLive().subscribe({
      next: (result) => {
        this.capturing = false;
        this.snackBar.open(result.message, 'OK', { duration: 6000 });
      },
      error: (err) => {
        this.capturing = false;
        this.snackBar.open(formatHttpErrorDetail(err) || 'Live pull failed', 'Dismiss', { duration: 7000 });
      },
    });
  }

  /** One row per account the Daily Tracker follows: Individual, Agentic, Ammu's, Managed, Roth IRA, then the rest. */
  rows(): SummaryRow[] {
    const figures = this.balances?.yearBalance?.accounts ?? [];
    const columns = [...(this.daily?.accounts ?? [])];
    const rank = (suffix: string): number => {
      const i = ACCOUNT_ORDER.indexOf(suffix);
      return i < 0 ? ACCOUNT_ORDER.length : i;
    };
    // Array.prototype.sort is stable, so accounts outside the list keep their report order.
    columns.sort((a, b) => rank(a.accountSuffix) - rank(b.accountSuffix));
    return columns.map((col) => {
      const latest = latestForAccount(this.daily, col.accountSuffix);
      const figure: RobinhoodRhPeriodAccountFigureDto | undefined = figures.find(
        (f) => f.accountSuffix === col.accountSuffix,
      );
      return {
        suffix: col.accountSuffix,
        label: col.label,
        value: latest?.value ?? figure?.end ?? null,
        sinceClose: latest && latest.priorClose != null ? latest.value - latest.priorClose : null,
        yearChange: figure ? (figure.marketChange ?? figure.change ?? null) : null,
        at: latest?.at ?? null,
        kind: latest?.kind ?? null,
      };
    });
  }

  hasData(): boolean {
    return this.rows().some((r) => r.value != null);
  }

  combinedValue(): number {
    return this.rows().reduce((sum, r) => sum + (r.value ?? 0), 0);
  }

  /** Sum of the since-close change for the accounts that have a prior close to compare with. */
  combinedSinceClose(): number | null {
    const withChange = this.rows().filter((r) => r.sinceClose != null);
    return withChange.length ? withChange.reduce((sum, r) => sum + (r.sinceClose ?? 0), 0) : null;
  }

  /** What those same accounts were worth at the last close; the base for the percent change. */
  combinedPriorTotal(): number | null {
    const withChange = this.rows().filter((r) => r.sinceClose != null && r.value != null);
    return withChange.length ? withChange.reduce((sum, r) => sum + ((r.value ?? 0) - (r.sinceClose ?? 0)), 0) : null;
  }

  yearCombined(): { afterCash: number | null; added: number; removed: number } | null {
    const y = this.balances?.yearBalance;
    if (!y || (y.combinedStart == null && y.combinedEnd == null)) {
      return null;
    }
    return {
      afterCash: y.combinedMarketChange ?? y.combinedChange ?? null,
      added: y.combinedAdded ?? 0,
      removed: y.combinedRemoved ?? 0,
    };
  }

  asOfLabel(): string {
    let newest: SummaryRow | null = null;
    for (const r of this.rows()) {
      if (r.at && (!newest || new Date(r.at).getTime() > new Date(newest.at!).getTime())) {
        newest = r;
      }
    }
    if (!newest || !newest.at) {
      return 'No captures yet';
    }
    const when = `${new Date(newest.at).toLocaleString('en-US', {
      timeZone: 'America/Chicago',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })} CT`;
    return `${newest.kind === 'CLOSE' ? 'Official close' : 'Live'} · ${when}`;
  }

  isGain(value: number | null | undefined): boolean {
    return value != null && value > 0;
  }

  isLoss(value: number | null | undefined): boolean {
    return value != null && value < 0;
  }

  pct(base: number | null | undefined, change: number | null | undefined): number | null {
    if (base == null || change == null || !Number.isFinite(base) || base === 0) {
      return null;
    }
    return (change / base) * 100;
  }
}
