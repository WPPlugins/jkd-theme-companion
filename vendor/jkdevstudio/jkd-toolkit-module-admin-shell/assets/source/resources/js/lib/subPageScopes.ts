/**
 * Sub-page scope manifest.
 *
 * Each top-level WP submenu under the JkdToolkit menu (Dashboard / Theme Options
 * / Fonts / Demo Import) is a "scope".
 * The sidebar's Level 2 items differ per scope - when the user navigates
 * into a scope, the sidebar swaps its nav body to that scope's items.
 *
 * The PHP `SubPageRegistry` is the authority on WHICH submenus exist; this
 * manifest is the authority on WHAT the sidebar shows once inside one.
 */

import type { ComponentType } from 'react';
import { getExtensions } from './extensions';

export const SCOPE_DASHBOARD     = 'dashboard';
export const SCOPE_THEME_OPTIONS = 'theme-options';
export const SCOPE_FONTS         = 'fonts';
export const SCOPE_DEMO_IMPORT   = 'demo-import';

export type ScopeId =
  | typeof SCOPE_DASHBOARD
  | typeof SCOPE_THEME_OPTIONS
  | typeof SCOPE_FONTS
  | typeof SCOPE_DEMO_IMPORT;

export interface ScopedNavItem {
  id: string;
  to: string;
  label: string;
  iconName: string;       // Lucide icon name resolved via iconRegistry
  end?: boolean;
  /**
   * Optional numeric count badge rendered after the label (e.g. the unread
   * notifications count). Injected at render time by the Sidebar from a live
   * hook - not declared statically here. Zero / undefined renders nothing.
   */
  badge?: number;
  /**
   * Optional live marker after the label, owned by the module that contributes
   * the item (e.g. a spinner while a migration runs). Renders nothing when idle.
   */
  trailing?: ComponentType;
  /**
   * Slug of the PHP module that backs this entry (matches `available_modules`
   * keys). For non-gated items the entry is hidden when the module is absent.
   * For gated items (`gated: true`) the entry renders as a padlocked mirror
   * when not accessible.
   */
  requires?: string;
  /**
   * Marks this entry as a gated feature mirror. Once a companion or the
   * License module is on the site it always renders (identical item +
   * position) and shows a padlock + dimmed register when not accessible. It stays clickable and routes to `to`, where the
   * page's own gate shows the right screen (install JKD Theme Companion / Upgrade /
   * activate license). Accessible once its `requires` module is present - and,
   * for `requiresLicense` entries, once the license is active too.
   */
  gated?: boolean;
  /**
   * Only meaningful with `gated`. When true the feature is delivered ONLY by
   * the licensed companion (installing the free JKD Theme Companion would not bring it),
   * so the mirror unlocks only with an active license. When false/omitted the
   * feature ships in JKD Theme Companion, so the mirror unlocks as soon as its module
   * is present - no license required.
   */
  requiresLicense?: boolean;
}

export interface SubPageScope {
  id: ScopeId;
  /**
   * Pathname prefixes that belong to this scope. Longest-prefix match
   * wins. The Dashboard scope acts as the catch-all - its prefixes are
   * the routes that historically lived under the Dashboard nav.
   */
  pathPatterns: string[];
  items: ScopedNavItem[];
  /**
   * When set, the sidebar renders additional dynamic content under the
   * static items. 'theme-options-schema' renders the registered Theme
   * Options pages from useThemeOptions().schema.
   */
  dynamicSection?: 'theme-options-schema';
  /**
   * Context-aware sidebar header. When present, the sidebar header shows an
   * IconBox + this title/description instead of the global theme info. The
   * Dashboard scope omits this so it keeps showing the theme name + version
   * + thumbnail (it IS the framework home).
   */
  header?: {
    title: string;
    description: string;
    iconName: string; // Lucide icon name resolved via iconRegistry
  };
  /**
   * Hide the right UtilityRail for this scope. Set on full-screen flows
   * (Demo Import) that own the whole content width. This is the single
   * per-sub-page opt-out - AppLayout reads it from the active scope.
   */
  hideRail?: boolean;
}

/**
 * Scope manifest. Order matters only for the catch-all `/` fallback: the
 * Dashboard scope is matched last so a path like `/theme-options/xyz`
 * lands under the Theme Options scope rather than the Dashboard catch-all.
 * Note: the Dashboard catch-all also owns flat routes like /license,
 * /version-control, /tools.
 */
