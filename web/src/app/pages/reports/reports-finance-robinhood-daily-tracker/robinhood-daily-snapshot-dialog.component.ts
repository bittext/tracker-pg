import { CommonModule, CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogConfig, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { FinanceApiService } from '../../../services/finance-api.service';
import { rhHoldingAverageBuyPrice, rhHoldingCurrentUnitPrice, rhHoldingPnlPercent } from '../../finance/rh-holding-display.util';
import {
  RobinhoodRhCashFlowEventDto,
  RobinhoodRhDailySnapshotDetailDto,
  RobinhoodRhDailySnapshotHoldingDto,
  RobinhoodRhDayTapePointDto,
  RobinhoodRhHoldingDto,
} from '../../../models/finance.models';
import { RhAccountPipe } from '../../../util/robinhood-account.pipe';
import { PositionStory, TapeStory, contractNames, money, positionStory, tapeStory } from './robinhood-snapshot-story.util';

export interface RobinhoodDailySnapshotDialogData {
  snapshotId: number;
  dayLabel: string;
  accountSuffix: string;
  scheduledCaptureEnabled?: boolean;
}

/** Wide enough for holdings (8 cols) + cash-flow tables without clipping. */
export const RH_SNAPSHOT_DIALOG_CONFIG: Pick<MatDialogConfig, 'width' | 'maxWidth' | 'maxHeight' | 'panelClass'> = {
  width: 'min(1500px, 98vw)',
  maxWidth: '98vw',
  maxHeight: '92vh',
  panelClass: 'rh-snap-dialog-panel',
};

@Component({
  selector: 'app-robinhood-daily-snapshot-dialog',
  standalone: true,
  imports: [RhAccountPipe, CommonModule, MatDialogModule, MatButtonModule, MatProgressSpinnerModule, CurrencyPipe, DatePipe, DecimalPipe],
  templateUrl: './robinhood-daily-snapshot-dialog.component.html',
  styleUrl: './robinhood-daily-snapshot-dialog.component.scss',
})
export class RobinhoodDailySnapshotDialogComponent implements OnInit {
  readonly data = inject<RobinhoodDailySnapshotDialogData>(MAT_DIALOG_DATA);
  private readonly financeApi = inject(FinanceApiService);
  private readonly ref = inject(MatDialogRef<RobinhoodDailySnapshotDialogComponent>);

  loading = true;
  detail: RobinhoodRhDailySnapshotDetailDto | null = null;
  private readonly stories = new WeakMap<RobinhoodRhDayTapePointDto, TapeStory>();
  private names = new Map<string, string>();

  ngOnInit(): void {
    this.financeApi.robinhoodDailyTrackerSnapshot(this.data.snapshotId).subscribe({
      next: (d) => {
        this.names = contractNames(d.dayTape);
        this.detail = d;
        this.loading = false;
      },
      error: () => {
        this.detail = null;
        this.loading = false;
      },
    });
  }

  close(): void {
    this.ref.close();
  }

  hasCashIo(d: RobinhoodRhDailySnapshotDetailDto): boolean {
    return (
      (d.periodAdded ?? 0) !== 0 ||
      (d.periodRemoved ?? 0) !== 0 ||
      (d.periodFlows?.length ?? 0) > 0 ||
      (d.dayTape ?? []).some((p) => (p.flows?.length ?? 0) > 0)
    );
  }

  flowDirectionLabel(f: RobinhoodRhCashFlowEventDto): string {
    const dir = (f.direction || '').toLowerCase();
    if (dir === 'in' || dir === 'credit' || (f.flowCategory || '').includes('_IN')) {
      return 'In';
    }
    if (dir === 'out' || dir === 'debit' || (f.flowCategory || '').includes('_OUT')) {
      return 'Out';
    }
    return f.direction || 'Flow';
  }

  flowDeltaClass(f: RobinhoodRhCashFlowEventDto): string {
    return this.deltaClass(this.flowDirectionLabel(f) === 'Out' ? -1 : 1);
  }

  flowCategoryLabel(category: string): string {
    switch (category) {
      case 'EXTERNAL_IN':
        return 'External in';
      case 'EXTERNAL_OUT':
        return 'External out';
      case 'INTERNAL_IN':
        return 'Internal in';
      case 'INTERNAL_OUT':
        return 'Internal out';
      case 'INTEREST':
        return 'Interest';
      case 'FEE':
        return 'Fee';
      default:
        return category || '—';
    }
  }

  pnlClass(positive: boolean): string {
    return positive ? 'rh-snap-dialog__pnl--pos' : 'rh-snap-dialog__pnl--neg';
  }

  sideLabel(side: string | null): string {
    if (!side) {
      return '—';
    }
    return side.charAt(0).toUpperCase() + side.slice(1).toLowerCase();
  }

  sideClass(side: string | null): string {
    const s = (side ?? '').toLowerCase();
    if (s === 'buy') {
      return 'rh-snap-dialog__pnl--pos';
    }
    if (s === 'sell') {
      return 'rh-snap-dialog__pnl--neg';
    }
    return '';
  }

  currentCost(h: RobinhoodRhHoldingDto): number | null {
    return rhHoldingCurrentUnitPrice(h);
  }

  averageCost(h: RobinhoodRhHoldingDto): number {
    return rhHoldingAverageBuyPrice(h);
  }

  pnlPercent(h: RobinhoodRhHoldingDto): number | null {
    return rhHoldingPnlPercent(h);
  }

  holdingTrack(row: RobinhoodRhDailySnapshotHoldingDto): string {
    const h = row.holding;
    return `${h.symbol}|${h.positionType}|${h.positionKey ?? ''}|${row.exited ? 'out' : 'in'}`;
  }

  showDelta(value: number | null | undefined): boolean {
    return value != null && value !== 0;
  }

  deltaClass(value: number | null | undefined): string {
    if (value == null || value === 0) {
      return '';
    }
    return this.pnlClass(value > 0);
  }

  signedMoney(value: number | null | undefined): string {
    if (value == null) {
      return '';
    }
    const abs = Math.abs(value).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
    if (value > 0) {
      return `+${abs}`;
    }
    if (value < 0) {
      return `-${abs}`;
    }
    return abs;
  }

  optionsValue(d: RobinhoodRhDailySnapshotDetailDto): number {
    return (d.holdings ?? []).reduce((sum, row) => {
      if ((row.holding?.positionType ?? '').toLowerCase() !== 'option') {
        return sum;
      }
      return sum + (row.holding.marketValue ?? 0);
    }, 0);
  }

  optionsChange(d: RobinhoodRhDailySnapshotDetailDto): number | null {
    let any = false;
    let sum = 0;
    for (const row of d.holdings ?? []) {
      if ((row.holding?.positionType ?? '').toLowerCase() !== 'option') {
        continue;
      }
      if (row.marketValueChange == null) {
        continue;
      }
      any = true;
      sum += row.marketValueChange;
    }
    return any ? sum : null;
  }

  story(p: RobinhoodRhDayTapePointDto): TapeStory {
    let story = this.stories.get(p);
    if (!story) {
      story = tapeStory(p, this.names);
      this.stories.set(p, story);
    }
    return story;
  }

  /** "since 9:00 AM" for the change shown on a timeline row. */
  sinceLabel(d: RobinhoodRhDailySnapshotDetailDto, index: number): string {
    const before = index > 0 ? d.dayTape[index - 1] : null;
    if (!before) {
      return 'since the previous snapshot';
    }
    const at = new Date(before.snapshotAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    return `since ${at}`;
  }

  changeWords(value: number): string {
    return `${value > 0 ? 'up' : 'down'} ${money(value)}`;
  }

  positionStory(row: RobinhoodRhDailySnapshotHoldingDto): PositionStory {
    return positionStory(row, this.names);
  }

  movedHoldings(d: RobinhoodRhDailySnapshotDetailDto): RobinhoodRhDailySnapshotHoldingDto[] {
    return [...(d.holdings ?? [])]
      .filter((row) => this.showDelta(row.marketValueChange) || this.showDelta(row.quantityChange))
      .sort((a, b) => Math.abs(b.marketValueChange ?? 0) - Math.abs(a.marketValueChange ?? 0));
  }

  tapePeak(d: RobinhoodRhDailySnapshotDetailDto): RobinhoodRhDayTapePointDto | null {
    const tape = d.dayTape ?? [];
    if (tape.length < 2) {
      return null;
    }
    let best = tape[0];
    for (const p of tape) {
      if ((p.totalAccountValue ?? 0) > (best.totalAccountValue ?? 0)) {
        best = p;
      }
    }
    if ((best.totalAccountValue ?? 0) <= (d.totalAccountValue ?? 0) + 0.005) {
      return null;
    }
    return best;
  }

  signedQty(value: number | null | undefined): string {
    if (value == null) {
      return '';
    }
    const abs = Math.abs(value).toLocaleString('en-US', { maximumFractionDigits: 4 });
    if (value > 0) {
      return `+${abs}`;
    }
    if (value < 0) {
      return `-${abs}`;
    }
    return abs;
  }
}
