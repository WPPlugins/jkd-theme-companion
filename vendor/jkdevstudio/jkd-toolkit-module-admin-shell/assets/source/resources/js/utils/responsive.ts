import type { Breakpoint, ResponsiveValue } from '@packages/module-theme-options/resources/js/useThemeOptions';

/** Always present on a responsive control. */
export const CORE_BREAKPOINTS: Breakpoint[] = ['desktop', 'tablet', 'mobile'];

/** Every known breakpoint, in cascade order (widest first). */
export const ALL_BREAKPOINTS: Breakpoint[] = ['desktop', 'laptop', 'tablet', 'tablet_portrait', 'mobile'];

/**
 * The breakpoints a control authors, in cascade order. A control that named no
 * extras gets the core three, so callers iterate one list either way.
 */
export function controlBreakpoints(control: { breakpoints?: Breakpoint[] }): Breakpoint[] {
  const declared = control.breakpoints;
  if (!declared || declared.length === 0) return CORE_BREAKPOINTS;
  return ALL_BREAKPOINTS.filter((bp) => declared.includes(bp));
}

/**
 * Returns true when the value already follows the per-breakpoint shape.
 */
export function isResponsiveValue<T = unknown>(value: unknown): value is ResponsiveValue<T> {
  if (value === null || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return ALL_BREAKPOINTS.some((bp) => Object.prototype.hasOwnProperty.call(v, bp));
}

/**
 * Normalize a control default into per-breakpoint defaults. A scalar default
 * lands on desktop only (the rest undefined -> they inherit the resolved
 * desktop). A responsive-shaped map is passed through key-by-key. Mirrors the
 * PHP `ResponsiveDefaults` helper.
 */
function normalizeDefault<T>(fallback: unknown): ResponsiveValue<T> {
  if (isResponsiveValue<T>(fallback)) {
    return fallback;
  }
  return { desktop: fallback as T };
}

/**
 * Resolve a (possibly partial / scalar / undefined) stored value into a full
 * per-breakpoint map, applying per-breakpoint defaults with inheritance: a
 * stored breakpoint wins, else the breakpoint's default, else the next wider
 * breakpoint's resolved value.
 *
 * Exported so callers can compare a stored responsive value against its default
 * on equal footing - both sides land in the same canonical map.
 */
export function resolveResponsive<T>(
  value: unknown,
  fallback: unknown,
  breakpoints: Breakpoint[] = CORE_BREAKPOINTS
): ResponsiveValue<T> {
  const d = normalizeDefault<T>(fallback);

  // Scalar/legacy stored value applies identically to every breakpoint.
  const scalar = !isResponsiveValue<T>(value) && value !== undefined && value !== null;
  const stored = isResponsiveValue<T>(value) ? value : {};

  const resolved: ResponsiveValue<T> = {};
  let wider: T | undefined;

  breakpoints.forEach((bp) => {
    const current = scalar ? (value as T) : (stored[bp] ?? d[bp] ?? wider);
    resolved[bp] = current as T;
    wider = current;
  });

  return resolved;
}

/**
 * Returns the value at the given breakpoint, applying per-breakpoint defaults
 * with inheritance from the next wider breakpoint. The default may be a scalar
 * (same for all) or a per-breakpoint map.
 *
 * Accepts scalar legacy values and gracefully treats them as identical for all breakpoints.
 */
export function getResponsiveValue<T = unknown>(
  value: unknown,
  breakpoint: Breakpoint,
  fallback: T,
  breakpoints: Breakpoint[] = CORE_BREAKPOINTS
): T {
  return resolveResponsive<T>(value, fallback, breakpoints)[breakpoint] as T;
}

/**
 * Immutably updates a responsive value at the given breakpoint.
 *
 * Writes ONLY that leg (the widest is always kept). Every other unset leg stays
 * unset and keeps following the next wider one, so a first Desktop edit carries
 * to Tablet / Mobile until they are changed by hand. A scalar input becomes the
 * widest leg.
 */
export function setResponsiveValue<T = unknown>(
  current: unknown,
  breakpoint: Breakpoint,
  next: T,
  fallback: T,
  breakpoints: Breakpoint[] = CORE_BREAKPOINTS
): ResponsiveValue<T> {
  const first = breakpoints[0];
  const stored: ResponsiveValue<T> = isResponsiveValue<T>(current)
    ? current
    : current === undefined || current === null
      ? {}
      : { [first]: current as T };
  const widest = resolveResponsive<T>(current, fallback, breakpoints)[first];
  return { [first]: widest, ...stored, [breakpoint]: next };
}
