import { useCallback } from 'react';
import { __ } from '@wordpress/i18n';

/**
 * Client-side throttle for buttons that fire a request at Hub.
 *
 * Hub enforces its own server-side rate limits; this is a friendly UX guard so
 * impatient repeat-clicking on sync/verify buttons surfaces a native browser
 * alert instead of hammering the endpoint. It is intentionally NOT a security
 * control - only Hub-hitting actions should use it; purely-local buttons must not.
 *
 * Window: at most MAX_HITS actions per WINDOW_MS, keyed by action. State lives in
 * a module-scoped map so it survives component remounts within the session.
 */
const WINDOW_MS = 60_000;
const MAX_HITS = 3;

const hits = new Map<string, number[]>();

/**
 * Returns a `guard(key)` that records a click and returns whether the action may
 * proceed. On the 4th click inside the rolling 60s window it returns false and
 * shows a native alert.
 *
 *   const guard = useHubRateLimit();
 *   onClick={() => { if (!guard('license-verify')) return; actions.verify(); }}
 */
export function useHubRateLimit() {
  return useCallback((key: string): boolean => {
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);

    if (recent.length >= MAX_HITS) {
      hits.set(key, recent);
      window.alert(
        __(
          'Please wait a moment before trying again. Syncing this often will not make it any faster.',
          'jkd-toolkit',
        ),
      );
      return false;
    }

    recent.push(now);
    hits.set(key, recent);
    return true;
  }, []);
}
