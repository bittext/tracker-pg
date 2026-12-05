import { CommonModule, CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogConfig, MatDialogModule } from '@angular/material/dialog';
import { RhPredictCloseDto } from '../../../models/rh-predict.models';

/** One day of Predict (event contract) closes, summarized for the ledger row and the pop-up. */
export interface PredictDaySummary {
  /** Every close that day, first to last. */
  closes: RhPredictCloseDto[];
  count: number;
  wins: number;
  losses: number;
  flat: number;
  /** Sum of the winning closes. */
  gains: number;
  /** Sum of the losing closes, as a positive number. */
  lossAmount: number;
  net: number;
  /** Contracts closed. */
  contracts: number;
  /** Wins as a share of closes, 0 to 100. */
  winRate: number;
}

export interface PredictDayDialogData {
  dayLabel: string;
  summary: PredictDaySummary;
}

export const PREDICT_DAY_DIALOG_CONFIG: Pick<MatDialogConfig, 'width' | 'maxWidth' | 'maxHeight'> = {
  width: 'min(860px, 96vw)',
  maxWidth: '96vw',
  maxHeight: '90vh',
};

/** Builds the day summary from a list of closes (any order). */
export function summarizePredictCloses(closes: RhPredictCloseDto[]): PredictDaySummary {
  const ordered = [...closes].sort((a, b) => Date.parse(a.closedAt) - Date.parse(b.closedAt));
  let wins = 0;
  let losses = 0;
  let flat = 0;
  let gains = 0;
  let lossAmount = 0;
  let contracts = 0;
  for (const c of ordered) {
    contracts += c.quantity ?? 0;
    if (c.realized > 0.004) {
      wins += 1;
      gains += c.realized;
    } else if (c.realized < -0.004) {
      losses += 1;
      lossAmount += Math.abs(c.realized);
    } else {
      flat += 1;
    }
  }
  const count = ordered.length;
  return {
    closes: ordered,
    count,
    wins,
    losses,
    flat,
    gains,
    lossAmount,
    net: gains - lossAmount,
    contracts,
    winRate: count ? (wins / count) * 100 : 0,
  };
}

