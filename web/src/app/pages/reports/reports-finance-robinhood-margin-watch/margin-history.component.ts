import { CommonModule, CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, Input, OnChanges, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import {
  RobinhoodMarginHistoryDto,
  RobinhoodMarginHistoryPointDto,
  RobinhoodMarginPositionLineDto,
  RobinhoodMarginReadingDto,
} from '../../../models/finance.models';
import { FinanceApiService } from '../../../services/finance-api.service';
import { formatHttpErrorMessage } from '../../../util/http-error';
import { MarginStep, marginSteps } from '../../../util/margin-changes';
import { MarginRobinhoodViewComponent } from './margin-robinhood-view.component';
import { MarginUtilizationComponent } from './margin-utilization.component';

/** One row comparing a Robinhood reading with the app's own figure at the closest capture. */
export interface ReadingCompare {
  reading: RobinhoodMarginReadingDto;
  point: RobinhoodMarginHistoryPointDto | null;
  /** Hours between the reading and that capture. */
  hoursApart: number | null;
  /** Robinhood's buffer minus (portfolio value − requirement); shows how its buffer differs from the plain subtraction. */
  bufferVsSubtraction: number | null;
  maintenanceGap: number | null;
  bufferGap: number | null;
}

const SHOWN_STEPS = 20;

/**
 * Margin history for the Individual account: what the maintenance requirement is made of, how it moved day to
 * day (trades, price moves, ratio changes) and how the app's figures compare with Robinhood's own page.
 */
@Component({
  selector: 'app-margin-history',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatSnackBarModule,
    MarginRobinhoodViewComponent,
    MarginUtilizationComponent,
    CurrencyPipe,
    DatePipe,
    DecimalPipe,
  ],
  templateUrl: './margin-history.component.html',
  styleUrl: './margin-history.component.scss',
})
export class MarginHistoryComponent implements OnChanges {
  private readonly api = inject(FinanceApiService);
  private readonly snack = inject(MatSnackBar);

  @Input() year = new Date().getFullYear();

  history: RobinhoodMarginHistoryDto | null = null;
  loading = false;
  showAll = false;
  /** Ratio being typed per symbol before it is saved. */
  ratioDraft: Record<string, string> = {};
  saving = false;

  form = this.blankForm();

  ngOnChanges(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.api.robinhoodMarginHistory(this.year).subscribe({
      next: (h) => {
        this.history = h;
        this.ratioDraft = {};
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.snack.open(formatHttpErrorMessage(err) || 'Could not load margin history', 'Dismiss', { duration: 6000 });
      },
    });
  }

  latestPoint(): RobinhoodMarginHistoryPointDto | null {
    const pts = this.history?.points ?? [];
    return pts.length ? pts[pts.length - 1] : null;
  }

  steps(): MarginStep[] {
    const all = marginSteps(this.history?.points ?? []).filter(
      (s) => s.requirementChange !== 0 || s.marginUsedChange !== 0 || s.portfolioChange !== 0,
    );
    return this.showAll ? all : all.slice(0, SHOWN_STEPS);
  }

  hiddenSteps(): number {
    const all = marginSteps(this.history?.points ?? []).filter(
      (s) => s.requirementChange !== 0 || s.marginUsedChange !== 0 || s.portfolioChange !== 0,
    );
    return Math.max(0, all.length - SHOWN_STEPS);
  }

  share(line: RobinhoodMarginPositionLineDto): number {
    const total = this.latestPoint()?.maintenanceRequirement ?? 0;
    return total > 0 ? (line.requirement / total) * 100 : 0;
  }

  compares(): ReadingCompare[] {
    const points = this.history?.points ?? [];
    return (this.history?.readings ?? []).map((reading) => {
      const at = Date.parse(reading.readAt);
      let best: RobinhoodMarginHistoryPointDto | null = null;
      for (const p of points) {
        if (!best || Math.abs(Date.parse(p.capturedAt) - at) < Math.abs(Date.parse(best.capturedAt) - at)) {
          best = p;
        }
      }
      const hoursApart = best ? Math.abs(Date.parse(best.capturedAt) - at) / 3_600_000 : null;
      const bufferVsSubtraction =
        reading.bufferAmount != null && reading.portfolioValue != null && reading.maintenanceRequirement != null
          ? round2(reading.bufferAmount - (reading.portfolioValue - reading.maintenanceRequirement))
          : null;
      return {
        reading,
        point: best,
        hoursApart,
        bufferVsSubtraction,
        maintenanceGap:
          best && reading.maintenanceRequirement != null
            ? round2(best.maintenanceRequirement - reading.maintenanceRequirement)
            : null,
        bufferGap: best && reading.bufferAmount != null ? round2(best.bufferAmount - reading.bufferAmount) : null,
      };
    });
  }

