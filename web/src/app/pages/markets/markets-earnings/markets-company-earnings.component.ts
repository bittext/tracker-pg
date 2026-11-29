import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { PageHeaderComponent } from '../../../components/page-header/page-header.component';
import {
  COMPANY_EARNINGS,
  EARNINGS_PULLED_ON,
  EarningsCompareRow,
  EarningsKind,
  findCompanyEarnings,
} from './company-earnings.data';
import { earningsTone, formatEarnings, formatEarningsChange } from './earnings-format';

const CHART_W = 900;
const CHART_H = 260;
const PAD_L = 66;
const PAD_R = 14;
const PAD_T = 14;
const PAD_B = 30;

/** One company's earnings: quarterly chart and tables, income statement, cash flow and what stands out. */
@Component({
  selector: 'app-markets-company-earnings',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, PageHeaderComponent],
  templateUrl: './markets-company-earnings.component.html',
  styleUrl: './markets-company-earnings.component.scss',
})
export class MarketsCompanyEarningsComponent {
  private readonly route = inject(ActivatedRoute);

  readonly params = toSignal(this.route.paramMap, { initialValue: this.route.snapshot.paramMap });
  readonly company = computed(() => findCompanyEarnings(this.params().get('symbol')));
  readonly all = COMPANY_EARNINGS;
  readonly pulledOn = EARNINGS_PULLED_ON;
  readonly chartW = CHART_W;
  readonly chartH = CHART_H;

  /** Headline numbers for the latest quarter against the same quarter a year earlier. */
  readonly stats = computed(() => {
    const c = this.company();
    if (!c) {
      return [];
    }
    const q = c.quarters;
    const cur = q[q.length - 1];
    const prior = q.length >= 5 ? q[q.length - 5] : null;
    const cfo = c.cashFlow.rows[0];
    return [
      {
        label: `Revenue, ${cur.label}`,
        value: formatEarnings('money', cur.revenue),
        sub: prior ? `${formatEarningsChange('money', cur.revenue, prior.revenue)} vs ${prior.label}` : '',
        tone: '',
      },
      {
        label: `Net income, ${cur.label}`,
        value: formatEarnings('money', cur.netIncome),
        sub: prior ? `${formatEarningsChange('money', cur.netIncome, prior.netIncome)} vs ${prior.label}` : '',
        tone: earningsTone(cur.netIncome),
      },
      {
        label: 'Net margin',
        value: formatEarnings('pct', (cur.netIncome / cur.revenue) * 100),
        sub: prior ? `${formatEarningsChange('pct', (cur.netIncome / cur.revenue) * 100, (prior.netIncome / prior.revenue) * 100)} vs ${prior.label}` : '',
        tone: earningsTone(cur.netIncome),
      },
      {
        label: `Operating cash flow, ${c.cashFlow.columns[0]}`,
        value: formatEarnings('money', cfo.cells[0]),
        sub: `${formatEarningsChange('money', cfo.cells[0], cfo.cells[1])} vs ${c.cashFlow.columns[1]}`,
        tone: earningsTone(cfo.cells[0]),
      },
    ];
  });

  /** Revenue and net income per quarter, as grouped bars that can go below zero. */
  readonly chart = computed(() => {
    const c = this.company();
    if (!c) {
      return null;
    }
    const q = c.quarters;
    const maxV = Math.max(...q.map((x) => x.revenue), 1);
    const minV = Math.min(...q.map((x) => x.netIncome), 0);
    const step = niceStep(maxV - minV);
    const top = Math.ceil(maxV / step) * step;
    const bottom = minV < 0 ? Math.floor(minV / step) * step : 0;
    const innerH = CHART_H - PAD_T - PAD_B;
    const y = (v: number) => PAD_T + ((top - v) / (top - bottom)) * innerH;
    const zero = y(0);
    const groupW = (CHART_W - PAD_L - PAD_R) / q.length;
    const barW = Math.min(22, groupW * 0.34);
    const bars = q.map((x, i) => {
      const cx = PAD_L + groupW * i + groupW / 2;
      const revY = y(x.revenue);
      const niY = y(x.netIncome);
      return {
        label: x.label,
        cx,
        revX: cx - barW - 1,
        niX: cx + 1,
        barW,
        revTop: revY,
        revH: Math.max(zero - revY, 0.5),
        niTop: Math.min(niY, zero),
        niH: Math.max(Math.abs(niY - zero), 0.5),
        niNeg: x.netIncome < 0,
        title: `${x.label}: revenue ${formatEarnings('money', x.revenue)}M, net income ${formatEarnings('money', x.netIncome)}M`,
      };
    });
    const ticks: { y: number; label: string }[] = [];
    for (let v = bottom; v <= top + 1e-9; v += step) {
      ticks.push({ y: y(v), label: formatEarnings('money', v) });
    }
    return { bars, ticks, zero };
  });

  readonly quarterRows = computed(() => {
    const c = this.company();
    if (!c) {
      return [];
    }
    return c.quarters.map((x, i, arr) => ({
      label: x.label,
      periodEnd: x.periodEnd,
      revenue: x.revenue,
      qoq: i === 0 ? '' : formatEarningsChange('money', x.revenue, arr[i - 1].revenue),
      yoy: i < 4 ? '' : formatEarningsChange('money', x.revenue, arr[i - 4].revenue),
      gross: x.grossProfit == null ? null : (x.grossProfit / x.revenue) * 100,
      netIncome: x.netIncome,
      margin: (x.netIncome / x.revenue) * 100,
    }));
  });

  readonly annualRows = computed(() => {
    const c = this.company();
    if (!c) {
      return [];
    }
    return c.annual.map((x, i, arr) => ({
      label: x.label,
      revenue: x.revenue,
      growth: i === 0 ? '' : formatEarningsChange('money', x.revenue, arr[i - 1].revenue),
      netIncome: x.netIncome,
      margin: (x.netIncome / x.revenue) * 100,
    }));
  });

  fmt(kind: EarningsKind, v: number | null | undefined): string {
    return formatEarnings(kind, v);
  }

  change(row: EarningsCompareRow, a: number | null | undefined, b: number | null | undefined): string {
    return formatEarningsChange(row.kind, a, b);
  }

  tone(v: number | null | undefined): string {
    return earningsTone(v);
  }
}

/** A round step size (1, 2, 5 times a power of ten) that gives roughly four to six gridlines. */
function niceStep(range: number): number {
  const raw = range / 5;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / pow;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return nice * pow;
}
