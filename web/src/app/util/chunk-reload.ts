/**
 * After a deploy the hashed lazy-loaded files change. A tab (an iPad tab can stay open for days) that still runs the old
 * app asks for a file that no longer exists, the import fails, and the link the user tapped silently does nothing.
 * The fix is one full reload, which fetches the new index.html and the new file names.
 */

const MESSAGES = [
  'failed to fetch dynamically imported module',
  'error loading dynamically imported module',
  'importing a module script failed',
  'chunkloaderror',
  'loading chunk',
  'loading css chunk',
];

const FLAG_KEY = 'tracker.chunk.reload';
/** A second failure inside this window means the new build is broken too, so do not loop. */
const LOOP_GUARD_MS = 30_000;

export function isChunkLoadError(error: unknown): boolean {
  const text = [
    typeof error === 'string' ? error : '',
    (error as { message?: unknown } | null)?.message,
    (error as { name?: unknown } | null)?.name,
  ]
    .map((v) => (typeof v === 'string' ? v : ''))
    .join(' ')
    .toLowerCase();
  return MESSAGES.some((m) => text.includes(m));
}

export interface ReloadDeps {
  storage: Pick<Storage, 'getItem' | 'setItem'>;
  now: () => number;
  assign: (url: string) => void;
}

/** Reloads onto `url` once. Returns false when it already did so a moment ago. */
export function reloadForNewBuild(url: string, deps: ReloadDeps): boolean {
  try {
    const last = Number(deps.storage.getItem(FLAG_KEY));
    if (Number.isFinite(last) && last > 0 && deps.now() - last < LOOP_GUARD_MS) {
      return false;
    }
    deps.storage.setItem(FLAG_KEY, String(deps.now()));
  } catch {
    /* storage blocked: reload anyway, once per navigation */
  }
  deps.assign(url);
  return true;
}

export function browserReloadDeps(): ReloadDeps {
  return {
    storage: sessionStorage,
    now: () => Date.now(),
    assign: (url) => window.location.assign(url),
  };
}
