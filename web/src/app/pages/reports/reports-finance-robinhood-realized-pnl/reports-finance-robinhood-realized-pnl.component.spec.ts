import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { swrCacheInterceptor } from '../../../interceptors/swr-cache.interceptor';
import { AuthService } from '../../../services/auth.service';
import { SwrHttpCacheService } from '../../../services/swr-http-cache.service';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RobinhoodBrokerCloseDto, RobinhoodExecutedTradesDto } from '../../../models/finance.models';
import { ReportsFinanceRobinhoodRealizedPnlComponent } from './reports-finance-robinhood-realized-pnl.component';
import {
  ALL_ACCOUNTS,
  calendarDays,
  combineAccounts,
  displaySymbol,
  dayBars,
  monthBars,
  pnlDay,
  rangeBars,
  shiftMonthDay,
  spanRange,
  summarize,
  toRow,
} from './reports-finance-robinhood-realized-pnl.component';

function close(over: Partial<RobinhoodBrokerCloseDto>): RobinhoodBrokerCloseDto {
  return {
    executedAt: '2026-12-21T09:47:18Z',
    accountSuffix: '3370',
    accountLabel: 'Individual',
    symbol: 'MRNA',
    side: 'sell',
    quantity: 200,
    realizedPnl: 250,
    matched: true,
    price: 243.65,
    assetType: 'stock',
    fillSymbol: 'MRNA',
    orderType: 'limit',
    ...over,
  };
}

describe('Realized P&L rows', () => {
  it('derives opening cost, closing proceeds and percent the way Robinhood shows them', () => {
    const row = toRow(close({}), 0);
    expect(row.closed).toBe(48730);
    expect(row.opened).toBe(-48480);
    expect(row.percent!).toBeCloseTo(0.52, 2);
    expect(row.type).toBe('Limit');
  });

  it('uses the per-contract price for options and labels the contract', () => {
    const row = toRow(
      close({
        symbol: 'MRNA',
        quantity: 4,
        price: 6300,
        realizedPnl: 600,
        assetType: 'option',
        fillSymbol: 'MRNA $270 CALL 2027-04-16',
      }),
      0,
    );
    expect(row.symbol).toBe('MRNA $270 Call 4/16/27');
    expect(row.closed).toBe(25200);
    expect(row.opened).toBe(-24600);
    expect(row.percent!).toBeCloseTo(2.44, 2);
  });

  it('treats an expired option as closed for nothing', () => {
    const row = toRow(close({ side: '', price: 0, quantity: 9, realizedPnl: -9450, assetType: 'option', fillSymbol: null }), 0);
    expect(row.side).toBe('Expired');
    expect(row.closed).toBe(0);
    expect(row.opened).toBe(-9450);
    expect(displaySymbol(close({ fillSymbol: null }), true)).toBe('MRNA option');
  });
});

describe('Realized P&L summary', () => {
  it('counts break-even as a win and divides gains by losses', () => {
    const rows = [
      toRow(close({ realizedPnl: 300 }), 0),
      toRow(close({ realizedPnl: 0 }), 1),
      toRow(close({ realizedPnl: -100 }), 2),
      toRow(close({ realizedPnl: -50 }), 3),
    ];
    const s = summarize(rows, 0.0078853355777021);
    expect(s.realized).toBe(150);
    expect(s.trades).toBe(4);
    expect(s.profitRate).toBe(50);
    expect(s.profitFactor).toBe(2);
    expect(s.avgPerTrade).toBe(37.5);
    expect(s.returnPct!).toBeCloseTo(0.7885, 4);
  });

  it('buckets closes by month', () => {
    const bars = monthBars(
      [
        toRow(close({ executedAt: '2026-12-10T18:00:00Z', realizedPnl: 100 }), 0),
        toRow(close({ executedAt: '2026-12-11T18:00:00Z', realizedPnl: -40 }), 1),
        toRow(close({ executedAt: '2026-02-11T18:00:00Z', realizedPnl: 3593 }), 2),
      ],
      2026,
    );
    expect(bars.length).toBe(12);
    expect(bars[11].value).toBe(60);
    expect(bars[11].trades).toBe(2);
    expect(bars[1].value).toBe(3593);
  });

  it('puts a late-evening Chicago close on the next Eastern day, the way Robinhood does', () => {
    // 11:57 PM CT on Dec 6 is 12:57 AM ET on Dec 7.
    expect(pnlDay(Date.parse('2026-12-07T05:57:09Z'))).toBe('2026-12-07');
    const bars = monthBars([toRow(close({ executedAt: '2026-12-07T05:57:09Z', realizedPnl: -1400 }), 0)], 2026);
    expect(bars[11].trades).toBe(1);
  });
});

