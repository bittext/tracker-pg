import { CommonModule, CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, Input, OnChanges, OnInit, SimpleChanges, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import {
  RobinhoodRhPeriodHoldingAccountDto,
  RobinhoodRhPeriodHoldingDto,
  RobinhoodRhPeriodHoldingPeriodDto,
  RobinhoodRhPeriodHoldingsReportDto,
} from '../../../models/finance.models';
import { FinanceApiService } from '../../../services/finance-api.service';
import { TradingJournalNavService } from '../../../services/trading-journal-nav.service';
import { formatHttpErrorMessage } from '../../../util/http-error';

@Component({
  selector: 'app-reports-finance-robinhood-holdings-snapshots',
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
    DecimalPipe,
  ],
  templateUrl: './reports-finance-robinhood-holdings-snapshots.component.html',
  styleUrl: './reports-finance-robinhood-holdings-snapshots.component.scss',
})
export class ReportsFinanceRobinhoodHoldingsSnapshotsComponent implements OnInit, OnChanges {
  private readonly financeApi = inject(FinanceApiService);
  private readonly snackBar = inject(MatSnackBar);
  readonly journalNav = inject(TradingJournalNavService);

  @Input() year: number | null = null;
  @Input() embedded = false;

  reportYear = new Date().getFullYear();
  loading = false;
  data: RobinhoodRhPeriodHoldingsReportDto | null = null;
  selectedKey = '';
  expanded = new Set<string>();
  readonly yearChoices = [this.reportYear, this.reportYear - 1, this.reportYear - 2];

  ngOnInit(): void {
    this.reportYear = this.year ?? this.journalNav.insightsYear() ?? this.reportYear;
    this.load();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['year'] || changes['year'].firstChange || this.year == null) {
      return;
    }
    this.reportYear = this.year;
    this.load();
  }

  load(): void {
    this.loading = true;
    this.journalNav.insightsYear.set(this.reportYear);
    this.financeApi.robinhoodHoldingsSnapshots(this.reportYear).subscribe({
      next: (data) => {
        this.data = data;
        this.loading = false;
        this.expanded.clear();
        const periods = this.periods(data);
        const current = periods.find((p) => this.key(p) === this.selectedKey);
        if (!current) {
          const latest = [...periods].reverse().find((p) => p.available) ?? periods[periods.length - 1];
          this.selectedKey = latest ? this.key(latest) : '';
        }
      },
      error: (err) => {
        this.loading = false;
        this.snackBar.open(formatHttpErrorMessage(err) || 'Could not load holdings snapshots', 'Dismiss', {
          duration: 7000,
        });
      },
    });
  }

  periods(data: RobinhoodRhPeriodHoldingsReportDto | null = this.data): RobinhoodRhPeriodHoldingPeriodDto[] {
    if (!data) {
      return [];
    }
    return [...(data.yearStart ? [data.yearStart] : []), ...data.months];
  }

  selected(): RobinhoodRhPeriodHoldingPeriodDto | null {
    return this.periods().find((p) => this.key(p) === this.selectedKey) ?? null;
  }

  select(period: RobinhoodRhPeriodHoldingPeriodDto): void {
    this.selectedKey = this.key(period);
    this.expanded.clear();
  }

  key(period: RobinhoodRhPeriodHoldingPeriodDto): string {
    return `${period.periodKind}:${period.periodStart}`;
  }

  previousAvailable(period: RobinhoodRhPeriodHoldingPeriodDto): RobinhoodRhPeriodHoldingPeriodDto | null {
    const periods = this.periods();
    const index = periods.findIndex((p) => this.key(p) === this.key(period));
    for (let i = index - 1; i >= 0; i--) {
      if (periods[i].available) {
        return periods[i];
      }
    }
    return null;
  }

  periodChange(period: RobinhoodRhPeriodHoldingPeriodDto): number | null {
    if (!period.available) {
      return null;
    }
    const previous = this.previousAvailable(period);
    return previous ? period.combinedValue - previous.combinedValue : null;
  }

  accountChange(period: RobinhoodRhPeriodHoldingPeriodDto, account: RobinhoodRhPeriodHoldingAccountDto): number | null {
    const previous = this.previousAvailable(period);
    const prior = previous?.accounts.find((a) => a.accountSuffix === account.accountSuffix);
    return prior ? account.totalAccountValue - prior.totalAccountValue : null;
  }

  holdingChange(
    period: RobinhoodRhPeriodHoldingPeriodDto,
    account: RobinhoodRhPeriodHoldingAccountDto,
    holding: RobinhoodRhPeriodHoldingDto,
  ): number | null {
    const previous = this.previousAvailable(period);
    const priorAccount = previous?.accounts.find((a) => a.accountSuffix === account.accountSuffix);
    if (!priorAccount) {
      return null;
    }
    const prior = priorAccount.holdings.find((h) => this.holdingKey(h) === this.holdingKey(holding));
    return (holding.marketValue ?? 0) - (prior?.marketValue ?? 0);
  }

  holdingKey(holding: RobinhoodRhPeriodHoldingDto): string {
    return `${holding.symbol}|${holding.detail ?? ''}|${holding.name}`;
  }

  toggle(suffix: string): void {
    if (this.expanded.has(suffix)) {
      this.expanded.delete(suffix);
    } else {
      this.expanded.add(suffix);
    }
  }

  isExpanded(suffix: string): boolean {
    return this.expanded.has(suffix);
  }

  expandAll(period: RobinhoodRhPeriodHoldingPeriodDto): void {
    this.expanded = new Set(period.accounts.map((a) => a.accountSuffix));
  }

  collapseAll(): void {
    this.expanded.clear();
  }

  signed(value: number | null): string {
    if (value == null) {
      return '';
    }
    const formatted = Math.abs(value).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
    if (value > 0) {
      return `+${formatted}`;
    }
    if (value < 0) {
      return `-${formatted}`;
    }
    return formatted;
  }

  isGain(value: number | null | undefined): boolean {
    return value != null && value > 0;
  }

  isLoss(value: number | null | undefined): boolean {
    return value != null && value < 0;
  }
}
