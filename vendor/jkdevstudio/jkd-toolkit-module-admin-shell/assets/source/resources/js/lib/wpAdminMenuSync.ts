import { SCOPE_DASHBOARD, type SubPageScope } from './subPageScopes';

/**
 * Sync the active state of the WP admin JkdToolkit submenu to match the
 * currently active SPA scope. The WP admin sidebar's `current` CSS class
 * is normally painted server-side per request - when a user navigates
 * inside the SPA (e.g. clicks a Dashboard widget that routes to
 * `/theme-options`) the WP menu stays anchored on whatever submenu the
 * page was originally loaded under, which is misleading.
 *
 * The fix is to mirror the SPA scope into the WP DOM: we clear the
 * `current` class from every JkdToolkit submenu `<li>` and re-attach it to the
 * one whose anchor matches the target slug. The mapping:
 *
 *   Dashboard scope   -> `?page=jkd-toolkit`            (parent slug)
 *   ThemeOptions      -> `?page=jkd-toolkit-theme-options`
 *   Fonts             -> `?page=jkd-toolkit-fonts`
 *   DemoImport        -> `?page=jkd-toolkit-demo-import`
 *
 * Safe to call repeatedly - it just sets a class, no other side effects.
 * Bails silently if the WP submenu element isn't in the DOM (e.g. on
 * non-WP rendering paths during unit tests).
 */
export function syncWpAdminMenuActive(scope: SubPageScope): void {
  const submenu = document.querySelector('#toplevel_page_jkd-toolkit .wp-submenu');
  if (!submenu) return;

  const targetSlug = scope.id === SCOPE_DASHBOARD ? 'jkd-toolkit' : `jkd-toolkit-${scope.id}`;

  // Clear `current` from all submenu items first so only the new one carries it.
  submenu.querySelectorAll('li.current').forEach((li) => li.classList.remove('current'));

  // WP renders anchors as `?page=<slug>`. Use an attribute selector that
  // matches the exact slug - `:not([href*="page=jkd-toolkit-"])` is added for
  // the bare-Dashboard case so an `?page=jkd-toolkit-welcome` anchor doesn't
  // qualify when `targetSlug === 'jkd-toolkit'`.
  const exactSelector =
    targetSlug === 'jkd-toolkit'
      ? 'a[href*="page=jkd-toolkit"]:not([href*="page=jkd-toolkit-"])'
      : `a[href*="page=${targetSlug}"]`;

  const anchor = submenu.querySelector(exactSelector);
  if (!anchor) return;

  const parentLi = anchor.closest('li');
  if (parentLi) parentLi.classList.add('current');
}
