import { CommonModule, CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, Input } from '@angular/core';
import { RobinhoodMarginUtilizationDayDto } from '../../../models/finance.models';
import { UtilizationRow, shareTone, utilizationRows } from '../../../util/margin-utilization';
import { ChartModel, buildChart } from '../../../util/margin-chart';

const CHART_W = 760;
const CHART_H = 200;

/**
 * Total market value split into equity, margin used and Predictions, every day, with what changed since
 * the day before. Mirrors robinhood.com/margin/status: equity plus margin used is the total.
 */
@Component({
  selector: 'app-margin-utilization',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DatePipe, DecimalPipe],
  templateUrl: './margin-utilization.component.html',
  styleUrl: './margin-utilization.component.scss',
})
export class MarginUtilizationComponent {
  @Input({ required: true }) days: RobinhoodMarginUtilizationDayDto[] = [];

  rows(): UtilizationRow[] {
    return utilizationRows(this.days ?? []);
  }

  latest(): UtilizationRow | null {
    return this.rows()[0] ?? null;
  }

  tone(row: UtilizationRow): string {
    return shareTone(row.day.marginPercent);
  }

  /** Words for a change: "+$1,003 more borrowed" style is built in the template from the sign. */
  sign(n: number | null): string {
    return n == null || n === 0 ? '' : n > 0 ? '+' : '−';
  }

  abs(n: number): number {
    return Math.abs(n);
  }

  marginChart(): ChartModel | null {
    const days = this.days ?? [];
    if (days.length < 2) {
      return null;
    }
    return buildChart(
      [
        {
          key: 'margin',
          label: 'Margin used share',
          color: '#f97316',
          points: days.map((d) => ({ x: Date.parse(d.capturedAt), y: d.marginPercent })),
        },
      ],
      [],
      {
        width: CHART_W,
        height: CHART_H,
        yMin: 0,
        formatY: (n) => `${Math.round(n)}%`,
        bands: [
          { from: 0, to: 45, color: 'rgba(0,200,5,0.07)' },
          { from: 45, to: 55, color: 'rgba(250,204,21,0.12)' },
          { from: 55, to: 65, color: 'rgba(249,115,22,0.16)' },
          { from: 65, to: 1000, color: 'rgba(239,68,68,0.20)' },
        ],
      },
    );
  }
}
