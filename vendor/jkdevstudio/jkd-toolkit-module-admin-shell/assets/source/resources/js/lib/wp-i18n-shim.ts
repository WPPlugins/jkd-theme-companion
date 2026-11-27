/**
 * WordPress i18n shim.
 *
 * Vite aliases the bare `@wordpress/i18n` specifier to THIS module (see
 * `resolve.alias` in vite.config.ts). Source code therefore writes the
 * canonical `import { __ } from '@wordpress/i18n'` - which keeps the strings
 * extractable by the standard makepot tooling - while at runtime every call
 * routes through the single global `window.wp.i18n` instance that WordPress
 * enqueues via the `wp-i18n` script handle.
 *
 * Why this matters: the SPA is code-split into many lazy chunks. They all
 * import this one shim, so they all share the SAME gettext store. A single
 * `wp.i18n.setLocaleData()` (injected by `wp_set_script_translations` on the
 * `jkd-toolkit-app` handle) translates strings in EVERY chunk - no per-chunk
 * translation files needed.
 *
 * We deliberately do NOT `import` from '@wordpress/i18n' here (that specifier
 * aliases back to this file). The API surface is typed inline, and identity
 * fallbacks keep the SPA rendering in English if `wp.i18n` is ever absent.
 */

type SprintfArg = string | number;

interface WpI18n {
  __: (text: string, domain?: string) => string;
  _x: (text: string, context: string, domain?: string) => string;
  _n: (single: string, plural: string, number: number, domain?: string) => string;
  _nx: (single: string, plural: string, number: number, context: string, domain?: string) => string;
  sprintf: (format: string, ...args: SprintfArg[]) => string;
  setLocaleData: (data: Record<string, unknown>, domain?: string) => void;
  isRTL: () => boolean;
  hasTranslation: (single: string, context?: string, domain?: string) => boolean;
}

const wp = (typeof window !== 'undefined' ? (window as unknown as { wp?: { i18n?: Partial<WpI18n> } }).wp : undefined);
const i18n: Partial<WpI18n> = wp?.i18n ?? {};

export const __: WpI18n['__'] = i18n.__ ?? ((text) => text);

export const _x: WpI18n['_x'] = i18n._x ?? ((text) => text);

export const _n: WpI18n['_n'] = i18n._n ?? ((single, plural, number) => (number === 1 ? single : plural));

export const _nx: WpI18n['_nx'] = i18n._nx ?? ((single, plural, number) => (number === 1 ? single : plural));

export const sprintf: WpI18n['sprintf'] =
  i18n.sprintf ??
  ((format, ...args) => {
    let i = 0;
    // Minimal fallback: handle %s / %d / %1$s positional forms.
    return format.replace(/%(\d+\$)?[sd]/g, (_m, pos) => {
      const idx = pos ? parseInt(pos, 10) - 1 : i++;
      return String(args[idx] ?? '');
    });
  });

export const setLocaleData: WpI18n['setLocaleData'] = i18n.setLocaleData ?? (() => undefined);

export const isRTL: WpI18n['isRTL'] = i18n.isRTL ?? (() => false);

export const hasTranslation: WpI18n['hasTranslation'] = i18n.hasTranslation ?? (() => false);
