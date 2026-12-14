import { CommonModule, CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { catchError, interval, of } from 'rxjs';
import { filter } from 'rxjs/operators';
import {
  RobinhoodRhDailySnapshotDetailDto,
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
  added: number;
  removed: number;
  at: string | null;
  kind: 'CLOSE' | 'LIVE' | null;
  snapshotId: number;
}

/** Display order of the account cards; any account not listed follows in report order. */
const ACCOUNT_ORDER = ['3370', '2835', '3550', '8696', '4123'];

/** All-accounts scoreboard shown above the per-account tabs. */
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
                [attr.aria-expanded]="selected === r.suffix"
                (click)="toggle(r.suffix)"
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

        @if (selectedRow(); as s) {
          <section class="sum__detail" [attr.aria-label]="s.label + ' details'">
            <header class="sum__detail-head">
              <h3 class="sum__detail-title">
                {{ s.label }} <span class="muted">••••{{ s.suffix }}</span>
              </h3>
              <button mat-icon-button type="button" aria-label="Close details" (click)="selected = null">
                <mat-icon>close</mat-icon>
              </button>
            </header>
            <dl class="sum__facts">
              <div>
                <dt>Value</dt>
                <dd>{{ s.value != null ? (s.value | currency) : '—' }}</dd>
              </div>
              <div>
                <dt>Invested</dt>
                <dd>{{ detail ? (detail.equityMarketValue | currency) : '—' }}</dd>
              </div>
              <div>
                <dt>Cash</dt>
                <dd>{{ detail ? (detail.cashBalance | currency) : '—' }}</dd>
              </div>
              <div>
                <dt>Since last close</dt>
                <dd [class.sum__pos]="isGain(s.sinceClose)" [class.sum__neg]="isLoss(s.sinceClose)">
                  {{ s.sinceClose != null ? (s.sinceClose | currency) : '—' }}
                </dd>
              </div>
              <div>
                <dt>Year {{ year }} after cash</dt>
                <dd [class.sum__pos]="isGain(s.yearChange)" [class.sum__neg]="isLoss(s.yearChange)">
                  {{ s.yearChange != null ? (s.yearChange | currency) : '—' }}
                </dd>
              </div>
              <div>
                <dt>Added / taken out</dt>
                <dd>{{ s.added | currency }} / {{ s.removed | currency }}</dd>
              </div>
            </dl>
            @if (detailLoading) {
              <p class="muted sum__empty">Loading holdings…</p>
            } @else if (holdings().length) {
              <div class="sum__scroll">
                <table class="sum__table">
                  <thead>
                    <tr>
                      <th>Holding</th>
                      <th class="sum__r">Quantity</th>
                      <th class="sum__r">Value</th>
                      <th class="sum__r">Change</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (h of holdings(); track h.symbol + h.type) {
                      <tr [class.sum__exited]="h.exited">
                        <td>
                          {{ h.symbol }}
                          @if (h.type && h.type !== 'long') {
                            <span class="muted">{{ h.type }}</span>
                          }
                          @if (h.exited) {
                            <span class="muted">sold</span>
                          }
                        </td>
                        <td class="sum__r">{{ h.quantity | number: '1.0-4' }}</td>
                        <td class="sum__r">{{ h.value | currency }}</td>
                        <td
                          class="sum__r"
                          [class.sum__pos]="isGain(h.change)"
                          [class.sum__neg]="isLoss(h.change)"
                        >
                          {{ h.change != null ? (h.change | currency) : '—' }}
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            } @else {
              <p class="muted sum__empty">No holdings in the latest capture.</p>
            }
            <p class="muted sum__empty">Open the account's tab below for the full change log.</p>
          </section>
        }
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
    .sum__detail {
      margin-top: 0.7rem;
      padding: 0.75rem 0.85rem 0.6rem;
      border: 1px solid var(--app-border, rgba(15, 23, 42, 0.12));
      border-radius: 12px;
      background: var(--app-surface, #fff);
    }
    .sum__detail-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
    }
    .sum__detail-title {
      margin: 0;
      font-size: 1rem;
      font-weight: 650;
    }
    .sum__facts {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
      gap: 0.6rem 1rem;
      margin: 0.5rem 0 0.2rem;
    }
    .sum__facts dt {
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: var(--app-text-muted, #64748b);
    }
    .sum__facts dd {
      margin: 0.1rem 0 0;
      font-size: 0.95rem;
      font-weight: 650;
      font-variant-numeric: tabular-nums;
    }
    .sum__scroll {
      max-height: 18rem;
      margin-top: 0.5rem;
      overflow: auto;
    }
    .sum__table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.82rem;
    }
    .sum__table th,
    .sum__table td {
      padding: 0.35rem 0.5rem;
      border-bottom: 1px solid var(--app-border, rgba(15, 23, 42, 0.08));
      text-align: left;
    }
    .sum__table th {
      font-size: 0.68rem;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: var(--app-text-muted, #64748b);
    }
    .sum__table .sum__r {
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
    .sum__exited {
      opacity: 0.6;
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

  readonly year = new Date().getFullYear();
  loading = false;
  capturing = false;

  daily: RobinhoodRhDailyTrackerReportDto | null = null;
  balances: RobinhoodRhPeriodBalancesDto | null = null;

  /** Suffix of the card whose details are open, or null when none is. */
  selected: string | null = null;
  detail: RobinhoodRhDailySnapshotDetailDto | null = null;
  detailLoading = false;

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
      next: (daily) => {
        this.daily = daily;
        this.loadDetail();
      },
      error: settle,
      complete: settle,
    });
    this.data.refreshBalances(this.year).subscribe({
      next: (balances) => (this.balances = balances),
      error: settle,
      complete: settle,
    });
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

  /** Opens or closes the details under the cards for one account. */
  toggle(suffix: string): void {
    this.selected = this.selected === suffix ? null : suffix;
    this.detail = null;
    this.loadDetail();
  }

  selectedRow(): SummaryRow | null {
    return this.selected ? (this.rows().find((r) => r.suffix === this.selected) ?? null) : null;
  }

  /** Holdings in the latest capture of the open account, largest first. */
  holdings(): { symbol: string; type: string; quantity: number; value: number; change: number | null; exited: boolean }[] {
    return (this.detail?.holdings ?? [])
      .map((h) => ({
        symbol: h.holding.symbol,
        type: h.holding.positionType,
        quantity: h.holding.quantity,
        value: h.holding.marketValue,
        change: h.marketValueChange,
        exited: h.exited,
      }))
      .sort((a, b) => b.value - a.value);
  }

  private loadDetail(): void {
    const id = this.selectedRow()?.snapshotId ?? 0;
    if (id <= 0) {
      this.detail = null;
      this.detailLoading = false;
      return;
    }
    const cached = this.data.detailCached(id);
    if (cached) {
      this.detail = cached;
      this.detailLoading = false;
      return;
    }
    this.detailLoading = true;
    this.data
      .snapshotDetail(id)
      .pipe(catchError(() => of(null)))
      .subscribe((row) => {
        if (this.selectedRow()?.snapshotId === id) {
          this.detail = row;
          this.detailLoading = false;
        }
      });
  }

  /** One row per account the Daily Tracker follows, Individual, Roth IRA, Agentic, Ammu's, then the rest. */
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
        added: figure?.added ?? 0,
        removed: figure?.removed ?? 0,
        at: latest?.at ?? null,
        kind: latest?.kind ?? null,
        snapshotId: latest?.snapshotId ?? 0,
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
