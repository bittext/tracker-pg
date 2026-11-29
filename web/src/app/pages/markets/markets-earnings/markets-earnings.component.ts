import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { PageHeaderComponent } from '../../../components/page-header/page-header.component';
import { COMPANY_EARNINGS, EARNINGS_PULLED_ON } from './company-earnings.data';
import { earningsTone, formatEarnings, formatEarningsChange } from './earnings-format';

interface EarningsSummary {
  slug: string;
  symbol: string;
  name: string;
  quarter: string;
  headline: string;
  revenue: string;
  revenueChange: string;
  netIncome: string;
  netIncomeChange: string;
  netIncomeTone: string;
  margin: string;
  marginTone: string;
  cashFlow: string;
  cashFlowLabel: string;
  cashFlowTone: string;
}

/** Company earnings home: one card per company and a side-by-side view of the latest quarter. */
@Component({
  selector: 'app-markets-earnings',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, PageHeaderComponent],
  templateUrl: './markets-earnings.component.html',
  styleUrl: './markets-earnings.component.scss',
})
export class MarketsEarningsComponent {
  readonly pulledOn = EARNINGS_PULLED_ON;

  readonly companies: EarningsSummary[] = COMPANY_EARNINGS.map((c) => {
    const q = c.quarters;
    const cur = q[q.length - 1];
    const prior = q.length >= 5 ? q[q.length - 5] : null;
    const cfo = c.cashFlow.rows[0];
    const margin = (cur.netIncome / cur.revenue) * 100;
    return {
      slug: c.slug,
      symbol: c.symbol,
      name: c.name,
      quarter: cur.label,
      headline: c.headline,
      revenue: formatEarnings('money', cur.revenue),
      revenueChange: prior ? `${formatEarningsChange('money', cur.revenue, prior.revenue)} vs ${prior.label}` : '',
      netIncome: formatEarnings('money', cur.netIncome),
      netIncomeChange: prior ? `${formatEarningsChange('money', cur.netIncome, prior.netIncome)} vs ${prior.label}` : '',
      netIncomeTone: earningsTone(cur.netIncome),
      margin: formatEarnings('pct', margin),
      marginTone: earningsTone(margin),
      cashFlow: formatEarnings('money', cfo.cells[0]),
      cashFlowLabel: c.cashFlow.columns[0],
      cashFlowTone: earningsTone(cfo.cells[0]),
    };
  });
}