describe('Realized P&L calendar', () => {
  it('fills December 2026 from Tuesday and totals each day with its return', () => {
    const rows = [
      toRow(close({ executedAt: '2026-12-01T15:00:00Z', realizedPnl: 1797.25, quantity: 100, price: 120 }), 0),
      toRow(close({ executedAt: '2026-12-23T17:40:16Z', realizedPnl: -3210, quantity: 3, price: 1320 }), 1),
    ];
    const cells = calendarDays(rows, 2026, 12);
    expect(cells.length % 7).toBe(0);
    // Dec 1 2026 is a Tuesday, so Sunday and Monday are blank.
    expect(cells[0].day).toBe(0);
    expect(cells[1].day).toBe(0);
    expect(cells[2].day).toBe(1);
    const dec1 = cells.find((c) => c.day === 1)!;
    expect(dec1.trades).toBe(1);
    expect(dec1.value).toBe(1797.25);
    // Opened for 12000 − 1797.25.
    expect(dec1.percent!).toBeCloseTo((1797.25 / (12000 - 1797.25)) * 100, 5);
    expect(cells.find((c) => c.day === 23)!.value).toBe(-3210);
    expect(cells.find((c) => c.day === 5)!.trades).toBe(0);
  });
});

function pull(closes: RobinhoodBrokerCloseDto[], windowTotal: number | null = null): RobinhoodExecutedTradesDto {
  return {
    year: 2026,
    note: null,
    accounts: [],
    tradedSymbols: [],
    trades: [],
    broker: {
      available: true,
      pulledAt: '2026-12-26T05:00:00Z',
      total: 0,
      closings: closes.length,
      reconciled: true,
      warnings: [],
      accounts: [
        {
          accountSuffix: '3370',
          accountLabel: 'Individual',
          windowTotal,
          windowRate: windowTotal == null ? null : -0.01,
          windowClosings: closes.length,
          reconciled: true,
        },
      ],
      closes,
    },
  };
}

