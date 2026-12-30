import { CommonModule, CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { RobinhoodYtdCheckDto } from '../../../models/finance.models';
import { FinanceApiService } from '../../../services/finance-api.service';
import { TradingJournalNavService } from '../../../services/trading-journal-nav.service';
import { formatHttpErrorMessage } from '../../../util/http-error';

@Component({
  selector: 'app-reports-finance-robinhood-ytd-check',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSnackBarModule,
    CurrencyPipe,
    DatePipe,
    DecimalPipe,
  ],
  templateUrl: './reports-finance-robinhood-ytd-check.component.html',
  styleUrl: './reports-finance-robinhood-ytd-check.component.scss',
})
export class ReportsFinanceRobinhoodYtdCheckComponent implements OnInit {
  private readonly financeApi = inject(FinanceApiService);
  private readonly snackBar = inject(MatSnackBar);
  readonly journalNav = inject(TradingJournalNavService);

  reportYear = new Date().getFullYear();
  loading = false;
  data: RobinhoodYtdCheckDto | null = null;
  readonly yearChoices = [this.reportYear, this.reportYear - 1, this.reportYear - 2];

  ngOnInit(): void {
    this.reportYear = this.journalNav.insightsYear() || this.reportYear;
    this.load();
  }

  load(): void {
    this.loading = true;
    this.journalNav.insightsYear.set(this.reportYear);
    this.financeApi.robinhoodYtdCheck(this.reportYear).subscribe({
      next: (data) => {
        this.data = data;
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.snackBar.open(formatHttpErrorMessage(err) || 'Could not load YTD check', 'Dismiss', {
          duration: 7000,
        });
      },
    });
  }

  isGain(value: number | null | undefined): boolean {
    return value != null && value > 0;
  }

  isLoss(value: number | null | undefined): boolean {
    return value != null && value < 0;
  }

  /** Options are whatever account value is left after stocks and cash. */
  optionsValue(d: RobinhoodYtdCheckDto): number | null {
    if (d.accountValue == null || d.equityValue == null || d.cash == null) {
      return null;
    }
    return Math.round((d.accountValue - d.equityValue - d.cash) * 100) / 100;
  }

  /** Width of a signed realized bar, scaled to the largest source. */
  barPct(part: number | null, d: RobinhoodYtdCheckDto): number {
    const max = Math.max(
      Math.abs(d.realizedEquity ?? 0),
      Math.abs(d.realizedOption ?? 0),
      Math.abs(d.realizedCrypto ?? 0),
    );
    return max && part != null ? (Math.abs(part) / max) * 100 : 0;
  }

  /** Share of account value, for the holdings bar. */
  bookPct(part: number | null, d: RobinhoodYtdCheckDto): number {
    const total = Math.abs(d.accountValue ?? 0);
    return total && part != null && part > 0 ? (part / total) * 100 : 0;
  }

  positionTitle(symbol: string | null | undefined): string {
    return splitPosition(symbol).title;
  }

  positionDetail(symbol: string | null | undefined): string | null {
    return splitPosition(symbol).detail;
  }

  formatWhen(iso: string | null | undefined): string {
    if (!iso) {
      return '—';
    }
    return new Date(iso).toLocaleString('en-US', {
      timeZone: 'America/New_York',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }
}

const OPTION_NAME =
  /^([A-Z][A-Z0-9.]*)\s+\$?([\d.]+)\s+(call|put|c|p)\s+(\d{4}-\d{2}-\d{2})$/i;
const OPTION_FALLBACK = /^([A-Z][A-Z0-9.]*)\s+option(?:\s+(\d{4}-\d{2}-\d{2}))?$/i;

function splitPosition(symbol: string | null | undefined): { title: string; detail: string | null } {
  const raw = (symbol ?? '').trim();
  if (!raw) {
    return { title: '—', detail: null };
  }
  const named = OPTION_NAME.exec(raw);
  if (named) {
    const kind = named[3].toLowerCase().startsWith('p') ? 'put' : 'call';
    return {
      title: `${named[1].toUpperCase()} $${trimStrike(named[2])} ${kind}`,
      detail: formatExpiry(named[4]),
    };
  }
  const fallback = OPTION_FALLBACK.exec(raw);
  if (fallback) {
    return {
      title: `${fallback[1].toUpperCase()} option`,
      detail: fallback[2] ? formatExpiry(fallback[2]) : null,
    };
  }
  return { title: raw.toUpperCase(), detail: null };
}

function trimStrike(value: string): string {
  return value.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
}

function formatExpiry(iso: string): string {
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
