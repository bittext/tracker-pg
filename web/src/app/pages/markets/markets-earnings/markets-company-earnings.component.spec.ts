import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { MarketsCompanyEarningsComponent } from './markets-company-earnings.component';
import { ALL_COMPANY_EARNINGS } from './company-earnings-all';
import { findProfile } from './company-profiles.data';
import { MarketsEarningsComponent } from './markets-earnings.component';

function render(symbol: string): HTMLElement {
  TestBed.configureTestingModule({
    imports: [MarketsCompanyEarningsComponent],
    providers: [provideRouter([]), { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ symbol }) }, paramMap: { subscribe: () => ({ unsubscribe: () => undefined }) } } }],
  });
  const f = TestBed.createComponent(MarketsCompanyEarningsComponent);
  f.detectChanges();
  return f.nativeElement as HTMLElement;
}

describe('MarketsCompanyEarningsComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('shows the outlook section for a company with history', () => {
    const el = render('mu');
    expect(el.textContent).toContain('Outlook and projections');
    expect(el.textContent).toContain('Next report');
    expect(el.textContent).toContain('Q1 FY27');
    expect(el.querySelector('svg.ce__chart')).not.toBeNull();
  });

  it('shows what the company does with facts and open source links', () => {
    const el = render('mu');
    expect(el.textContent).toContain('About Micron');
    expect(el.textContent).toContain('Sanjay Mehrotra');
    const hrefs = Array.from(el.querySelectorAll('a.ce__link')).map((a) => a.getAttribute('href') ?? '');
    expect(hrefs.some((h) => h.startsWith('https://en.wikipedia.org/wiki/'))).toBeTrue();
    expect(hrefs.some((h) => h.includes('sec.gov') && h.includes('CIK=MU'))).toBeTrue();
    expect(el.querySelector('a.ce__link')?.getAttribute('rel')).toContain('noopener');
  });

  it('has a profile for every company on the page', () => {
    for (const c of ALL_COMPANY_EARNINGS) {
      const p = findProfile(c.slug);
      expect(p).withContext(c.slug).toBeDefined();
      expect(p!.links.length).toBeGreaterThan(0);
      expect(p!.makes.length).toBeGreaterThan(0);
    }
  });

  it('renders a company with no reported financials without charts or tables', () => {
    const el = render('ant');
    expect(el.textContent).toContain('Anthropic');
    expect(el.textContent).toContain('Outlook and projections');
    expect(el.querySelector('svg.ce__chart')).toBeNull();
    expect(el.textContent).not.toContain('Quarter by quarter');
  });
});

describe('MarketsEarningsComponent', () => {
  it('lists every company, including ones without quarters', () => {
    TestBed.configureTestingModule({ imports: [MarketsEarningsComponent], providers: [provideRouter([])] });
    const f = TestBed.createComponent(MarketsEarningsComponent);
    f.detectChanges();
    const text = (f.nativeElement as HTMLElement).textContent ?? '';
    for (const s of ['MU', 'LRCX', 'AMZN', 'SPCX', 'LLY', 'META', 'TSLA', 'ANT', 'AAPL']) {
      expect(text).toContain(s);
    }
  });
});
