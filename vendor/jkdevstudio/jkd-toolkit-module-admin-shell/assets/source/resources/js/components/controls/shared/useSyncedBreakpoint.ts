import { createContext, useContext, useEffect, useState } from 'react';
import type { Breakpoint } from '@packages/module-theme-options/resources/js/useThemeOptions';

/**
 * The breakpoint last picked inside one Theme Options group. `n` bumps on every
 * pick, so picking the same breakpoint again still re-syncs a control that was
 * moved away from it on its own.
 */
export interface BreakpointSync {
  pick: { bp: Breakpoint; n: number } | null;
  setPick: (bp: Breakpoint) => void;
}

export const BreakpointSyncContext = createContext<BreakpointSync | null>(null);

/**
 * Per-control breakpoint state that follows the group's last pick. A control
 * that does not author the picked breakpoint keeps whatever it shows. Outside a
 * provider (Customizer, blocks) it is plain local state.
 */
export function useSyncedBreakpoint(breakpoints: Breakpoint[]) {
  const sync = useContext(BreakpointSyncContext);
  const [breakpoint, setBreakpoint] = useState<Breakpoint>(
    sync?.pick && breakpoints.includes(sync.pick.bp) ? sync.pick.bp : breakpoints[0],
  );

  useEffect(() => {
    if (sync?.pick && breakpoints.includes(sync.pick.bp)) setBreakpoint(sync.pick.bp);
    // Re-sync on a new pick only; the breakpoint list is stable per control.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sync?.pick]);

  const choose = (bp: Breakpoint) => {
    setBreakpoint(bp);
    sync?.setPick(bp);
  };

  return [breakpoint, choose] as const;
}
