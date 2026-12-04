import { useEffect, useRef } from 'react';

/**
 * Calls `fn` every `intervalMs` while the page is visible, so another person's action
 * (a worker approving, a school asking) shows up without a manual refresh. `fn` must
 * swallow its own errors: a failed background refresh keeps what is on screen.
 */
export function usePoll(fn: () => void | Promise<void>, intervalMs: number, enabled = true): void {
  const latest = useRef(fn);
  latest.current = fn;

  useEffect(() => {
    if (!enabled) return undefined;
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'hidden') void latest.current();
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs, enabled]);
}

/** How often the school's request list and the worker's inbox refresh on their own. */
export const POLL_INTERVAL_MS = 4000;
