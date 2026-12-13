import { ReloadDeps, isChunkLoadError, reloadForNewBuild } from './chunk-reload';

describe('chunk reload', () => {
  it('recognises the errors browsers give for a missing lazy file', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://x/chunk-ABC.js'))).toBeTrue();
    expect(isChunkLoadError(new Error('error loading dynamically imported module'))).toBeTrue();
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBeTrue();
    expect(isChunkLoadError({ name: 'ChunkLoadError', message: 'Loading chunk 7 failed' })).toBeTrue();
  });

  it('ignores ordinary errors', () => {
    expect(isChunkLoadError(new Error('Cannot read properties of undefined'))).toBeFalse();
    expect(isChunkLoadError(null)).toBeFalse();
    expect(isChunkLoadError(undefined)).toBeFalse();
  });

  function deps(initial: string | null, now: number): { d: ReloadDeps; assigned: string[]; store: Map<string, string> } {
    const store = new Map<string, string>();
    if (initial !== null) {
      store.set('tracker.chunk.reload', initial);
    }
    const assigned: string[] = [];
    return {
      store,
      assigned,
      d: {
        storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
        now: () => now,
        assign: (u) => void assigned.push(u),
      },
    };
  }

  it('reloads onto the page that was asked for', () => {
    const t = deps(null, 100_000);
    expect(reloadForNewBuild('/markets/lessons/report/x', t.d)).toBeTrue();
    expect(t.assigned).toEqual(['/markets/lessons/report/x']);
    expect(t.store.get('tracker.chunk.reload')).toBe('100000');
  });

  it('does not reload twice in a row', () => {
    const t = deps('90000', 100_000);
    expect(reloadForNewBuild('/a', t.d)).toBeFalse();
    expect(t.assigned).toEqual([]);
  });

  it('reloads again once the guard window has passed', () => {
    const t = deps('1000', 100_000);
    expect(reloadForNewBuild('/a', t.d)).toBeTrue();
    expect(t.assigned).toEqual(['/a']);
  });
});