export const SUB_PAGE_SCOPES: SubPageScope[] = [
  {
    id: SCOPE_THEME_OPTIONS,
    pathPatterns: ['/theme-options'],
    items: [],
    dynamicSection: 'theme-options-schema',
    header: {
      title: 'Theme Options',
      description: 'Customize your theme',
      iconName: 'SlidersHorizontal',
    },
  },
  {
    id: SCOPE_FONTS,
    pathPatterns: ['/fonts'],
    // Fonts Library ships in JKD Theme Companion. All rail items render as gated mirrors:
    // padlocked in a bundled-unlicensed install, real once the module is present.
    // Custom Uploads additionally needs the licensed companion.
    items: [
      { id: 'fonts-library',   to: '/fonts/library',   label: 'Library',   iconName: 'Library',    gated: true, requires: 'fonts_library' },
      { id: 'fonts-catalog',   to: '/fonts/catalog',   label: 'Catalog',   iconName: 'LayoutGrid',  gated: true, requires: 'fonts_library' },
      { id: 'fonts-uploads',   to: '/fonts/uploads',   label: 'Uploads',   iconName: 'Upload',      gated: true, requiresLicense: true, requires: 'fonts_uploads' },
      { id: 'fonts-providers', to: '/fonts/providers', label: 'Providers', iconName: 'Plug',        gated: true, requires: 'fonts_library' },
      { id: 'fonts-settings',  to: '/fonts/settings',  label: 'Settings',  iconName: 'Settings',    gated: true, requires: 'fonts_library' },
    ],
    header: {
      title: 'Fonts Library',
      description: 'Manage your fonts',
      iconName: 'Type',
    },
  },
  {
    id: SCOPE_DEMO_IMPORT,
    pathPatterns: ['/demo-import'],
    // Demo Import ships in JKD Theme Companion: the core Demos engine plus the Pages
    // add-on type. All rail items render as gated mirrors; no rail item needs a
    // license.
    items: [
      { id: 'demo-demos', to: '/demo-import/demos', label: 'Demos', iconName: 'LayoutGrid', gated: true, requires: 'demo_import' },
      { id: 'demo-pages', to: '/demo-import/pages', label: 'Pages', iconName: 'FileText', gated: true, requires: 'demo_import_pages' },
      { id: 'demo-tools', to: '/demo-import/tools', label: 'Tools', iconName: 'Wrench', gated: true, requires: 'demo_import' },
      { id: 'demo-settings', to: '/demo-import/settings', label: 'Settings', iconName: 'Settings', gated: true, requires: 'demo_import' },
    ],
    header: {
      title: 'Demo Import',
      description: 'Import demo content',
      iconName: 'Download',
    },
  },
  {
    id: SCOPE_DASHBOARD,
    // Anchors the Dashboard scope; the matcher treats the rest of the
    // legacy routes (license, version-control, integrations, tools) as
    // Dashboard-scoped by virtue of being declared in `items` below.
    pathPatterns: ['/'],
    items: [
      // Non-Pro items first (functional / always-accessible when present).
      // Gated feature mirrors carry `gated: true`: they sink to the bottom as a
      // padlocked cluster when their module is absent and return to their
      // declared position once present. The features here
      // ship in JKD Theme Companion (no `requiresLicense`), so they unlock as soon as
      // Lite is active; their Pro-only sub-parts gate again inside the page.
      { id: 'overview',      to: '/',              label: 'Overview',      iconName: 'LayoutDashboard', end: true },
      { id: 'license',       to: '/license',       label: 'License',       iconName: 'KeyRound',        requires: 'license' },
      { id: 'tools',         to: '/tools',         label: 'Tools',         iconName: 'Wrench',          gated: true, requires: 'tools' },
      { id: 'integrations',  to: '/integrations',  label: 'Integrations',  iconName: 'Puzzle',          gated: true, requires: 'integrations' },
      { id: 'info',          to: '/info',          label: 'System Info',   iconName: 'Info',            requires: 'info' },
      { id: 'preferences',   to: '/preferences',   label: 'Preferences',   iconName: 'Settings2',       gated: true, requires: 'preferences' },
      // Free vs Pro is contributed by the optional marketing module via the
      // extension registry (merged below), not declared here - so the whole
      // marketing layer lives outside the host/base modules.
      { id: 'notifications', to: '/notifications', label: 'Notifications', iconName: 'Bell',            gated: true, requires: 'notifications' },
      { id: 'version-control', to: '/version-control', label: 'Version Control', iconName: 'History',   gated: true, requires: 'changelog' },
      { id: 'ai',            to: '/ai',            label: 'AI Features',   iconName: 'Sparkles',        gated: true, requires: 'ai' },
    ],
  },
];

const DASHBOARD_SCOPE = SUB_PAGE_SCOPES.find((s) => s.id === SCOPE_DASHBOARD)!;

/**
 * Merge nav items contributed by optional modules (extension registry) into
 * their target scopes. Done lazily on first read - NOT at module-eval - because
 * this module is imported (via router.tsx) BEFORE `loadExtensions()` populates
 * the registry. Guarded so it runs exactly once.
 */
let extensionsMerged = false;
function mergeExtensionNavItems(): void {
  if (extensionsMerged) return;
  extensionsMerged = true;
  for (const ext of getExtensions().navItems) {
    const scope = SUB_PAGE_SCOPES.find((s) => s.id === ext.scopeId);
    if (scope && !scope.items.some((i) => i.id === ext.item.id)) {
      scope.items.push(ext.item);
    }
  }
}

/**
 * Scope manifest with extension nav items merged in. Use this instead of the
 * raw `SUB_PAGE_SCOPES` const anywhere the merged items must be visible.
 */
export function getSubPageScopes(): SubPageScope[] {
  mergeExtensionNavItems();
  return SUB_PAGE_SCOPES;
}

/**
 * Resolve the active scope from a pathname. Non-Dashboard scopes win on
 * longest-prefix match; everything else falls through to Dashboard (it
 * owns the legacy flat routes - license, updates, etc.).
 */
export function resolveScope(pathname: string): SubPageScope {
  mergeExtensionNavItems();
  let best: SubPageScope | null = null;
  let bestLen = 0;

  for (const scope of SUB_PAGE_SCOPES) {
    if (scope.id === SCOPE_DASHBOARD) continue;
    for (const pattern of scope.pathPatterns) {
      const isMatch = pathname === pattern || pathname.startsWith(pattern + '/');
      if (isMatch && pattern.length > bestLen) {
        best = scope;
        bestLen = pattern.length;
      }
    }
  }

  return best ?? DASHBOARD_SCOPE;
}
