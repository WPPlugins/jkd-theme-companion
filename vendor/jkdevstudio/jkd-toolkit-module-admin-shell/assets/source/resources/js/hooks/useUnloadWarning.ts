import { useEffect } from 'react';

/**
 * Warn before the tab is closed or reloaded while `when` is true.
 *
 * Modern browsers ignore any custom message and show their own generic
 * "leave site?" prompt, so we only need to set `returnValue`. The listener is
 * attached only while `when` holds, so a clean page never arms the prompt.
 */
export function useUnloadWarning(when: boolean): void {
  useEffect(() => {
    if (!when) return;

    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [when]);
}