  tone(riskStatus: string): string {
    switch (riskStatus) {
      case 'LOW':
        return 'low';
      case 'ELEVATED':
        return 'elevated';
      case 'HIGH':
        return 'high';
      case 'NEAR_CALL':
      case 'CALL':
        return 'near';
      default:
        return 'unknown';
    }
  }

  signed(n: number | null | undefined): string {
    if (n == null || n === 0) {
      return n === 0 ? '$0.00' : '—';
    }
    const body = Math.abs(n).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
    return `${n > 0 ? '+' : '−'}${body}`;
  }

  signedPct(n: number | null | undefined): string {
    if (n == null) {
      return '—';
    }
    return `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(2)} pts`;
  }

  qty(n: number): string {
    return `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 4 })}`;
  }

  saveRatio(line: RobinhoodMarginPositionLineDto): void {
    const raw = this.ratioDraft[line.symbol];
    const value = Number(raw);
    if (raw == null || raw.trim() === '' || Number.isNaN(value) || value < 0 || value > 100) {
      this.snack.open('Enter a ratio between 0 and 100.', 'Dismiss', { duration: 4000 });
      return;
    }
    this.saving = true;
    this.api.robinhoodMarginRatioSave(line.symbol, value).subscribe({
      next: () => {
        this.saving = false;
        this.snack.open(`${line.symbol} set to ${value}%.`, 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err) => {
        this.saving = false;
        this.snack.open(formatHttpErrorMessage(err) || 'Could not save the ratio', 'Dismiss', { duration: 6000 });
      },
    });
  }

  resetRatio(line: RobinhoodMarginPositionLineDto): void {
    this.api.robinhoodMarginRatioDelete(line.symbol).subscribe({
      next: () => this.load(),
      error: (err) =>
        this.snack.open(formatHttpErrorMessage(err) || 'Could not reset the ratio', 'Dismiss', { duration: 6000 }),
    });
  }

  saveReading(): void {
    const num = (v: string): number | null => {
      const t = (v ?? '').toString().replace(/[$,%\s,]/g, '');
      if (!t) {
        return null;
      }
      const n = Number(t);
      return Number.isNaN(n) ? null : n;
    };
    const body = {
      readAt: this.form.readAt ? new Date(this.form.readAt).toISOString() : null,
      portfolioValue: num(this.form.portfolioValue),
      maintenanceRequirement: num(this.form.maintenanceRequirement),
      bufferAmount: num(this.form.bufferAmount),
      bufferPercent: num(this.form.bufferPercent),
      marginUsed: num(this.form.marginUsed),
      marginAvailable: num(this.form.marginAvailable),
      predictionsValue: num(this.form.predictionsValue),
      buyingPower: num(this.form.buyingPower),
      cashBuyingPower: num(this.form.cashBuyingPower),
      cashBalance: num(this.form.cashBalance),
      totalMarketValue: num(this.form.totalMarketValue),
      note: this.form.note.trim() || null,
    };
    this.saving = true;
    this.api.robinhoodMarginReadingSave(body).subscribe({
      next: () => {
        this.saving = false;
        this.form = this.blankForm();
        this.snack.open('Saved the Robinhood reading.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err) => {
        this.saving = false;
        this.snack.open(formatHttpErrorMessage(err) || 'Could not save the reading', 'Dismiss', { duration: 6000 });
      },
    });
  }

  deleteReading(r: RobinhoodMarginReadingDto): void {
    this.api.robinhoodMarginReadingDelete(r.id).subscribe({
      next: () => this.load(),
      error: (err) =>
        this.snack.open(formatHttpErrorMessage(err) || 'Could not delete the reading', 'Dismiss', { duration: 6000 }),
    });
  }

  private blankForm() {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const local = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
    return {
      readAt: local,
      portfolioValue: '',
      maintenanceRequirement: '',
      bufferAmount: '',
      bufferPercent: '',
      marginUsed: '',
      marginAvailable: '',
      predictionsValue: '',
      buyingPower: '',
      cashBuyingPower: '',
      cashBalance: '',
      totalMarketValue: '',
      note: '',
    };
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
