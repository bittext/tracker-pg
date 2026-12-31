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
  RobinhoodRhPeriodAccountFigureDto,
  RobinhoodRhPeriodBalanceRowDto,
  RobinhoodRhPeriodBalancesDto,
} from '../../../models/finance.models';
import { FinanceApiService } from '../../../services/finance-api.service';
import { formatHttpErrorDetail } from '../../../util/http-error';
import { ReportsFinanceRobinhoodHoldingsSnapshotsComponent } from '../reports-finance-robinhood-holdings-snapshots/reports-finance-robinhood-holdings-snapshots.component';

@Component({
  selector: 'app-reports-finance-robinhood-period-balances',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    CurrencyPipe,
    DecimalPipe,
    ReportsFinanceRobinhoodHoldingsSnapshotsComponent,
  ],
  templateUrl: './reports-finance-robinhood-period-balances.component.html',
  styleUrl: './reports-finance-robinhood-period-balances.component.scss',
})
export class ReportsFinanceRobinhoodPeriodBalancesComponent implements OnInit {
  private readonly financeApi = inject(FinanceApiService);
  private readonly snackBar = inject(MatSnackBar);

  reportYear = new Date().getFullYear();
  loading = false;
  data: RobinhoodRhPeriodBalancesDto | null = null;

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

  load(): void {
    this.loading = true;
    this.financeApi.robinhoodDailyTrackerPeriodBalances(this.reportYear).subscribe({
      next: (res) => {
        this.data = res;
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.snackBar.open(formatHttpErrorDetail(err) || 'Could not load period balances', 'Dismiss', {
          duration: 7000,
        });
      },
    });
  }

  liveWindows(): RobinhoodRhPeriodBalanceRowDto[] {
    return (this.data?.windows ?? []).filter((row) => !this.isYearWindow(row));
  }

  isYearWindow(row: RobinhoodRhPeriodBalanceRowDto): boolean {
    return row.key === `${this.data?.year ?? ''}`;
  }

  hasCash(row: RobinhoodRhPeriodBalanceRowDto | null | undefined): boolean {
    if (!row) {
      return false;
    }
    return (row.combinedAdded ?? 0) !== 0 || (row.combinedRemoved ?? 0) !== 0;
  }

  visibleMonths(): RobinhoodRhPeriodBalanceRowDto[] {
    const hideCurrentMonth = (this.data?.windows ?? []).some((row) => row.key === 'month');
    return (this.data?.months ?? []).filter(
      (row) => this.rowHasFigures(row) && !(hideCurrentMonth && row.currentPeriod),
    );
  }

  windowRange(row: RobinhoodRhPeriodBalanceRowDto): string {
    if (!row.periodStart || !row.periodEnd) {
      return '';
    }
    if (row.periodStart === row.periodEnd) {
      return this.formatIsoDate(row.periodStart);
    }
    return this.formatIsoDate(row.periodStart) + ' – ' + this.formatIsoDate(row.periodEnd);
  }

  private rowHasFigures(row: RobinhoodRhPeriodBalanceRowDto): boolean {
    if (row.combinedStart != null || row.combinedEnd != null) {
      return true;
    }
    return row.accounts.some((a) => a.start != null || a.end != null);
  }

  figureFor(
    row: RobinhoodRhPeriodBalanceRowDto,
    suffix: string,
  ): RobinhoodRhPeriodAccountFigureDto | undefined {
    return row.accounts.find((a) => a.accountSuffix === suffix);
  }

  isAltGroup(accountIndex: number): boolean {
    return accountIndex % 2 === 1;
  }

  /** Shown under Year start when opening is the first tracked close, not a prior-year midnight. */
  yearStartCaption(row: RobinhoodRhPeriodBalanceRowDto): string | null {
    const dates = row.accounts.map((a) => a.startDate).filter((d): d is string => !!d);
    if (!dates.length || !row.periodStart) {
      return null;
    }
    const earliest = [...dates].sort()[0];
    if (earliest <= row.periodStart) {
      return null;
    }
    return this.formatIsoDate(earliest);
  }

  private formatIsoDate(iso: string): string {
    const [year, month, day] = iso.split('-').map((p) => Number(p));
    if (!year || !month || !day) {
      return iso;
    }
    return new Date(year, month - 1, day).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  isGain(value: number | null | undefined): boolean {
    return value != null && value > 0;
  }

  isLoss(value: number | null | undefined): boolean {
    return value != null && value < 0;
  }

  changePercent(start: number | null | undefined, change: number | null | undefined): number | null {
    if (start == null || change == null || !Number.isFinite(start) || start === 0) {
      return null;
    }
    return (change / start) * 100;
  }
}
