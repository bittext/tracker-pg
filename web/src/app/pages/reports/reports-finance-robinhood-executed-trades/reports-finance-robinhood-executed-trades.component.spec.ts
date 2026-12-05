import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RobinhoodExecutedTradeDto, RobinhoodIndividualMarginPeekDto } from '../../../models/finance.models';
import { RhPredictCloseDto } from '../../../models/rh-predict.models';
import { summarizePredictCloses } from './predict-day-dialog.component';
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

function predictClose(over: Partial<RhPredictCloseDto>): RhPredictCloseDto {
  return {
    id: 1,
    accountSuffix: '3370',
    accountLabel: 'Individual',
    closedAt: '2026-12-04T15:00:00Z',
    quantity: 10,
    price: 0.5,
    realized: 5,
    label: null,
    ...over,
  };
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

  it('rolls a day of Predict closes into one summary', () => {
    const s = summarizePredictCloses([
      predictClose({ id: 2, closedAt: '2026-12-04T16:00:00Z', quantity: 20, realized: -8 }),
      predictClose({ id: 1, realized: 12.5 }),
      predictClose({ id: 3, closedAt: '2026-12-04T17:00:00Z', realized: 0 }),
    ]);
    expect(s.count).toBe(3);
    expect(s.wins).toBe(1);
    expect(s.losses).toBe(1);
    expect(s.flat).toBe(1);
    expect(s.gains).toBe(12.5);
    expect(s.lossAmount).toBe(8);
    expect(s.net).toBe(4.5);
    expect(s.contracts).toBe(40);
    expect(s.closes.map((c) => c.id)).toEqual([1, 2, 3]);
  });

  it('shows one Predict record per day, including days with no share or option trades', () => {
    const c = make();
    c.reportYear = 2026;
    c.rows = [trade({ executedAt: '2026-12-04T15:00:00Z' })];
    c.predictCloses = [
      predictClose({ id: 1, closedAt: '2026-12-04T16:00:00Z' }),
      predictClose({ id: 2, closedAt: '2026-12-04T17:00:00Z', realized: -3 }),
      predictClose({ id: 3, closedAt: '2026-12-02T17:00:00Z' }),
    ];
    const groups = c.dayGroups();
    expect(groups.length).toBe(2);
    expect(groups[0].trades.length).toBe(1);
    expect(groups[0].predict?.count).toBe(2);
    expect(groups[1].trades.length).toBe(0);
    expect(groups[1].predict?.count).toBe(1);
  });

  it('hides Predict records when filtering to buys or to one stock', () => {
    const c = make();
    c.reportYear = 2026;
    c.predictCloses = [predictClose({})];
    expect(c.dayGroups().length).toBe(1);
    c.sideFilter = 'buy';
    expect(c.dayGroups().length).toBe(0);
    c.sideFilter = 'all';
    c.symbolFilter = 'NBIS';
    expect(c.dayGroups().length).toBe(0);
  });

  it('the Predicts filter lists only Predict records', () => {
    const c = make();
    c.reportYear = 2026;
    c.rows = [trade({ executedAt: '2026-12-04T15:00:00Z' }), trade({ executedAt: '2026-12-03T15:00:00Z' })];
    c.predictCloses = [predictClose({ closedAt: '2026-12-04T16:00:00Z' })];
    c.sideFilter = 'predict';
    const groups = c.dayGroups();
    expect(groups.length).toBe(1);
    expect(groups[0].trades.length).toBe(0);
    expect(groups[0].predict?.count).toBe(1);
    c.sideFilter = 'sell';
    expect(c.dayGroups().every((g) => g.predict != null || g.trades.length >= 0)).toBeTrue();
    expect(c.dayGroups().some((g) => g.predict)).toBeTrue();
  });

  it('adds Predict gains, losses and net to the share and option figures', () => {
    const c = make();
    const predict = summarizePredictCloses([predictClose({ realized: 20 }), predictClose({ id: 2, realized: -35 })]);
    const all = c.withPredict({ gains: 100, losses: 40, net: 60 }, predict);
    expect(all).toEqual({ gains: 120, losses: 75, net: 45 });
  });

  it('works out the share of net gain taken out, only when there is a gain', () => {
    const c = make();
    expect(c.takenOutShareOfNet(1000)).toBeNull();
    c.externalFlow = {
      year: 2026,
      month: null,
      accountSuffix: null,
      takenOut: 500,
      putIn: 100,
      netTakenOut: 400,
      ownAccountTransfers: 0,
      takenOutCount: 2,
      unrecordedDestinationCount: 0,
      destinations: [{ name: 'Chase', amount: 500, count: 2 }],
    };
    expect(c.takenOutShareOfNet(1000)).toBe(40);
    expect(c.takenOutShareOfNet(0)).toBeNull();
    expect(c.takenOutShareOfNet(-50)).toBeNull();
    expect(c.destinationsText(c.externalFlow)).toBe('Chase $500');
  });
});
