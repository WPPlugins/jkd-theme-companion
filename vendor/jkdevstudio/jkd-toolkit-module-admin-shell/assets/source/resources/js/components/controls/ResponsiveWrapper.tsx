import type { ReactNode } from 'react';
import type { Breakpoint, ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';
import {
  getResponsiveValue,
  setResponsiveValue,
  controlBreakpoints,
} from '../../utils/responsive';
import { BreakpointPicker } from './shared/BreakpointPicker';
import { useSyncedBreakpoint } from './shared/useSyncedBreakpoint';

interface ResponsiveWrapperProps {
  control: ControlDef;
  value: unknown;
  onChange: (value: unknown) => void;
  /**
   * Render-prop receives the value scoped to the active breakpoint and an onChange
   * handler that writes back the whole per-breakpoint object.
   */
  children: (
    bpValue: unknown,
    bpOnChange: (next: unknown) => void,
    breakpoint: Breakpoint,
  ) => ReactNode;
}

/**
 * Wraps a control with a BreakpointPicker header and slices its value to the active
 * breakpoint. The wrapper writes the full responsive object back via onChange so
 * Storage's ResponsiveSanitizer can persist every breakpoint.
 */
export function ResponsiveWrapper({ control, value, onChange, children }: ResponsiveWrapperProps) {
  const breakpoints = controlBreakpoints(control);
  const [breakpoint, setBreakpoint] = useSyncedBreakpoint(breakpoints);

  const fallback = control.default;
  const bpValue = getResponsiveValue(value, breakpoint, fallback, breakpoints);

  const bpOnChange = (next: unknown) =>
    onChange(setResponsiveValue(value, breakpoint, next, fallback, breakpoints));

  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-end">
        <BreakpointPicker active={breakpoint} onChange={setBreakpoint} breakpoints={breakpoints} />
      </div>
      {children(bpValue, bpOnChange, breakpoint)}
    </div>
  );
}