/** Pop-up with every Predict close of one day. */
@Component({
  selector: 'app-predict-day-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, CurrencyPipe, DatePipe, DecimalPipe],
  template: `
    <h2 mat-dialog-title class="pd__title">
      <span class="pd__badge">Predict</span>
      {{ data.dayLabel }}
    </h2>
    <mat-dialog-content class="pd">
      <ul class="pd__stats" aria-label="Day summary">
        <li>
          <span>Closes</span>
          <strong>{{ s.count }}</strong>
        </li>
        <li>
          <span>Wins / losses</span>
          <strong>
            <em class="pd__pos">{{ s.wins }}</em> / <em class="pd__neg">{{ s.losses }}</em>
            @if (s.flat) {
              <em class="muted"> · {{ s.flat }} flat</em>
            }
          </strong>
        </li>
        <li>
          <span>Win rate</span>
          <strong>{{ s.winRate | number: '1.0-0' }}%</strong>
        </li>
        <li>
          <span>Gains</span>
          <strong class="pd__pos">{{ s.gains | currency }}</strong>
        </li>
        <li>
          <span>Losses</span>
          <strong class="pd__neg">{{ s.lossAmount | currency }}</strong>
        </li>
        <li>
          <span>Net</span>
          <strong [class.pd__pos]="s.net > 0" [class.pd__neg]="s.net < 0">{{ s.net | currency }}</strong>
        </li>
      </ul>

      <table class="pd__table">
        <thead>
          <tr>
            <th>Time</th>
            <th>Market</th>
            <th class="pd__num">Contracts</th>
            <th class="pd__num">Price</th>
            <th class="pd__num">Realized</th>
          </tr>
        </thead>
        <tbody>
          @for (c of s.closes; track c.id) {
            <tr [class.pd__row--win]="c.realized > 0.004" [class.pd__row--loss]="c.realized < -0.004">
              <td>{{ c.closedAt | date: 'h:mm:ss a' }}</td>
              <td>
                {{ c.label || 'Prediction market' }}
                @if (c.accountLabel) {
                  <span class="muted pd__acct"> · {{ c.accountLabel }}</span>
                }
              </td>
              <td class="pd__num">{{ c.quantity | number: '1.0-6' }}</td>
              <td class="pd__num">{{ c.price | currency }}</td>
              <td class="pd__num" [class.pd__pos]="c.realized > 0.004" [class.pd__neg]="c.realized < -0.004">
                {{ c.realized > 0 ? '+' : c.realized < 0 ? '−' : '' }}{{ (c.realized < 0 ? -c.realized : c.realized) | currency }}
              </td>
            </tr>
          }
        </tbody>
        <tfoot>
          <tr>
            <th colspan="2" scope="row">Total</th>
            <td class="pd__num">{{ s.contracts | number: '1.0-6' }}</td>
            <td></td>
            <td class="pd__num" [class.pd__pos]="s.net > 0" [class.pd__neg]="s.net < 0">
              {{ s.net > 0 ? '+' : s.net < 0 ? '−' : '' }}{{ (s.net < 0 ? -s.net : s.net) | currency }}
            </td>
          </tr>
        </tfoot>
      </table>
      <p class="muted pd__note">
        Realized profit or loss for each closed Predict position, as reported by Robinhood. Market names appear when Robinhood
        names them; rename a close on the Predict page.
      </p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Close</button>
    </mat-dialog-actions>
  `,
  styles: `
    .pd__title {
      display: flex;
      align-items: center;
      gap: 0.6rem;
    }

    .pd__badge {
      padding: 0.1rem 0.55rem;
      border-radius: 999px;
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: #b45309;
      background: rgba(245, 158, 11, 0.18);
    }

    .pd__stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(7.5rem, 1fr));
      gap: 0.5rem;
      margin: 0 0 1rem;
      padding: 0;
      list-style: none;
    }

    .pd__stats li {
      padding: 0.5rem 0.65rem;
      border-radius: 10px;
      border: 1px solid rgba(245, 158, 11, 0.28);
      background: rgba(245, 158, 11, 0.07);
    }

    .pd__stats span {
      display: block;
      font-size: 0.66rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--app-text-muted, #64748b);
    }

    .pd__stats strong {
      font-size: 1.02rem;
      font-variant-numeric: tabular-nums;
    }

    .pd__stats em {
      font-style: normal;
    }

    .pd__table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.85rem;
    }

    .pd__table th,
    .pd__table td {
      padding: 0.45rem 0.4rem;
      border-bottom: 1px solid var(--app-border, rgba(15, 23, 42, 0.1));
      text-align: left;
      vertical-align: middle;
    }

    .pd__table thead th {
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--app-text-muted, #64748b);
    }

    .pd__table tfoot th,
    .pd__table tfoot td {
      border-bottom: 0;
      border-top: 2px solid var(--app-border, rgba(15, 23, 42, 0.18));
      font-weight: 700;
    }

    .pd__num {
      text-align: right !important;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .pd__row--win {
      background: rgba(21, 128, 61, 0.05);
    }

    .pd__row--loss {
      background: rgba(185, 28, 28, 0.05);
    }

    .pd__pos {
      color: #15803d;
    }

    .pd__neg {
      color: #b91c1c;
    }

    .pd__acct {
      font-size: 0.78rem;
    }

    .pd__note {
      margin: 0.8rem 0 0;
      font-size: 0.74rem;
    }
  `,
})
export class PredictDayDialogComponent {
  readonly data = inject<PredictDayDialogData>(MAT_DIALOG_DATA);

  get s(): PredictDaySummary {
    return this.data.summary;
  }
}
