import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RobinhoodExecutedTradeDto, RobinhoodIndividualMarginPeekDto } from '../../../models/finance.models';
import { ReportsFinanceRobinhoodExecutedTradesComponent } from './reports-finance-robinhood-executed-trades.component';

function make(): ReportsFinanceRobinhoodExecutedTradesComponent {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return TestBed.runInInjectionContext(() => new ReportsFinanceRobinhoodExecutedTradesComponent());
}

function trade(over: Partial<RobinhoodExecutedTradeDto>): RobinhoodExecutedTradeDto {
  return {
    symbol: 'NBIS',
    side: 'buy',
    orderType: 'limit',
    quantity: 1,
    averagePrice: 100,
    notional: 100,
    state: 'filled',
    executedAt: '2026-12-04T15:00:00Z',
    accountSuffix: '3370',
    accountLabel: 'Individual',
    realizedPnl: null,
    realizedPnlPercent: null,
    brokerRealizedPnl: null,
    ...over,
  } as RobinhoodExecutedTradeDto;
}

function peek(over: Partial<RobinhoodIndividualMarginPeekDto>): RobinhoodIndividualMarginPeekDto {
  return {
    id: 1,
    capturedAt: '2026-12-04T22:00:00Z',
    snapshotDate: '2026-12-04',
    captureKind: 'CLOSE',
    cashBalance: -1000,
    equityMarketValue: 10000,
    portfolioValue: 9000,
    marginDebit: 1000,
    borrowPercent: 10,
    maintenanceRequirement: 4000,
    maintenanceSource: 'ESTIMATED',
    bufferAmount: 5000,
    bufferPercent: 55.6,
    riskStatus: 'LOW',
    riskLabel: 'Low risk',
    ...over,
  } as RobinhoodIndividualMarginPeekDto;
}

describe('ReportsFinanceRobinhoodExecutedTradesComponent day summary', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('keeps shares and options apart and adds them up together', () => {
    const c = make();
    const s = c.pnlSummary([
      trade({ symbol: 'NBIS', side: 'sell', notional: 500, brokerRealizedPnl: 50 }),
      trade({ symbol: 'NBIS', side: 'buy', notional: 200 }),
      trade({ symbol: 'MU 12/18/2026 Call $800', side: 'sell', notional: 1000, brokerRealizedPnl: -30 }),
      trade({ symbol: 'MU 12/18/2026 Call $800', side: 'buy', notional: 400 }),
    ]);
    expect(s.stocks).toEqual({ fills: 2, bought: 200, sold: 500, gains: 50, losses: 0, net: 50 });
    expect(s.options).toEqual({ fills: 2, bought: 400, sold: 1000, gains: 0, losses: 30, net: -30 });
    expect(s.all.fills).toBe(4);
    expect(s.all.bought).toBe(600);
    expect(s.all.sold).toBe(1500);
    expect(s.net).toBe(20);
  });

  it('opens the Margin tab from the trades margin panel', () => {
    const c = make();
    c.journalNav.analyticsTabIndex.set(3);
    c.journalNav.openMarginWatch();
    expect(c.journalNav.analyticsTabIndex()).toBe(9);
  });

  it('colours margin by how close the buffer is to a call', () => {
    const c = make();
    expect(c.marginTone(peek({ riskStatus: 'LOW' }))).toBe('low');
    expect(c.marginTone(peek({ riskStatus: 'ELEVATED' }))).toBe('elevated');
    expect(c.marginTone(peek({ riskStatus: 'HIGH' }))).toBe('high');
    expect(c.marginTone(peek({ riskStatus: 'NEAR_CALL' }))).toBe('near');
    expect(c.marginTone(peek({ riskStatus: 'CALL' }))).toBe('call');
  });

  it('warns with the dollar buffer only when a call is near, and skips other accounts', () => {
    const c = make();
    (c as unknown as { marginByDay: Map<string, RobinhoodIndividualMarginPeekDto> }).marginByDay = new Map([
      ['2026-12-04', peek({ riskStatus: 'NEAR_CALL', bufferAmount: 2500, bufferPercent: 4.2 })],
      ['2026-12-03', peek({})],
    ]);
    const near = c.marginFor('2026-12-04');
    expect(near?.tone).toBe('near');
    expect(near?.warning).toContain('$2,500');
    expect(near?.estimated).toBeTrue();
    expect(c.marginFor('2026-12-03')?.warning).toBeNull();
    expect(c.marginFor('2026-11-01')).toBeNull();
    c.accountFilter = '9999';
    expect(c.marginFor('2026-12-04')).toBeNull();
  });
});
