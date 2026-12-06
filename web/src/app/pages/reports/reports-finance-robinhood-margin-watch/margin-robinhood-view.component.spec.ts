import { TestBed } from '@angular/core/testing';
import { RobinhoodMarginHistoryDto } from '../../../models/finance.models';
import { MarginRobinhoodViewComponent } from './margin-robinhood-view.component';

function history(withReading: boolean): RobinhoodMarginHistoryDto {
  const lines = [
    { symbol: 'SNDK', kind: 'STOCK', quantity: 699, price: 98.35, value: 68746.65, ratioPercent: 30, ratioIsDefault: false, requirement: 20624 },
    { symbol: 'ANT', kind: 'STOCK', quantity: 1, price: 125.04, value: 125.04, ratioPercent: 100, ratioIsDefault: false, requirement: 125.04 },
  ];
  const point = (date: string, buffer: number) => ({
    capturedAt: `${date}T03:00:00Z`,
    snapshotDate: date,
    captureKind: 'SCHEDULED',
    portfolioValue: 30000,
    equityValue: 68871.69,
    marginUsed: 38996.88,
    maintenanceRequirement: 20749.04,
    bufferAmount: 9250.96,
    bufferPercent: buffer,
    riskStatus: 'LOW',
    riskLabel: 'Low risk',
    lines,
  });
  return {
    year: 2026,
    accountLabel: 'Individual a/c (...3370)',
    defaultStockRatioPercent: 30,
    defaultOptionRatioPercent: 100,
    ratios: [],
    readings: withReading
      ? [
          {
            id: 1,
            readAt: '2026-12-05T04:30:00Z',
            portfolioValue: 30724.81,
            maintenanceRequirement: 20961.54,
            bufferAmount: 11802.64,
            bufferPercent: 38.41,
            marginUsed: 38996.88,
            marginAvailable: 24.18,
            predictionsValue: -1272.58,
            buyingPower: 34177.31,
            cashBuyingPower: 8544.33,
            cashBalance: -40215.82,
            totalMarketValue: null,
            note: null,
          },
        ]
      : [],
    points: [point('2026-12-03', 30.8), point('2026-12-04', 30.8)],
    notes: [],
    utilization: [],
  };
}

function render(h: RobinhoodMarginHistoryDto): HTMLElement {
  TestBed.configureTestingModule({ imports: [MarginRobinhoodViewComponent] });
  const f = TestBed.createComponent(MarginRobinhoodViewComponent);
  f.componentRef.setInput('history', h);
  f.detectChanges();
  return f.nativeElement as HTMLElement;
}

describe('MarginRobinhoodViewComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  it("shows Robinhood's own numbers, the positions table and both charts", () => {
    const el = render(history(true));
    const text = el.textContent ?? '';
    expect(text).toContain('38.41%');
    expect(text).toContain('$30,724.81');
    expect(text).toContain('$20,961.54');
    expect(text).toContain('$11,802.64');
    expect(text).toContain('$24.18');
    expect(text).toContain('SNDK');
    expect(text).toContain('30%');
    expect(text).toContain('Where the');
    expect(text).toContain('$38,996.88');
    expect(el.querySelector('.rv__spent')).not.toBeNull();
    expect(el.querySelectorAll('svg.rv__svg').length).toBe(2);
    expect(el.querySelector('.rv__buffer--good')).not.toBeNull();
  });

  it('falls back to the app estimate when there is no reading', () => {
    const el = render(history(false));
    expect(el.textContent).toContain('No Robinhood reading saved yet');
    expect(el.textContent).toContain('30.80%');
  });
});
