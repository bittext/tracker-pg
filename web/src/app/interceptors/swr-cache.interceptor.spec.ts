import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../services/auth.service';
import { SWR_STORAGE_PREFIX, SwrHttpCacheService } from '../services/swr-http-cache.service';
import { swrCacheInterceptor } from './swr-cache.interceptor';

const URL = '/api/finance/robinhood/executed-trades';
const PLAIN = `${URL}?year=2026`;
const REFRESH = `${PLAIN}&refresh=true`;

describe('swrCacheInterceptor', () => {
  let http: HttpClient;
  let ctrl: HttpTestingController;
  let cache: SwrHttpCacheService;

  const clear = () =>
    Object.keys(localStorage)
      .filter((k) => k.startsWith(SWR_STORAGE_PREFIX))
      .forEach((k) => localStorage.removeItem(k));

  beforeEach(() => {
    clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([swrCacheInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { username: 'tester' } },
      ],
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
    cache = TestBed.inject(SwrHttpCacheService);
  });

  afterEach(() => {
    ctrl.verify();
    clear();
  });

  const get = (refresh: boolean, seen: unknown[], errors: unknown[] = []) =>
    http
      .get(URL, { params: refresh ? { year: '2026', refresh: 'true' } : { year: '2026' } })
      .subscribe({ next: (v) => seen.push(v), error: (e) => errors.push(e) });

  it('serves the cached copy first and then the live one', () => {
    cache.set(PLAIN, { v: 1 });
    const seen: unknown[] = [];
    get(false, seen);
    expect(seen).toEqual([{ v: 1 }]);
    ctrl.expectOne(PLAIN).flush({ v: 2 });
    expect(seen).toEqual([{ v: 1 }, { v: 2 }]);
  });

  it('waits for the live answer on refresh and stores it for the next plain load', () => {
    cache.set(PLAIN, { v: 1 });
    cache.set(REFRESH, { v: 0 });
    const seen: unknown[] = [];
    get(true, seen);
    expect(seen).toEqual([]);
    ctrl.expectOne(REFRESH).flush({ v: 3 });
    expect(seen).toEqual([{ v: 3 }]);
    expect(cache.get(PLAIN)).toEqual({ v: 3 });
  });

  it('reports a failed refresh', () => {
    cache.set(PLAIN, { v: 1 });
    cache.set(REFRESH, { v: 1 });
    const seen: unknown[] = [];
    const errors: unknown[] = [];
    get(true, seen, errors);
    ctrl.expectOne(REFRESH).flush('down', { status: 502, statusText: 'Bad Gateway' });
    expect(seen).toEqual([]);
    expect(errors.length).toBe(1);
  });

  it('drops an older plain answer that lands after a refresh', () => {
    cache.set(PLAIN, { v: 1 });
    const plain: unknown[] = [];
    get(false, plain);
    const plainReq = ctrl.expectOne(PLAIN);
    get(true, []);
    ctrl.expectOne(REFRESH).flush({ v: 3 });
    plainReq.flush({ v: 2 });
    expect(plain).toEqual([{ v: 1 }]);
    expect(cache.get(PLAIN)).toEqual({ v: 3 });
  });

  it('hands a first-time load the refreshed data when a refresh finished first', () => {
    const plain: unknown[] = [];
    get(false, plain);
    const plainReq = ctrl.expectOne(PLAIN);
    get(true, []);
    ctrl.expectOne(REFRESH).flush({ v: 3 });
    plainReq.flush({ v: 2 });
    expect(plain).toEqual([{ v: 3 }]);
    expect(cache.get(PLAIN)).toEqual({ v: 3 });
  });
});
