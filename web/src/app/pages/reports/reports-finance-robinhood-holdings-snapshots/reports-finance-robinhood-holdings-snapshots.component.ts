import { CommonModule, CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import {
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
export class ReportsFinanceRobinhoodHoldingsSnapshotsComponent implements OnInit {
  private readonly financeApi = inject(FinanceApiService);
  private readonly snackBar = inject(MatSnackBar);
  readonly journalNav = inject(TradingJournalNavService);

  reportYear = new Date().getFullYear();
  loading = false;
  data: RobinhoodRhPeriodHoldingsReportDto | null = null;
  selectedKey = '';
  readonly yearChoices = [this.reportYear, this.reportYear - 1, this.reportYear - 2];

  ngOnInit(): void {
    this.reportYear = this.journalNav.insightsYear() || this.reportYear;
    this.load();
  }

  load(): void {
    this.loading = true;
    this.journalNav.insightsYear.set(this.reportYear);
    this.financeApi.robinhoodHoldingsSnapshots(this.reportYear).subscribe({
      next: (data) => {
        this.data = data;
        this.loading = false;
        const periods = this.periods(data);
        if (!periods.some((p) => this.key(p) === this.selectedKey)) {
          this.selectedKey = periods.length ? this.key(periods[periods.length - 1]) : '';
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
  }

  key(period: RobinhoodRhPeriodHoldingPeriodDto): string {
    return `${period.periodKind}:${period.periodStart}`;
  }

  isGain(value: number | null | undefined): boolean {
    return value != null && value > 0;
  }

  isLoss(value: number | null | undefined): boolean {
    return value != null && value < 0;
  }
}
