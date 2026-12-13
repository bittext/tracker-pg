import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { MarketsLessonReportComponent } from './markets-lesson-report.component';

describe('MarketsLessonReportComponent', () => {
  function render(key: string): ComponentFixture<MarketsLessonReportComponent> {
    TestBed.configureTestingModule({
      imports: [MarketsLessonReportComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ key }) }, paramMap: { subscribe: () => ({ unsubscribe: () => undefined }) } } },
      ],
    });
    const fixture = TestBed.createComponent(MarketsLessonReportComponent);
    fixture.detectChanges();
    return fixture;
  }

  for (const key of ['individual-deep-dive', 'ytd-vs-realized', 'trading-review', 'margin-buying-power', 'account-fall-review', 'market-vs-holdings']) {
    it(`renders the ${key} review without errors`, () => {
      const el: HTMLElement = render(key).nativeElement;
      expect(el.textContent?.length ?? 0).toBeGreaterThan(200);
      expect(el.textContent).not.toContain('Review not found');
    });
  }

  it('shows the not-found page for an unknown key', () => {
    expect(render('nope').nativeElement.textContent).toContain('Review not found');
  });
});
