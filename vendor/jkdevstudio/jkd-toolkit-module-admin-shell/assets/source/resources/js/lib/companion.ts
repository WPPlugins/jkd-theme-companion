/**
 * Companion-plugin gate - the single source of truth for "the extended
 * functionality is available".
 *
 * An active license alone is NOT enough: the per-theme Companion plugin (which
 * DELIVERS the extra modules + their Hub-backed REST routes) must be ACTIVE.
 * The License module seeds `window.__JKD_TOOLKIT__.companion` only when the license
 * is active, and `state === 'active'` means the Companion plugin is installed
 * AND active - so this single check captures "license active AND Companion
 * active" in one uniform signal.
 *
 * Every Companion-delivered surface (the sidebar action cluster, the What's New
 * launcher, etc.) gates on THIS - never on the coarse `tier` flag, which only
 * reflects the licensed edition and is true even while the Companion is absent
 * (so its backend routes 404). For a SPECIFIC module, prefer the granular
 * `availableModules[slug]` check (the same map drives the router's gating);
 * this helper is the cross-cutting "is the Companion live at all" answer.
 */
export function isCompanionActive(): boolean {
  return window.__JKD_TOOLKIT__?.companion?.state === 'active';
}
