import { CommonModule, CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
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
  RobinhoodWeeklyProgressDto,
} from '../../../models/finance.models';
import { FinanceApiService } from '../../../services/finance-api.service';
import { RobinhoodAccountDataService } from '../../../services/robinhood-account-data.service';
import { formatHttpErrorDetail } from '../../../util/http-error';
import { latestForAccount } from '../../reports/reports-finance-robinhood-account-tracker/robinhood-account-latest.util';
import { AccountWeek, buildAccountWeeks } from './accounts-weekly.util';
import { RealizedRow, realizedRows } from './accounts-realized.util';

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
    DatePipe,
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

      @if (weekRows().length || weeklyLoading || weeklyProgress) {
        <div class="sum__weeks" aria-label="Weekly progress">
          <div class="sum__weeks-head">
            <h3>Week by week</h3>
            <div class="sum__weeks-scope" role="group" aria-label="Weekly progress scope">
              <button type="button" [class.sum__scope--on]="weeklyScope === 'all'" (click)="weeklyScope = 'all'">
                All accounts
              </button>
              @if (selectedLabel(); as name) {
                <button
                  type="button"
                  [class.sum__scope--on]="weeklyScope === 'selected'"
                  (click)="weeklyScope = 'selected'"
                >
                  {{ name }}
                </button>
              }
            </div>
          </div>
          @if (weeklyProgress && !weeklyProgress.available) {
            <p class="muted sum__weeks-note">
              Realized stocks and options could not be loaded from Robinhood.
              {{ weeklyProgress.warnings[0] }}
            </p>
          }
          <p class="muted sum__weeks-note">
            <strong>Stocks, Options and Total</strong> are the profit or loss locked in by trades closed that week,
            measured against what you paid, so they follow Robinhood's realized P&amp;L. <strong>Account value</strong> is how the account's value moved during the week after deposits and withdrawals. They
            differ when you sell something that was already down: the loss is counted in the week of the sale here,
            but it had already reduced the account value in earlier weeks.
          </p>
          <div class="sum__weeks-wrap">
            <table class="sum__weeks-table">
              <thead>
                <tr>
                  <th>Week of</th>
                  <th class="sum__r">Stocks</th>
                  <th class="sum__r">Options</th>
                  <th class="sum__r">Total</th>
                  <th class="sum__bar-col"></th>
                  <th class="sum__r" title="Account value at the start of the week (the previous close)">Start value</th>
                  <th class="sum__r" title="Account change as a percent of the account value at the start of the week">Account %</th>
                  <th class="sum__r">S&amp;P 500</th>
                  <th class="sum__r">NASDAQ 100</th>
                  <th class="sum__r">Semis</th>
                  <th class="sum__r" title="Prediction-market contracts closed this week. Robinhood leaves these out of its stock and option P&L.">Prediction mkts</th>
                  <th class="sum__r" title="How much the paper gain or loss on positions you still hold moved this week. Selling a stock that was up on paper removes that gain from here.">Open positions</th>
                  <th class="sum__r" title="What is left of the account value change after stocks, options, prediction markets and open positions: dividends, interest, fees and anything not matched">Other</th>
                  <th class="sum__r" title="How much the account value changed during the week, after deposits and withdrawals">Account value</th>
                  <th class="sum__r" title="Money moved into the account from outside this week">Added</th>
                  <th class="sum__r" title="Money moved out of the account to outside this week">Removed</th>
                  <th class="sum__r" title="Added minus removed this week. Negative means transfers reduced the account.">Net transfers</th>
                  <th class="sum__r" title="Start value plus account value plus net transfers. This is the next week's start value.">End value</th>
                </tr>
              </thead>
              <tbody>
                @for (w of visibleWeekRows(); track w.start) {
                  <tr [class.sum__row--win]="w.total >= bigWeek" [class.sum__row--loss]="w.total <= -bigWeek">
                    <td>
                      {{ w.start | date: 'MMM d' }}
                      @if (w.partial) {
                        <span class="sum__live">so far</span>
                      }
                    </td>
                    <td class="sum__r" [class.sum__pos]="isGain(w.stocks)" [class.sum__neg]="isLoss(w.stocks)">
                      {{ money(w.stocks) }}
                    </td>
                    <td class="sum__r" [class.sum__pos]="isGain(w.options)" [class.sum__neg]="isLoss(w.options)">
                      {{ money(w.options) }}
                    </td>
                    <td class="sum__r" [class.sum__pos]="isGain(w.total)" [class.sum__neg]="isLoss(w.total)">
                      <strong>{{ money(w.total) }}</strong>
                    </td>
                    <td class="sum__bar-col">
                      <span class="sum__minibar" aria-hidden="true">
                        <span
                          class="sum__minibar-fill"
                          [class.sum__minibar-fill--down]="w.total < 0"
                          [style.width.%]="barWidth(w.total)"
                        ></span>
                      </span>
                    </td>
                    <td class="sum__r">{{ w.accountStart != null ? money(w.accountStart) : '—' }}</td>
                    <td class="sum__r" [class.sum__pos]="isGain(w.accountChangePct)" [class.sum__neg]="isLoss(w.accountChangePct)">
                      {{ pctText(w.accountChangePct) }}
                    </td>
                    <td class="sum__r" [class.sum__pos]="isGain(w.spx)" [class.sum__neg]="isLoss(w.spx)">{{ pctText(w.spx) }}</td>
                    <td class="sum__r" [class.sum__pos]="isGain(w.ndx)" [class.sum__neg]="isLoss(w.ndx)">{{ pctText(w.ndx) }}</td>
                    <td class="sum__r" [class.sum__pos]="isGain(w.smh)" [class.sum__neg]="isLoss(w.smh)">{{ pctText(w.smh) }}</td>
                    <td class="sum__r" [class.sum__pos]="isGain(w.predictions)" [class.sum__neg]="isLoss(w.predictions)">{{ w.predictions ? money(w.predictions) : '—' }}</td>
                    <td class="sum__r" [class.sum__pos]="isGain(w.openChange)" [class.sum__neg]="isLoss(w.openChange)">{{ w.openChange != null ? money(w.openChange) : '—' }}</td>
                    <td class="sum__r" [class.sum__pos]="isGain(otherChange(w))" [class.sum__neg]="isLoss(otherChange(w))">
                      {{ otherChange(w) != null ? money(otherChange(w)!) : '—' }}
                    </td>
                    <td class="sum__r" [class.sum__pos]="isGain(w.accountChange)" [class.sum__neg]="isLoss(w.accountChange)">
                      {{ w.accountChange != null ? money(w.accountChange) : '—' }}
                    </td>
                    <td class="sum__r" [class.sum__pos]="isGain(w.accountAdded)">
                      {{ w.accountAdded != null ? money(w.accountAdded) : '—' }}
                    </td>
                    <td class="sum__r" [class.sum__neg]="isGain(w.accountRemoved)">
                      {{ w.accountRemoved != null ? (isGain(w.accountRemoved) ? '-' : '') + money(w.accountRemoved) : '—' }}
                    </td>
                    <td class="sum__r" [class.sum__pos]="isGain(netTransfer(w))" [class.sum__neg]="isLoss(netTransfer(w))">
                      {{ netTransfer(w) != null ? money(netTransfer(w)!) : '—' }}
                    </td>
                    <td class="sum__r">{{ w.accountEnd != null ? money(w.accountEnd) : '—' }}</td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="18" class="muted">
                      {{ weeklyLoading ? 'Loading realized trades…' : 'No closed trades this year for this selection.' }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          @if (hiddenWeeks() > 0) {
            <button type="button" class="sum__more" (click)="showAllWeeks = true">
              Show all weeks ({{ hiddenWeeks() }} more)
            </button>
          } @else if (showAllWeeks && weekRows().length > recentWeeks) {
            <button type="button" class="sum__more" (click)="showAllWeeks = false">Show recent weeks only</button>
          }
          <p class="muted sum__weeks-note">
            Market figures are the weekly percent move, Friday close against the prior Friday. Red rows lost
            {{ bigWeek | currency: 'USD':'symbol':'1.0-0' }} or more in the week; green rows made that much or more.
            Weeks with no closed trades are not listed.
          </p>

          @if (monthRows().length) {
            <h3 class="sum__months-title">Month by month</h3>
            <div class="sum__weeks-wrap">
              <table class="sum__weeks-table">
                <thead>
                  <tr>
                    <th>Month</th>
                    <th class="sum__r">Stocks</th>
                    <th class="sum__r">Options</th>
                    <th class="sum__r">Total</th>
                    <th class="sum__r" title="Account value at the start of the month (the previous close)">Start value</th>
                    <th class="sum__r" title="Account change as a percent of the account value at the start of the month">Account %</th>
                    <th class="sum__r">S&amp;P 500</th>
                    <th class="sum__r">NASDAQ 100</th>
                    <th class="sum__r">Semis</th>
                    <th class="sum__r" title="Prediction-market contracts closed this month. Robinhood leaves these out of its stock and option P&L.">Prediction mkts</th>
                    <th class="sum__r" title="How much the paper gain or loss on positions you still hold moved this month. Selling a stock that was up on paper removes that gain from here.">Open positions</th>
                    <th class="sum__r" title="What is left of the account value change after stocks, options, prediction markets and open positions: dividends, interest, fees and anything not matched">Other</th>
                    <th class="sum__r" title="How much the account value changed during the month, after deposits and withdrawals">Account value</th>
                    <th class="sum__r" title="Money moved into the account from outside this month">Added</th>
                    <th class="sum__r" title="Money moved out of the account to outside this month">Removed</th>
                    <th class="sum__r" title="Added minus removed this month. Negative means transfers reduced the account.">Net transfers</th>
                    <th class="sum__r" title="Start value plus account value plus net transfers. This is the next month's start value.">End value</th>
                  </tr>
                </thead>
                <tbody>
                  @for (m of monthRows(); track m.start) {
                    <tr>
                      <td>
                        {{ m.start | date: 'MMM' }}
                        @if (m.partial) {
                          <span class="sum__live">so far</span>
                        }
                      </td>
                      <td class="sum__r" [class.sum__pos]="isGain(m.stocks)" [class.sum__neg]="isLoss(m.stocks)">{{ money(m.stocks) }}</td>
                      <td class="sum__r" [class.sum__pos]="isGain(m.options)" [class.sum__neg]="isLoss(m.options)">{{ money(m.options) }}</td>
                      <td class="sum__r" [class.sum__pos]="isGain(m.total)" [class.sum__neg]="isLoss(m.total)">
                        <strong>{{ money(m.total) }}</strong>
                      </td>
                      <td class="sum__r">{{ m.accountStart != null ? money(m.accountStart) : '—' }}</td>
                      <td class="sum__r" [class.sum__pos]="isGain(m.accountChangePct)" [class.sum__neg]="isLoss(m.accountChangePct)">
                        {{ pctText(m.accountChangePct) }}
                      </td>
                      <td class="sum__r" [class.sum__pos]="isGain(m.spx)" [class.sum__neg]="isLoss(m.spx)">{{ pctText(m.spx) }}</td>
                      <td class="sum__r" [class.sum__pos]="isGain(m.ndx)" [class.sum__neg]="isLoss(m.ndx)">{{ pctText(m.ndx) }}</td>
                      <td class="sum__r" [class.sum__pos]="isGain(m.smh)" [class.sum__neg]="isLoss(m.smh)">{{ pctText(m.smh) }}</td>
                      <td class="sum__r" [class.sum__pos]="isGain(m.predictions)" [class.sum__neg]="isLoss(m.predictions)">{{ m.predictions ? money(m.predictions) : '—' }}</td>
                      <td class="sum__r" [class.sum__pos]="isGain(m.openChange)" [class.sum__neg]="isLoss(m.openChange)">{{ m.openChange != null ? money(m.openChange) : '—' }}</td>
                      <td class="sum__r" [class.sum__pos]="isGain(otherChange(m))" [class.sum__neg]="isLoss(otherChange(m))">
                        {{ otherChange(m) != null ? money(otherChange(m)!) : '—' }}
                      </td>
                      <td class="sum__r" [class.sum__pos]="isGain(m.accountChange)" [class.sum__neg]="isLoss(m.accountChange)">
                        {{ m.accountChange != null ? money(m.accountChange) : '—' }}
                      </td>
                      <td class="sum__r" [class.sum__pos]="isGain(m.accountAdded)">
                        {{ m.accountAdded != null ? money(m.accountAdded) : '—' }}
                      </td>
                      <td class="sum__r" [class.sum__neg]="isGain(m.accountRemoved)">
                        {{ m.accountRemoved != null ? (isGain(m.accountRemoved) ? '-' : '') + money(m.accountRemoved) : '—' }}
                      </td>
                      <td class="sum__r" [class.sum__pos]="isGain(netTransfer(m))" [class.sum__neg]="isLoss(netTransfer(m))">
                        {{ netTransfer(m) != null ? money(netTransfer(m)!) : '—' }}
                      </td>
                      <td class="sum__r">{{ m.accountEnd != null ? money(m.accountEnd) : '—' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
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
    .sum__weeks {
      margin-top: 0.9rem;
      padding-top: 0.75rem;
      border-top: 1px solid var(--app-border, rgba(15, 23, 42, 0.1));
    }
    .sum__weeks-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
    }
    .sum__weeks-head h3 {
      margin: 0;
      font-size: 0.95rem;
      font-weight: 650;
    }
    .sum__weeks-scope {
      display: inline-flex;
      border: 1px solid var(--app-border, rgba(15, 23, 42, 0.15));
      border-radius: 999px;
      overflow: hidden;
    }
    .sum__weeks-scope button {
      padding: 0.2rem 0.7rem;
      border: 0;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 0.76rem;
      cursor: pointer;
    }
    .sum__weeks-scope .sum__scope--on {
      background: var(--mat-sys-primary, #1a5f4a);
      color: #fff;
    }
    .sum__weeks-note {
      margin: 0.3rem 0 0.5rem;
      font-size: 0.74rem;
    }
    .sum__weeks-wrap {
      overflow: auto;
    }
    .sum__weeks-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.84rem;
      font-variant-numeric: tabular-nums;
    }
    .sum__weeks-table th,
    .sum__weeks-table td {
      padding: 0.4rem 0.5rem;
      border-bottom: 1px solid var(--app-border, rgba(15, 23, 42, 0.08));
      text-align: left;
      white-space: nowrap;
    }
    .sum__weeks-table th {
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--app-text-muted, #64748b);
    }
    .sum__weeks-table .sum__r {
      text-align: right;
    }
    .sum__weeks-table em {
      margin-left: 0.3rem;
      font-style: normal;
      font-size: 0.74rem;
    }
    .sum__bar-col {
      width: 9rem;
      min-width: 7rem;
    }
    .sum__minibar {
      display: block;
      height: 0.55rem;
      border-radius: 999px;
      background: var(--app-border, rgba(15, 23, 42, 0.08));
      overflow: hidden;
    }
    .sum__minibar-fill {
      display: block;
      height: 100%;
      border-radius: 999px;
      background: #15803d;
    }
    .sum__minibar-fill--down {
      background: #b91c1c;
    }
    .sum__live {
      margin-left: 0.3rem;
      padding: 0 0.35rem;
      border-radius: 999px;
      background: color-mix(in srgb, var(--mat-sys-primary, #1a5f4a) 15%, transparent);
      font-size: 0.65rem;
      font-weight: 700;
      text-transform: uppercase;
    }
    .sum__row--win {
      background: rgba(21, 128, 61, 0.09);
    }
    .sum__row--loss {
      background: rgba(185, 28, 28, 0.08);
    }
    .sum__months-title {
      margin: 1rem 0 0.4rem;
      font-size: 0.95rem;
      font-weight: 650;
    }
    .sum__more {
      margin-top: 0.4rem;
      padding: 0;
      border: 0;
      background: none;
      color: var(--mat-sys-primary, #1a5f4a);
      font: inherit;
      font-size: 0.8rem;
      cursor: pointer;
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
  private readonly api = inject(FinanceApiService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  private static readonly AUTO_REFRESH_MS = 5 * 60_000;

  /** Suffix of the card whose details the page is showing. */
  @Input() selected: string | null = null;
  @Output() selectedChange = new EventEmitter<string>();

  readonly year = new Date().getFullYear();
  readonly recentWeeks = 8;
  /** Realized result of a week that makes its row green or red. */
  readonly bigWeek = 30_000;
  /** Follows the account card that is selected; "All accounts" is one tap away. */
  weeklyScope: 'all' | 'selected' = 'selected';
  showAllWeeks = false;
  loading = false;
  capturing = false;

  daily: RobinhoodRhDailyTrackerReportDto | null = null;
  balances: RobinhoodRhPeriodBalancesDto | null = null;
  weeklyProgress: RobinhoodWeeklyProgressDto | null = null;
  weeklyLoading = false;

  ngOnInit(): void {
    // Paint the last known numbers straight away, then refresh quietly behind them.
    this.daily = this.data.dailyCached(this.year);
    this.balances = this.data.balancesCached(this.year);
    this.load();
    this.loadWeekly(false);
    interval(AccountsSummaryHeaderComponent.AUTO_REFRESH_MS)
      .pipe(
        filter(() => !document.hidden && !this.loading),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.load());
    this.data.changed$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.load();
      this.loadWeekly(true);
    });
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

  /** Realized stocks and options by week and month; the server caches Robinhood's history for 15 minutes. */
  loadWeekly(refresh: boolean): void {
    this.weeklyLoading = true;
    this.api.robinhoodWeeklyProgress(this.year, refresh).subscribe({
      next: (progress) => {
        this.weeklyProgress = progress;
        this.weeklyLoading = false;
      },
      error: () => {
        this.weeklyLoading = false;
      },
    });
  }

  select(suffix: string): void {
    this.selected = suffix;
    this.weeklyScope = 'selected';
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

  /** Name of the selected account card, for the weekly progress scope switch. */
  selectedLabel(): string | null {
    const col = (this.daily?.accounts ?? []).find((a) => a.accountSuffix === this.selected);
    return col ? col.label : null;
  }

  private scopeSuffix(): string | null {
    return this.weeklyScope === 'selected' && this.selectedLabel() ? this.selected : null;
  }

  /** Account value change per week (after deposits and withdrawals), oldest first. */
  private accountWeeks(): AccountWeek[] {
    return this.accountPeriods('week');
  }

  private accountPeriods(period: 'week' | 'month'): AccountWeek[] {
    const suffix = this.scopeSuffix();
    const cache = this.periodsCache[period];
    if (cache && cache.daily === this.daily && cache.suffix === suffix) {
      return cache.weeks;
    }
    const weeks = buildAccountWeeks(this.daily, suffix, period);
    this.periodsCache[period] = { daily: this.daily, suffix, weeks };
    return weeks;
  }

  private periodsCache: Record<
    'week' | 'month',
    { daily: RobinhoodRhDailyTrackerReportDto | null; suffix: string | null; weeks: AccountWeek[] } | null
  > = { week: null, month: null };

  /** Every week with closed trades for the chosen scope, oldest first, with the account change beside it. */
  weekRows(): RealizedRow[] {
    const suffix = this.scopeSuffix();
    const key = this.weeklyProgress;
    const cache = this.rowsCache;
    if (cache && cache.progress === key && cache.daily === this.daily && cache.suffix === suffix) {
      return cache.rows;
    }
    const changes = new Map(this.accountWeeks().map((w) => [w.weekOf, w]));
    const rows = realizedRows(key?.weeks, suffix).map((r) => ({
      ...r,
      accountChange: changes.get(r.start)?.change ?? null,
      accountChangePct: changes.get(r.start)?.changePct ?? null,
      accountStart: changes.get(r.start)?.start ?? null,
      accountEnd: changes.get(r.start)?.end ?? null,
      accountAdded: changes.get(r.start)?.added ?? null,
      accountRemoved: changes.get(r.start)?.removed ?? null,
    }));
    // The week in progress is always listed, even before its first closed trade.
    const latest = this.accountWeeks().at(-1);
    if (latest && !rows.some((r) => r.start === latest.weekOf)) {
      rows.push({
        start: latest.weekOf,
        stocks: 0,
        options: 0,
        total: 0,
        spx: null,
        ndx: null,
        smh: null,
        partial: true,
        predictions: 0,
        openChange: null,
        accountChange: latest.change,
        accountChangePct: latest.changePct,
        accountStart: latest.start,
        accountEnd: latest.end,
        accountAdded: latest.added,
        accountRemoved: latest.removed,
      });
    }
    this.rowsCache = { progress: key, daily: this.daily, suffix, rows };
    return rows;
  }

  private rowsCache: {
    progress: RobinhoodWeeklyProgressDto | null;
    daily: RobinhoodRhDailyTrackerReportDto | null;
    suffix: string | null;
    rows: RealizedRow[];
  } | null = null;

  monthRows(): RealizedRow[] {
    const changes = new Map(this.accountPeriods('month').map((m) => [m.weekOf, m]));
    return realizedRows(this.weeklyProgress?.months, this.scopeSuffix()).map((r) => ({
      ...r,
      accountChange: changes.get(r.start)?.change ?? null,
      accountChangePct: changes.get(r.start)?.changePct ?? null,
      accountStart: changes.get(r.start)?.start ?? null,
      accountEnd: changes.get(r.start)?.end ?? null,
      accountAdded: changes.get(r.start)?.added ?? null,
      accountRemoved: changes.get(r.start)?.removed ?? null,
    }));
  }

  /** Weeks shown in the table, newest first. */
  visibleWeekRows(): RealizedRow[] {
    const newestFirst = [...this.weekRows()].reverse();
    return this.showAllWeeks ? newestFirst : newestFirst.slice(0, this.recentWeeks);
  }

  hiddenWeeks(): number {
    return Math.max(0, this.weekRows().length - this.visibleWeekRows().length);
  }

  /** Width (percent) of a week's bar against the biggest week listed. */
  barWidth(total: number): number {
    const max = Math.max(0, ...this.weekRows().map((w) => Math.abs(w.total)));
    return !max || !total ? 0 : Math.max(2, Math.min(100, (Math.abs(total) / max) * 100));
  }

  money(value: number): string {
    const rounded = Math.round(value);
    if (rounded === 0) {
      return '—';
    }
    return `${rounded < 0 ? '-' : ''}$${Math.abs(rounded).toLocaleString('en-US')}`;
  }

  pctText(value: number | null | undefined): string {
    return value == null ? '—' : `${value.toFixed(1)}%`;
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

  /** What is left of the account value change after closed stocks and options, prediction markets and open positions; null when unknown. */
  otherChange(row: RealizedRow): number | null {
    return row.accountChange != null
      ? row.accountChange - row.total - (row.predictions ?? 0) - (row.openChange ?? 0)
      : null;
  }

  /** Money added minus money removed for a period; null when unknown. */
  netTransfer(row: RealizedRow): number | null {
    return row.accountAdded != null && row.accountRemoved != null ? row.accountAdded - row.accountRemoved : null;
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
