import { describe, it, expect } from 'vitest';
import type { Breakpoint } from '@packages/module-theme-options/resources/js/useThemeOptions';
import {
  isResponsiveValue,
  getResponsiveValue,
  setResponsiveValue,
  resolveResponsive,
  controlBreakpoints,
} from './responsive';

// Parity tests for the TS responsive helpers, mirroring the PHP
// ResponsiveDefaults inheritance (mobile <- tablet <- desktop <- default).

describe('isResponsiveValue', () => {
  it('detects the { desktop, tablet, mobile } shape', () => {
    expect(isResponsiveValue({ desktop: 1 })).toBe(true);
    expect(isResponsiveValue({ tablet: 1 })).toBe(true);
    expect(isResponsiveValue({ mobile: 1 })).toBe(true);
    expect(isResponsiveValue(16)).toBe(false);
    expect(isResponsiveValue(null)).toBe(false);
    expect(isResponsiveValue({ size: 16 })).toBe(false);
  });
});

describe('getResponsiveValue', () => {
  it('scalar value applies to every breakpoint', () => {
    expect(getResponsiveValue(16, 'desktop', 0)).toBe(16);
    expect(getResponsiveValue(16, 'tablet', 0)).toBe(16);
    expect(getResponsiveValue(16, 'mobile', 0)).toBe(16);
  });

  it('inherits down the chain when a breakpoint is unset (mobile <- tablet <- desktop)', () => {
    const value = { desktop: 64 };
    expect(getResponsiveValue(value, 'desktop', 0)).toBe(64);
    expect(getResponsiveValue(value, 'tablet', 0)).toBe(64);
    expect(getResponsiveValue(value, 'mobile', 0)).toBe(64);
  });

  it('a set breakpoint wins; lower unset ones inherit it', () => {
    const value = { desktop: 64, tablet: 48 };
    expect(getResponsiveValue(value, 'desktop', 0)).toBe(64);
    expect(getResponsiveValue(value, 'tablet', 0)).toBe(48);
    expect(getResponsiveValue(value, 'mobile', 0)).toBe(48); // inherits tablet
  });

  it('falls back to a per-breakpoint default map', () => {
    const fallback = { desktop: 10, tablet: 8, mobile: 6 } as unknown as number;
    expect(getResponsiveValue(undefined, 'mobile', fallback)).toBe(6);
    expect(getResponsiveValue(undefined, 'tablet', fallback)).toBe(8);
  });
});

describe('setResponsiveValue', () => {
  it('writes only the edited leg plus the widest; the rest stay unset', () => {
    const next = setResponsiveValue(undefined, 'tablet', 32, 16);
    expect(next).toEqual({ desktop: 16, tablet: 32 });
  });

  it('a first Desktop edit carries to the narrower legs until they are set by hand', () => {
    const desktop = setResponsiveValue(undefined, 'desktop', 15, 10);
    expect(resolveResponsive(desktop, 10)).toEqual({ desktop: 15, tablet: 15, mobile: 15 });

    const tablet = setResponsiveValue(desktop, 'tablet', 12, 10);
    const again = setResponsiveValue(tablet, 'desktop', 20, 10);
    expect(resolveResponsive(again, 10)).toEqual({ desktop: 20, tablet: 12, mobile: 12 });
  });

  it('updates only the targeted breakpoint, preserving the rest', () => {
    const current = { desktop: 64, tablet: 48, mobile: 32 };
    expect(setResponsiveValue(current, 'mobile', 24, 0)).toEqual({ desktop: 64, tablet: 48, mobile: 24 });
  });
});

describe('controlBreakpoints', () => {
  it('gives the core three when the control names no extras', () => {
    expect(controlBreakpoints({})).toEqual(['desktop', 'tablet', 'mobile']);
  });

  it('sorts the opt-in breakpoints into cascade order', () => {
    expect(controlBreakpoints({ breakpoints: ['tablet_portrait', 'desktop', 'laptop', 'tablet', 'mobile'] }))
      .toEqual(['desktop', 'laptop', 'tablet', 'tablet_portrait', 'mobile']);
  });
});

describe('opt-in breakpoints', () => {
  const FIVE: Breakpoint[] = ['desktop', 'laptop', 'tablet', 'tablet_portrait', 'mobile'];

  it('inherits an unset breakpoint from the next wider one', () => {
    const value = { desktop: 24, tablet: 16 };
    expect(getResponsiveValue(value, 'laptop', 0, FIVE)).toBe(24);
    expect(getResponsiveValue(value, 'tablet_portrait', 0, FIVE)).toBe(16);
    expect(getResponsiveValue(value, 'mobile', 0, FIVE)).toBe(16);
  });

  it('writes every declared breakpoint, not just the core three', () => {
    expect(setResponsiveValue(undefined, 'laptop', 20, 24, FIVE)).toEqual({
      desktop: 24,
      laptop: 20,
    });
  });

  it('leaves the extras out when the control did not declare them', () => {
    expect(setResponsiveValue(undefined, 'tablet', 32, 16)).not.toHaveProperty('laptop');
  });
});