function setup(): { page: ReportsFinanceRobinhoodRealizedPnlComponent; http: HttpTestingController; render: () => string } {
  TestBed.configureTestingModule({
    imports: [ReportsFinanceRobinhoodRealizedPnlComponent],
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  const fixture = TestBed.createComponent(ReportsFinanceRobinhoodRealizedPnlComponent);
  const page = fixture.componentInstance;
  fixture.detectChanges();
  const http = TestBed.inject(HttpTestingController);
  const render = () => {
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).textContent ?? '';
  };
  return { page, http, render };
}

const YEAR_CLOSES = [
  close({ executedAt: '2026-02-11T15:00:00Z', symbol: 'NVDA', fillSymbol: 'NVDA', realizedPnl: 3593 }),
  close({ executedAt: '2026-12-01T15:00:00Z', realizedPnl: 1797.25, quantity: 100, price: 120 }),
  close({
    executedAt: '2026-12-23T17:40:16Z',
    symbol: 'MRVL',
    fillSymbol: 'MRVL $170 CALL 2027-02-19',
    assetType: 'option',
    quantity: 3,
    price: 1320,
    realizedPnl: -3210,
  }),
];

describe('Realized P&L page', () => {
  beforeEach(() => {
    jasmine.clock().install();
    jasmine.clock().mockDate(new Date('2026-12-26T18:00:00Z'));
  });
  afterEach(() => jasmine.clock().uninstall());

  it('keeps the bar chart when a bar is clicked and lists only that month', () => {
    const { page, http, render } = setup();
    http.expectOne((r) => r.url.includes('/executed-trades') && r.params.get('year') === '2026').flush(pull(YEAR_CLOSES, 2180.25));
    expect(render()).toContain('$2,180.25');
    expect(page.rows().length).toBe(3);

    const dec = page.bars().find((b) => b.key === '2026-12')!;
    page.pickBar(dec);
    const text = render();
    expect(page.view()).toBe('chart');
    expect(page.calendar().length).toBe(0);
    expect(text).toContain('Showing December 2026 only');
    expect(page.rows().map((r) => r.symbol)).toEqual(['MRVL $170 Call 2/19/27', 'MRNA']);
    expect(page.stats().realized).toBe(-1412.75);

    page.pickBar(dec);
    render();
    expect(page.rows().length).toBe(3);
    http.verify();
  });

  it('opens the calendar on the picked month and lists only the clicked day', () => {
    const { page, http, render } = setup();
    http.expectOne((r) => r.url.includes('/executed-trades')).flush(pull(YEAR_CLOSES, 2180.25));
    page.pickBar(page.bars().find((b) => b.key === '2026-12')!);
    page.setView('calendar');
    const text = render();
    expect(page.calMonth()).toBe('2026-12');
    expect(text).toContain('Dec 2026');
    expect(text).toContain('+$1,797.25');
    expect(text).toContain('−$3,210.00');

    page.pickDay(page.calendar().find((c) => c.day === 1)!);
    render();
    expect(page.rows().length).toBe(1);
    expect(page.rows()[0].day).toBe('2026-12-01');

    page.shiftCalMonth(-1);
    render();
    expect(page.calMonth()).toBe('2026-11');
    expect(page.rows().length).toBe(0);
    http.verify();
  });

  it('Max pulls every year and charts them together', () => {
    const { page, http, render } = setup();
    http.expectOne((r) => r.params.get('year') === '2026').flush(pull(YEAR_CLOSES));
    page.setSpan('max');
    render();
    const older = http.match((r) => r.url.includes('/executed-trades'));
    expect(older.map((r) => r.request.params.get('year')).sort()).toEqual(['2024', '2025']);
    older
      .find((r) => r.request.params.get('year') === '2025')!
      .flush(pull([close({ executedAt: '2025-06-10T15:00:00Z', symbol: 'AAPL', fillSymbol: 'AAPL', realizedPnl: 100 })]));
    older.find((r) => r.request.params.get('year') === '2024')!.flush(pull([]));
    const text = render();
    expect(page.spanLabel()).toBe('Max');
    expect(page.rows().length).toBe(4);
    expect(page.bars()[0].key).toBe('2024-01');
    expect(page.bars().find((b) => b.key === '2025-06')!.value).toBe(100);
    expect(text).toContain('Max');
    http.verify();
  });

  it('filters by asset and outcome from the dropdowns', () => {
    const { page, http, render } = setup();
    http.expectOne((r) => r.url.includes('/executed-trades')).flush(pull(YEAR_CLOSES));
    page.setAsset('option');
    render();
    expect(page.rows().map((r) => r.symbol)).toEqual(['MRVL $170 Call 2/19/27']);
    page.setAsset('all');
    page.outcome.set('wins');
    render();
    expect(page.rows().length).toBe(2);
    expect(page.outcomeLabel()).toBe('Gains');
    http.verify();
  });

  it('1 month charts one bar per day and a bar lists only that day', () => {
    const { page, http, render } = setup();
    http.expectOne((r) => r.url.includes('/executed-trades')).flush(pull(YEAR_CLOSES, 2180.25));
    page.setSpan('1m');
    const text = render();
    expect(page.spanLabel()).toBe('1 month');
    expect(page.daily()).toBeTrue();
    expect(page.bars()[0].key).toBe('2026-11-26');
    expect(page.bars().length).toBe(31);
    expect(page.rows().length).toBe(2);
    expect(page.accountTotals()).toBeNull();
    expect(text).not.toContain('Matches Robinhood');

    page.pickBar(page.bars().find((b) => b.key === '2026-12-23')!);
    render();
    expect(page.view()).toBe('chart');
    expect(page.periodTitle()).toBe('Dec 23, 2026');
    expect(page.rows().map((r) => r.symbol)).toEqual(['MRVL $170 Call 2/19/27']);
    http.verify();
  });

  it('Refresh waits for Robinhood even when an earlier refresh was cached', () => {
    TestBed.configureTestingModule({
      imports: [ReportsFinanceRobinhoodRealizedPnlComponent],
      providers: [
        provideHttpClient(withInterceptors([swrCacheInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { username: 'rpl-tester' } },
      ],
    });
    const cache = TestBed.inject(SwrHttpCacheService);
    cache.invalidate('/executed-trades');
    const fixture = TestBed.createComponent(ReportsFinanceRobinhoodRealizedPnlComponent);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    const first = http.expectOne((r) => r.url.includes('/executed-trades'));
    const plain = first.request.urlWithParams;
    first.flush(pull(YEAR_CLOSES));
    cache.set(`${plain}&refresh=true`, pull(YEAR_CLOSES.slice(0, 1)));

    page.refresh();
    expect(page.loading()).toBeTrue();
    expect(page.rows().length).toBe(3);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Refreshing from Robinhood');

    const fresh = pull(YEAR_CLOSES.slice(0, 2));
    fresh.broker!.pulledAt = '2026-12-26T18:00:00Z';
    http.expectOne((r) => r.params.get('refresh') === 'true').flush(fresh);
    expect(page.loading()).toBeFalse();
    expect(page.rows().length).toBe(2);
    expect(page.pulledAt()).toBe('2026-12-26T18:00:00Z');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Updated');
    cache.invalidate('/executed-trades');
    http.verify();
  });

  it('All accounts combines every account and names each trade\'s account', () => {
    const { page, http, render } = setup();
    const roth = close({ accountSuffix: '2835', accountLabel: 'Roth IRA', symbol: 'SNDK', fillSymbol: 'SNDK', realizedPnl: 100 });
    const res = pull([close({}), roth], 250);
    res.broker!.accounts = [
      { accountSuffix: '3370', accountLabel: 'Individual', windowTotal: 250, windowRate: 0.1, windowClosings: 1, reconciled: true },
      { accountSuffix: '2835', accountLabel: 'Roth IRA', windowTotal: 100, windowRate: 0.04, windowClosings: 1, reconciled: true },
    ];
    http.expectOne((r) => r.url.includes('/executed-trades')).flush(res);
    expect(page.account()).toBe(ALL_ACCOUNTS);
    const text = render();
    expect(page.accountLabel()).toBe('All accounts');
    expect(page.rows().length).toBe(2);
    expect(page.stats().realized).toBe(350);
    expect(page.stats().returnPct!).toBeCloseTo(7, 6);
    expect(page.mismatch()).toBeNull();
    expect(text).toContain('Roth IRA ••••2835');
    expect(text).toContain('for all accounts ($350.00)');

    page.setAccount('3370');
    expect(page.rows().length).toBe(1);
    page.setAccount(ALL_ACCOUNTS);

    page.refresh();
    http.expectOne((r) => r.params.get('refresh') === 'true').flush(res);
    expect(page.account()).toBe(ALL_ACCOUNTS);
    http.verify();
  });

  it('leaves the combined rate out when an account\'s base cannot be worked out', () => {
    const combined = combineAccounts([
      { accountSuffix: '3370', accountLabel: 'Individual', windowTotal: 0, windowRate: 0, windowClosings: 2, reconciled: true },
    ])!;
    expect(combined.windowTotal).toBe(0);
    expect(combined.windowRate).toBeNull();
  });

  it('Start and End switch to a custom period', () => {
    const { page, http, render } = setup();
    http.expectOne((r) => r.url.includes('/executed-trades')).flush(pull(YEAR_CLOSES));
    page.setRangeEdge('start', '2026-02-01');
    page.setRangeEdge('end', '2026-02-28');
    render();
    expect(page.span()).toBe('custom');
    expect(page.spanLabel()).toBe('2/1/26 – 2/28/26');
    expect(page.rows().map((r) => r.symbol)).toEqual(['NVDA']);

    page.setSpan('ytd');
    render();
    expect(page.rangeStart()).toBe('');
    expect(page.rows().length).toBe(3);
    http.verify();
  });
});

describe('Realized P&L periods', () => {
  it('counts each preset back from today', () => {
    const today = '2026-12-26';
    expect(spanRange('1w', today)).toEqual({ from: '2026-12-19', to: today });
    expect(spanRange('1m', today)).toEqual({ from: '2026-11-26', to: today });
    expect(spanRange('3m', today)).toEqual({ from: '2026-09-26', to: today });
    expect(spanRange('ytd', today)).toEqual({ from: '2026-01-01', to: today });
    expect(spanRange('max', today)).toEqual({ from: '2024-01-01', to: today });
    expect(spanRange('custom', today, '2025-03-01', '')).toEqual({ from: '2025-03-01', to: today });
    expect(spanRange('custom', today, '2025-05-01', '2025-03-01')).toEqual({ from: '2025-03-01', to: '2025-05-01' });
  });

  it('keeps month shifts inside the target month', () => {
    expect(shiftMonthDay('2026-03-31', -1)).toBe('2026-02-28');
    expect(shiftMonthDay('2026-01-15', -3)).toBe('2025-10-15');
  });

  it('builds day bars across a month end', () => {
    const bars = dayBars([], '2026-11-29', '2026-12-02');
    expect(bars.map((b) => b.label)).toEqual(['Nov 29', 'Nov 30', 'Dec 1', 'Dec 2']);
  });
});

describe('Realized P&L range bars', () => {
  it('spans years month by month', () => {
    const bars = rangeBars([], '2024-11', '2025-02');
    expect(bars.map((b) => b.key)).toEqual(['2024-11', '2024-12', '2025-01', '2025-02']);
    expect(bars[1].label).toBe('Dec 24');
  });
});
