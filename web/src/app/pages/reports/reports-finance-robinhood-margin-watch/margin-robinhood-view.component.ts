import { CommonModule, CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  RobinhoodMarginHistoryDto,
  RobinhoodMarginHistoryPointDto,
  RobinhoodMarginPositionLineDto,
  RobinhoodMarginReadingDto,
} from '../../../models/finance.models';
import { ChartDot, ChartModel, buildChart } from '../../../util/margin-chart';
import { BUYING_POWER_MULTIPLIER, buyingPowerFrom, stockRoom } from '../../../util/margin-buying-power';
import { MarginUsedShare, splitMarginUsed } from '../../../util/margin-used-split';

export type BufferTone = 'good' | 'watch' | 'warn' | 'danger';

/** Everything the Robinhood-style card needs, taken from a typed-in reading when there is one. */
export interface RobinhoodView {
  source: 'robinhood' | 'app';
  asOf: string;
  portfolio: number | null;
  maintenance: number | null;
  buffer: number | null;
  bufferPercent: number | null;
  marginUsed: number | null;
  marginAvailable: number | null;
  predictions: number | null;
  cash: number | null;
  /** Stock buying power as Robinhood shows it, or four times the excess when it was not typed in. */
  buyingPower: number | null;
  /** Options, futures and crypto buying power, or the excess when it was not typed in. */
  cashBuyingPower: number | null;
  excess: number | null;
  tone: BufferTone;
  point: RobinhoodMarginHistoryPointDto | null;
  lines: RobinhoodMarginPositionLineDto[];
  linesTotal: number;
}

const GREEN = '#00c805';
const CHART_W = 760;
const CHART_H = 230;

/**
 * The Individual account's margin standing laid out like robinhood.com/margin/status: buffer, usage and positions
 * on a dark card, with charts of how the buffer and the requirement have moved.
 */
@Component({
  selector: 'app-margin-robinhood-view',
  standalone: true,
  imports: [CommonModule, FormsModule, CurrencyPipe, DatePipe, DecimalPipe],
  templateUrl: './margin-robinhood-view.component.html',
  styleUrl: './margin-robinhood-view.component.scss',
})
export class MarginRobinhoodViewComponent {
  @Input({ required: true }) history!: RobinhoodMarginHistoryDto;

  /** Reading id picked in the selector; null follows the newest reading. */
  selectedId: number | null = null;

  readings(): RobinhoodMarginReadingDto[] {
    return this.history?.readings ?? [];
  }

  view(): RobinhoodView | null {
    const points = this.history?.points ?? [];
    const reading = this.readings().find((r) => r.id === this.selectedId) ?? this.readings()[0] ?? null;
    if (!reading) {
      const p = points.length ? points[points.length - 1] : null;
      if (!p) {
        return null;
      }
      return {
        source: 'app',
        asOf: p.capturedAt,
        portfolio: p.portfolioValue,
        maintenance: p.maintenanceRequirement,
        buffer: p.bufferAmount,
        bufferPercent: p.bufferPercent,
        marginUsed: p.marginUsed,
        marginAvailable: null,
        predictions: null,
        cash: null,
        buyingPower: buyingPowerFrom(p.portfolioValue, p.maintenanceRequirement).stock,
        cashBuyingPower: buyingPowerFrom(p.portfolioValue, p.maintenanceRequirement).cashOnly,
        excess: buyingPowerFrom(p.portfolioValue, p.maintenanceRequirement).excess,
        tone: this.tone(p.bufferPercent),
        point: p,
        lines: p.lines,
        linesTotal: p.maintenanceRequirement,
      };
    }
    const point = this.nearestPoint(reading.readAt);
    const portfolio = reading.portfolioValue ?? point?.portfolioValue ?? null;
    const maintenance = reading.maintenanceRequirement ?? point?.maintenanceRequirement ?? null;
    const buffer = reading.bufferAmount ?? (portfolio != null && maintenance != null ? portfolio - maintenance : null);
    const bufferPercent =
      reading.bufferPercent ?? (buffer != null && portfolio ? (buffer / portfolio) * 100 : null);
    const lines = point?.lines ?? [];
    return {
      source: 'robinhood',
      asOf: reading.readAt,
      portfolio,
      maintenance,
      buffer,
      bufferPercent,
      marginUsed: reading.marginUsed ?? point?.marginUsed ?? null,
      marginAvailable: reading.marginAvailable,
      predictions: reading.predictionsValue ?? null,
      cash: reading.cashBalance ?? null,
      buyingPower: reading.buyingPower ?? buyingPowerFrom(portfolio, maintenance).stock,
      cashBuyingPower: reading.cashBuyingPower ?? buyingPowerFrom(portfolio, maintenance).cashOnly,
      excess: buyingPowerFrom(portfolio, maintenance).excess,
      tone: this.tone(bufferPercent),
      point,
      lines,
      linesTotal: lines.reduce((s, l) => s + l.requirement, 0),
    };
  }

