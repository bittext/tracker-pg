import { DatePipe, DecimalPipe, NgClass } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  SecFilingDto,
  SecFilingImpactReviewDto,
  SecFilingWatchSymbolDto,
  SecFilingsRecentDto,
} from '../../../models/finance.models';
import { FinanceApiService } from '../../../services/finance-api.service';
import { formatHttpErrorDetail } from '../../../util/http-error';

const TICKER = /^[A-Za-z][A-Za-z.\-]{0,6}$/;

/**
 * Research → SEC filings. Lists recent 10-K / 10-Q / 8-K for Watch symbols and reviews how the stock
 * tended to move after the same form type in the past.
 */
@Component({
  selector: 'app-sec-filings-panel',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    NgClass,
    FormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatTooltipModule,
  ],
  templateUrl: './sec-filings-panel.component.html',
  styleUrl: './sec-filings-panel.component.scss',
})
export class SecFilingsPanelComponent implements OnInit {
  private readonly api = inject(FinanceApiService);
  private readonly snackBar = inject(MatSnackBar);

  loading = false;
  impactLoading = false;
  query = '';
  formFilter: 'ALL' | '10-K' | '10-Q' | '8-K' = 'ALL';
  recent: SecFilingsRecentDto | null = null;
  filings: SecFilingDto[] = [];
  watched: SecFilingWatchSymbolDto[] = [];
  selected: SecFilingDto | null = null;
  impact: SecFilingImpactReviewDto | null = null;
  symbolMode = false;
  activeSymbol = '';

  ngOnInit(): void {
    this.loadRecent();
  }

  loadRecent(): void {
    this.loading = true;
    this.symbolMode = false;
    this.activeSymbol = '';
    this.api.secFilingsRecent(this.formsParam(), 6).subscribe({
      next: (r) => {
        this.loading = false;
        this.recent = r;
        this.watched = r.watched;
        this.filings = r.filings;
        if (this.filings.length) {
          this.select(this.filings[0]);
        } else {
          this.selected = null;
          this.impact = null;
        }
        if (r.warnings?.length) {
          this.snackBar.open(r.warnings[0], 'Dismiss', { duration: 6000 });
        }
      },
      error: (err) => {
        this.loading = false;
        this.snackBar.open(formatHttpErrorDetail(err) || 'Could not load filings', 'Dismiss', { duration: 7000 });
      },
    });
  }

  search(): void {
    const raw = this.query.trim().toUpperCase();
    if (!raw || !TICKER.test(raw)) {
      this.snackBar.open('Enter a ticker such as AAPL or MRVL', 'Dismiss', { duration: 4000 });
      return;
    }
    this.loading = true;
    this.symbolMode = true;
    this.activeSymbol = raw;
    this.api.secFilingsForSymbol(raw, this.formsParam()).subscribe({
      next: (r) => {
        this.loading = false;
        this.filings = r.filings;
        if (this.filings.length) {
          this.select(this.filings[0]);
        } else {
          this.selected = null;
          this.impact = null;
          this.snackBar.open(`No ${this.formFilter === 'ALL' ? 'SEC' : this.formFilter} filings for ${raw}`, 'Dismiss', {
            duration: 5000,
          });
        }
      },
      error: (err) => {
        this.loading = false;
        this.snackBar.open(formatHttpErrorDetail(err) || 'Could not load filings', 'Dismiss', { duration: 7000 });
      },
    });
  }

  pickWatch(symbol: string): void {
    this.query = symbol;
    this.search();
  }

  setFormFilter(filter: 'ALL' | '10-K' | '10-Q' | '8-K'): void {
    this.formFilter = filter;
    if (this.symbolMode && this.activeSymbol) {
      this.search();
    } else {
      this.loadRecent();
    }
  }

  select(filing: SecFilingDto): void {
    this.selected = filing;
    this.loadImpact(filing.symbol, filing.formType);
  }

  private loadImpact(symbol: string, formType: string): void {
    this.impactLoading = true;
    this.impact = null;
    this.api.secFilingsImpact(symbol, formType, 12).subscribe({
      next: (r) => {
        this.impactLoading = false;
        this.impact = r;
      },
      error: (err) => {
        this.impactLoading = false;
        this.snackBar.open(formatHttpErrorDetail(err) || 'Could not load past outcomes', 'Dismiss', { duration: 7000 });
      },
    });
  }

  formLabel(form: string): string {
    switch (form) {
      case '10-K':
        return 'Annual report';
      case '10-Q':
        return 'Quarterly report';
      case '8-K':
        return 'Material event';
      default:
        return form;
    }
  }

  formHint(form: string): string {
    switch (form) {
      case '10-K':
        return 'Full-year results, risks and business overview';
      case '10-Q':
        return 'Quarterly financials and updates';
      case '8-K':
        return 'Something material just happened (earnings, deal, leadership…)';
      default:
        return 'SEC filing';
    }
  }

  pctClass(value: number | null | undefined): string {
    if (value == null || value === 0) {
      return '';
    }
    return value > 0 ? 'sf__pos' : 'sf__neg';
  }

  pct(value: number | null | undefined): string {
    if (value == null) {
      return '—';
    }
    const sign = value > 0 ? '+' : '';
    return `${sign}${value.toFixed(1)}%`;
  }

  toneClass(impact: SecFilingImpactReviewDto | null): string {
    if (!impact?.avg5d && !impact?.avg1d) {
      return 'sf__tone--flat';
    }
    const focus = impact.avg5d ?? impact.avg1d ?? 0;
    if (focus > 0.5) {
      return 'sf__tone--up';
    }
    if (focus < -0.5) {
      return 'sf__tone--down';
    }
    return 'sf__tone--flat';
  }

  private formsParam(): string {
    return this.formFilter === 'ALL' ? '10-K,10-Q,8-K' : this.formFilter;
  }
}
