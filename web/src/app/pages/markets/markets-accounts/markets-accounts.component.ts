import { Component } from '@angular/core';
import { PageHeaderComponent } from '../../../components/page-header/page-header.component';
import { ReportsFinanceRobinhoodAccountTrackerComponent } from '../../reports/reports-finance-robinhood-account-tracker/reports-finance-robinhood-account-tracker.component';
import { AccountsSummaryHeaderComponent } from './accounts-summary-header.component';

/**
 * Summary of every Robinhood account on top. The cards pick which account's value history and detailed
 * change log is shown below.
 */
@Component({
  selector: 'app-markets-accounts',
  standalone: true,
  imports: [PageHeaderComponent, ReportsFinanceRobinhoodAccountTrackerComponent, AccountsSummaryHeaderComponent],
  template: `
    <app-page-header
      eyebrow="Markets"
      title="Accounts"
      subtitle="Every account at a glance. Pick one to see its current value, what changed at every close, and what it holds."
    />
    <app-accounts-summary-header [(selected)]="selected" />
    <div class="acct__panel">
      @switch (selected) {
        @case ('3370') {
          <app-reports-finance-robinhood-account-tracker
            title="Individual brokerage"
            accountKind="INDIVIDUAL"
            fallbackSuffix="3370"
            blurb="The Individual brokerage account on its own: current value, what changed at each 9:00 PM CT close, and what it holds."
          />
        }
        @case ('2835') {
          <app-reports-finance-robinhood-account-tracker
            title="Roth IRA"
            suffix="2835"
            [showContributions]="true"
            blurb="The Roth IRA on its own: current value, what changed at each 9:00 PM CT close, and what it holds."
          />
        }
        @case ('3550') {
          <app-reports-finance-robinhood-account-tracker
            title="Agentic account"
            accountKind="AGENTIC"
            fallbackSuffix="3550"
            blurb="The Agentic account on its own: current value, what changed at each 9:00 PM CT close, and what it holds."
          />
        }
        @case ('8696') {
          <app-reports-finance-robinhood-account-tracker
            title="Ammu's account"
            suffix="8696"
            blurb="Ammu's account on its own: current value, what changed at each 9:00 PM CT close, and what it holds."
          />
        }
        @default {
          <app-reports-finance-robinhood-account-tracker
            title="Managed account"
            [suffix]="selected"
            blurb="The managed account on its own: current value, what changed at each 9:00 PM CT close, and what it holds."
          />
        }
      }
    </div>
  `,
  styles: `
    .acct__panel {
      padding-top: 0.55rem;
    }
  `,
})
export class MarketsAccountsComponent {
  /** Suffix of the account whose details are shown; Individual until another card is picked. */
  selected = '3370';
}