  tone(percent: number | null): BufferTone {
    if (percent == null) {
      return 'good';
    }
    if (percent <= 5) {
      return 'danger';
    }
    if (percent <= 10) {
      return 'warn';
    }
    if (percent <= 20) {
      return 'watch';
    }
    return 'good';
  }

  /** Total market value as Robinhood lists it: your equity plus the money borrowed on margin. */
  totalMarketValue(v: RobinhoodView): number | null {
    return v.portfolio != null && v.marginUsed != null ? v.portfolio + v.marginUsed : null;
  }

  /** Share of the total market value, in percent; null when the total is unknown or zero. */
  shareOfTotal(v: RobinhoodView, amount: number | null): number | null {
    const total = this.totalMarketValue(v);
    return amount != null && total ? (amount / total) * 100 : null;
  }

  /** Predictions as a share of the total, shown without a sign the way Robinhood does. */
  predictionsShare(v: RobinhoodView): number | null {
    const share = this.shareOfTotal(v, v.predictions);
    return share == null ? null : Math.abs(share);
  }

  /** Width of the solid (buffer) part of the bar; the rest is the dotted requirement. */
  bufferWidth(v: RobinhoodView): number {
    const pct = v.bufferPercent ?? 0;
    return Math.max(0, Math.min(100, pct));
  }

  /** Margin used as a share of the total market value (equity plus margin used). */
  usedWidth(v: RobinhoodView): number {
    const share = this.shareOfTotal(v, v.marginUsed);
    return share == null ? 0 : Math.max(0, Math.min(100, share));
  }

  readonly multiplier = BUYING_POWER_MULTIPLIER;

  /** More of a 30% stock the excess equity would carry, against the headline 4x figure. */
  roomAt30(v: RobinhoodView): number | null {
    return stockRoom(v.excess, 30);
  }

  /** Cash minus margin used: what is left of a negative cash balance after the stock loan, i.e. Predict. */
  cashAfterMargin(v: RobinhoodView): number | null {
    return v.cash != null && v.marginUsed != null ? v.cash + v.marginUsed : null;
  }

  /** Margin used split across stocks by market value; options take none of the loan. */
  marginUsedSplit(v: RobinhoodView): MarginUsedShare[] {
    return splitMarginUsed(v.marginUsed, v.lines);
  }

  /** Stock rows only — what the loan was spent on. */
  marginUsedSpent(v: RobinhoodView): MarginUsedShare[] {
    return this.marginUsedSplit(v).filter((s) => (s.kind || '').toUpperCase() !== 'OPTION');
  }

  marginUsedOn(v: RobinhoodView, line: RobinhoodMarginPositionLineDto): number | null {
    if (v.marginUsed == null) {
      return null;
    }
    return this.marginUsedSplit(v).find((s) => s.symbol === line.symbol)?.marginUsed ?? null;
  }

