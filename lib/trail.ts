/**
 * How many detail screens (movie, show, season, actor) are open on top of the
 * tab you started from. The topbar's X uses it to leave them all at once.
 *
 * The number lives in each history entry, so it stays right after going back,
 * going forward or reloading.
 */
export interface Trail {
  path: string;
  /** 0 on a tab, 1 on the first detail screen, and so on. */
  depth: number;
  /** False when the app was opened straight on a detail screen (no tab below). */
  hasRoot: boolean;
}

const KEY = "watchlistTrail";
const TAB_PATHS = ["/", "/search", "/library", "/profile"];

let current: Trail | null = null;
const listeners = new Set<() => void>();

/** Call when the visible screen changes, before the browser paints it. */
export function recordScreen(path: string) {
  const saved = window.history.state?.[KEY] as Trail | undefined;
  let next: Trail;
  if (TAB_PATHS.includes(path)) {
    next = { path, depth: 0, hasRoot: true };
  } else if (saved?.path === path) {
    next = saved;
  } else if (current?.path === path) {
    // Same screen, only its ?filters changed.
    next = current;
  } else {
    next = {
      path,
      depth: (current?.depth ?? 0) + 1,
      hasRoot: current?.hasRoot ?? false,
    };
  }
  // Keep what Next stores in the entry: it needs it to handle back/forward.
  window.history.replaceState({ ...window.history.state, [KEY]: next }, "");
  current = next;
  listeners.forEach((notify) => notify());
}

export function subscribeTrail(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

export const getTrail = () => current;
export const getServerTrail = () => null;
