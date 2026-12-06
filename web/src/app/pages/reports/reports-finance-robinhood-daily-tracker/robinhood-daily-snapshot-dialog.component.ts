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

  ngOnInit(): void {
    this.financeApi.robinhoodDailyTrackerSnapshot(this.data.snapshotId).subscribe({
      next: (d) => {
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


  /** Short line that says what drove an hour's change: cash, stocks, options, top symbols, fills. */
  tapeExplain(p: RobinhoodRhDayTapePointDto): string {
    const parts: string[] = [];
    if (this.showDelta(p.cashBalanceChange)) {
      parts.push(`Cash ${this.signedMoney(p.cashBalanceChange)}`);
    }
    const stockChange = p.equityMarketValueChange;
    const optionChange = this.tapeOptionsChange(p);
    if (this.showDelta(stockChange)) {
      parts.push(`Stocks ${this.signedMoney(stockChange)}`);
    }
    if (this.showDelta(optionChange)) {
      parts.push(`Options ${this.signedMoney(optionChange)}`);
    }
    const movers = (p.holdingMoves ?? [])
      .filter((row) => this.showDelta(row.marketValueChange))
      .slice(0, 4)
      .map((row) => `${row.holding.symbol} ${this.signedMoney(row.marketValueChange)}`);
    if (movers.length) {
      parts.push(movers.join(', '));
    }
    if (p.trades?.length) {
      parts.push(`${p.trades.length} fill${p.trades.length === 1 ? '' : 's'}`);
    }
    if (p.flows?.length) {
      parts.push(`${p.flows.length} cash move${p.flows.length === 1 ? '' : 's'}`);
    }
    if (!parts.length) {
      return this.showDelta(p.valueChange)
        ? 'No single holding or fill stood out — small marks across the book.'
        : 'No change from the prior pull.';
    }
    return parts.join(' · ');
  }

  tapeOptionsChange(p: RobinhoodRhDayTapePointDto): number | null {
    let any = false;
    let sum = 0;
    for (const row of p.holdingMoves ?? []) {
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

  /** Mark and qty movers for an hour — always shown when the hour moved. */
  tapeMovers(p: RobinhoodRhDayTapePointDto): RobinhoodRhDailySnapshotHoldingDto[] {
    return [...(p.holdingMoves ?? [])].filter(
      (row) => this.showDelta(row.marketValueChange) || this.showDelta(row.quantityChange),
    );
  }

  movementExplain(d: RobinhoodRhDailySnapshotDetailDto): string {
    const parts: string[] = [];
    if (this.showDelta(d.cashBalanceChange)) {
      parts.push(`Cash ${this.signedMoney(d.cashBalanceChange)}`);
    }
    if (this.showDelta(d.equityMarketValueChange)) {
      parts.push(`Stocks ${this.signedMoney(d.equityMarketValueChange)}`);
    }
    if (this.showDelta(this.optionsChange(d))) {
      parts.push(`Options ${this.signedMoney(this.optionsChange(d))}`);
    }
    const movers = this.movedHoldings(d)
      .slice(0, 5)
      .map((row) => `${row.holding.symbol} ${this.signedMoney(row.marketValueChange)}`);
    if (movers.length) {
      parts.push('Led by ' + movers.join(', '));
    }
    if (d.trades?.length) {
      parts.push(`${d.trades.length} fill${d.trades.length === 1 ? '' : 's'} in the period`);
    }
    if ((d.periodAdded ?? 0) !== 0 || (d.periodRemoved ?? 0) !== 0) {
      const bits: string[] = [];
      if (d.periodAdded) bits.push(`added ${this.signedMoney(d.periodAdded)}`);
      if (d.periodRemoved) bits.push(`removed ${this.signedMoney(-Math.abs(d.periodRemoved))}`);
      parts.push(bits.join(', '));
    }
    return parts.length
      ? parts.join(' · ')
      : 'No single holding or fill stood out — small marks across the book.';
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