  shareOfMarginUsed(v: RobinhoodView, line: RobinhoodMarginPositionLineDto): number {
    const used = this.marginUsedOn(v, line);
    return used != null && v.marginUsed ? (used / v.marginUsed) * 100 : 0;
  }

  /** Share of the requirement for one holding; Robinhood's total when typed in, else the app's sum. */
  shareOfRequirement(v: RobinhoodView, line: RobinhoodMarginPositionLineDto): number {
    const total = v.maintenance && v.maintenance > 0 ? v.maintenance : v.linesTotal;
    return total > 0 ? (line.requirement / total) * 100 : 0;
  }

  /** What the app's holdings add up to against Robinhood's own total, so any gap is visible. */
  gap(v: RobinhoodView): number | null {
    return v.source === 'robinhood' && v.maintenance != null ? v.linesTotal - v.maintenance : null;
  }

  bufferChart(): ChartModel | null {
    const points = this.history?.points ?? [];
    const dots: ChartDot[] = this.readings()
      .filter((r) => r.bufferPercent != null)
      .map((r) => ({
        x: Date.parse(r.readAt),
        y: r.bufferPercent as number,
        color: GREEN,
        title: `Robinhood ${r.bufferPercent}% on ${new Date(r.readAt).toLocaleString('en-US')}`,
      }));
    return buildChart(
      [
        {
          key: 'buffer',
          label: 'Buffer % (app)',
          color: '#60a5fa',
          points: points.map((p) => ({ x: Date.parse(p.capturedAt), y: p.bufferPercent })),
        },
      ],
      dots,
      {
        width: CHART_W,
        height: CHART_H,
        yMin: 0,
        formatY: (n) => `${Math.round(n)}%`,
        bands: [
          { from: 0, to: 5, color: 'rgba(239,68,68,0.20)' },
          { from: 5, to: 10, color: 'rgba(249,115,22,0.16)' },
          { from: 10, to: 20, color: 'rgba(250,204,21,0.12)' },
          { from: 20, to: 1000, color: 'rgba(0,200,5,0.07)' },
        ],
      },
    );
  }

  moneyChart(): ChartModel | null {
    const points = this.history?.points ?? [];
    const dots: ChartDot[] = this.readings()
      .filter((r) => r.maintenanceRequirement != null)
      .map((r) => ({
        x: Date.parse(r.readAt),
        y: r.maintenanceRequirement as number,
        color: GREEN,
        title: `Robinhood requirement ${r.maintenanceRequirement} on ${new Date(r.readAt).toLocaleString('en-US')}`,
      }));
    return buildChart(
      [
        { key: 'value', label: 'Account value', color: '#60a5fa', points: points.map((p) => ({ x: Date.parse(p.capturedAt), y: p.portfolioValue })) },
        { key: 'req', label: 'Requirement', color: '#f97316', points: points.map((p) => ({ x: Date.parse(p.capturedAt), y: p.maintenanceRequirement })) },
        { key: 'used', label: 'Margin used', color: '#a78bfa', points: points.map((p) => ({ x: Date.parse(p.capturedAt), y: p.marginUsed })) },
      ],
      dots,
      {
        width: CHART_W,
        height: CHART_H,
        yMin: 0,
        formatY: (n) => (n >= 1000 ? `$${Math.round(n / 1000)}k` : `$${Math.round(n)}`),
      },
    );
  }

  private nearestPoint(readAt: string): RobinhoodMarginHistoryPointDto | null {
    const at = Date.parse(readAt);
    let best: RobinhoodMarginHistoryPointDto | null = null;
    for (const p of this.history?.points ?? []) {
      if (!best || Math.abs(Date.parse(p.capturedAt) - at) < Math.abs(Date.parse(best.capturedAt) - at)) {
        best = p;
      }
    }
    return best;
  }
}
