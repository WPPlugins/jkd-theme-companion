import { __, sprintf } from '@wordpress/i18n';

/**
 * The per-theme Pro plugin's user-facing product name - the theme base name
 * suffixed with " Pro" (e.g. "Verba Pro"). Single source of truth for every
 * Pro-zone surface (welcome banner, dashboard alert, locked-feature gates,
 * native notices) so the label never drifts between them.
 *
 * This names the PRO plugin only. The free companion keeps its own fixed name
 * ("JKD Theme Companion") and is never run through here.
 */
export function proName(): string {
  const base = window.__JKD_TOOLKIT__?.theme_base_name || '';
  return base
    ? sprintf(/* translators: %s: theme name */ __('%s Pro', 'jkd-toolkit'), base)
    : __('Pro', 'jkd-toolkit');
}
