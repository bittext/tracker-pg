import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { PageHeaderComponent } from '../../../components/page-header/page-header.component';
import {
  DEEP_DIVE_BIG_DAYS,
  DEEP_DIVE_CASH_ADDED,
  DEEP_DIVE_DAYS,
  DEEP_DIVE_END_VALUE,
  DEEP_DIVE_LOSSES,
  DEEP_DIVE_START_VALUE,
} from './individual-deep-dive.data';
import {
  BP_CASH_STEPS,
  BP_EXCESS,
  BP_BUYING_POWER,
  BP_OPEN,
  BP_RISK,
  BP_SCREENSHOT,
  BP_SCREEN_ROWS,
  BP_STEPS,
  BP_WHY,
} from './margin-buying-power.data';
import {
  TR_CAVEATS,
  TR_CLOSINGS,
  TR_GAINS,
  TR_LOSSES,
  TR_MONTHS,
  TR_NET,
  TR_PEAK,
  TR_RULES,
  TR_SPLIT,
  TR_STRENGTHS,
  TR_WEAKNESSES,
  TR_WHY,
} from './trading-review.data';
import {
  YTD_BRIDGE,
  YTD_GAP,
  YTD_PNL,
  YTD_REALIZED,
  YTD_RULED_OUT,
  YTD_TRADE_SPLIT,
} from './ytd-vs-realized.data';

const CHART_W = 900;
const CHART_H = 240;
const PAD_L = 62;
const PAD_R = 14;
const PAD_T = 12;
const PAD_B = 26;

/** Full review page for a lesson: the Individual account deep dive, YTD versus YTD realized, or the trading review. */
@Component({
  selector: 'app-markets-lesson-report',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, PageHeaderComponent],
  templateUrl: './markets-lesson-report.component.html',
  styleUrl: './markets-lesson-report.component.scss',
})
export class MarketsLessonReportComponent {
  private readonly route = inject(ActivatedRoute);

  readonly key = toSignal(this.route.paramMap, { initialValue: this.route.snapshot.paramMap });
  readonly isYtd = computed(() => this.key().get('key') === 'ytd-vs-realized');
  readonly isTrading = computed(() => this.key().get('key') === 'trading-review');
  readonly isBuyingPower = computed(() => this.key().get('key') === 'margin-buying-power');
  readonly known = computed(() => this.key().get('key') === 'individual-deep-dive');

  readonly bpShot = BP_SCREENSHOT;
  readonly bpExcess = BP_EXCESS;
  readonly bpBuyingPower = BP_BUYING_POWER;
  readonly bpRows = BP_SCREEN_ROWS;
  readonly bpSteps = BP_STEPS;
  readonly bpCashSteps = BP_CASH_STEPS;
  readonly bpWhy = BP_WHY;
  readonly bpRisk = BP_RISK;
  readonly bpOpen = BP_OPEN;

  readonly ytdRealized = YTD_REALIZED;
  readonly ytdPnl = YTD_PNL;
  readonly ytdGap = YTD_GAP;
  readonly ytdBridge = YTD_BRIDGE;
  readonly ytdTradeSplit = YTD_TRADE_SPLIT;
  readonly ytdRuledOut = YTD_RULED_OUT;
  readonly ytdBridgeTotal = YTD_BRIDGE.reduce((s, r) => s + r.amount, 0);

  readonly trNet = TR_NET;
  readonly trClosings = TR_CLOSINGS;
  readonly trGains = TR_GAINS;
  readonly trLosses = TR_LOSSES;
  readonly trPeak = TR_PEAK;
  readonly trSplit = TR_SPLIT;
  readonly trMonths = TR_MONTHS;
  readonly trMaxMonth = Math.max(...TR_MONTHS.map((m) => Math.abs(m.net)));
  readonly trStrengths = TR_STRENGTHS;
  readonly trWhy = TR_WHY;
  readonly trWeaknesses = TR_WEAKNESSES;
  readonly trRules = TR_RULES;
  readonly trCaveats = TR_CAVEATS;

  trBar(net: number): number {
    return (Math.abs(net) / this.trMaxMonth) * 100;
  }

  readonly days = DEEP_DIVE_DAYS;
  readonly start = DEEP_DIVE_START_VALUE;
  readonly end = DEEP_DIVE_END_VALUE;
  readonly cashAdded = DEEP_DIVE_CASH_ADDED;
  readonly change = DEEP_DIVE_END_VALUE - DEEP_DIVE_START_VALUE;
  readonly losses = DEEP_DIVE_LOSSES;
  readonly bigDays = DEEP_DIVE_BIG_DAYS;
  readonly totalLoss = DEEP_DIVE_LOSSES.reduce((s, l) => s + l.amount, 0);
  readonly maxLoss = Math.max(...DEEP_DIVE_LOSSES.map((l) => l.amount));

  readonly chartW = CHART_W;
  readonly chartH = CHART_H;

  /** Points for the account-value line (Oct 25 close, then each close). */
  readonly chart = (() => {
    const values = [DEEP_DIVE_START_VALUE, ...DEEP_DIVE_DAYS.map((d) => d.closeValue)];
    const labels = ['10-25', ...DEEP_DIVE_DAYS.map((d) => d.date.slice(5))];
    const max = Math.ceil(Math.max(...values) / 50000) * 50000;
    const x = (i: number) => PAD_L + (i * (CHART_W - PAD_L - PAD_R)) / (values.length - 1);
    const y = (v: number) => PAD_T + (1 - v / max) * (CHART_H - PAD_T - PAD_B);
    const points = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => ({ y: y(max * f), label: '$' + Math.round((max * f) / 1000) + 'k' }));
    const xTicks = labels
      .map((label, i) => ({ label, x: x(i) }))
      .filter((_, i) => i % 4 === 0 || i === labels.length - 1);
    return { points, ticks, xTicks };
  })();

  barWidth(amount: number): number {
    return (amount / this.maxLoss) * 100;
  }

  tone(v: number): string {
    return v > 0.5 ? 'pos' : v < -0.5 ? 'neg' : '';
  }
}
