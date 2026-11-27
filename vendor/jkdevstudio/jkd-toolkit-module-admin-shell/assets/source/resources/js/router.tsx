import { lazy, type ReactNode } from 'react';
import { createHashRouter, Navigate } from 'react-router';
import AppLayout from '@/components/layout/AppLayout';
import { RouteErrorBoundary } from '@/components/RouteErrorBoundary';
import { ModuleGate } from '@/components/access/ModuleGate';
import { getExtensions } from './lib/extensions';
import { useAppStore } from '@/store/appStore';

// Lazy page imports - each becomes its own Vite chunk, so navigating to any
// route fetches only that page's JS instead of the previous 778 KB bundle.
// The chunk filename matches the comment hint (Vite reads /* @vite-ignore */
// is unnecessary; the page filename is enough for human-readable chunks).
const DashboardPage      = lazy(() => import('@packages/module-dashboard/resources/js/DashboardPage'));
const LicensePage        = lazy(() => import('@packages/module-license/resources/js/LicensePage'));
const VersionControlPage = lazy(() => import('@packages/module-changelog/resources/js/VersionControlPage'));
const PreferencesPage    = lazy(() => import('@packages/module-preferences/resources/js/PreferencesPage'));
const IntegrationsPage   = lazy(() => import('@packages/module-integrations/resources/js/IntegrationsPage'));
const ThemeOptionsPage   = lazy(() => import('@packages/module-theme-options/resources/js/ThemeOptionsPage'));
const ThemeOptionsAdvancedPage = lazy(() => import('@packages/module-theme-options/resources/js/AdvancedPage'));
const DemoImportPage     = lazy(() => import('@packages/module-demo-import/resources/js/DemoImportPage'));
const ToolsPage          = lazy(() => import('@packages/module-tools/resources/js/ToolsPage'));
const InfoPage           = lazy(() => import('@packages/module-info/resources/js/InfoPage'));
const NotificationsPage  = lazy(() => import('@packages/module-notifications/resources/js/NotificationsPage'));
const FontsPage          = lazy(() => import('@packages/module-fonts-library/resources/js/FontsPage'));
const AIPage             = lazy(() => import('@packages/module-ai/resources/js/AIPage'));

// A build without a module carries only an empty stub for its page (License on
// free and Lite sites, System Info in the free theme): a stale link goes home.
function PresentOrHome({ module, children }: { module: string; children: ReactNode }) {
  const present = useAppStore((s) => s.availableModules[module] === true);
  return present ? <>{children}</> : <Navigate to="/" replace />;
}

export function createRouter() {
  const ext = getExtensions();

  const children = [
      { index: true, Component: DashboardPage },
      { path: 'license', element: <PresentOrHome module="license"><LicensePage /></PresentOrHome> },
      // Version Control is a mixed-tier surface (Tools model): Changelog is a
      // base/Lite public tab; Rollback + Updates gate to Pro inside the page.
      // The page renders unwrapped so the Changelog tab works in Lite.
      { path: 'version-control', element: <ModuleGate module="changelog" feature="version-control"><VersionControlPage /></ModuleGate> },
      // Updates renamed to Version Control (Changelog + Rollback tabs); in-admin
      // "update now" was dropped - updates flow through native WordPress. Redirect
      // legacy URLs (/updates, /changelog) to the consolidated page.
      { path: 'updates', element: <Navigate to="/version-control" replace /> },
      { path: 'changelog', element: <Navigate to="/version-control" replace /> },
      // Integrations is now a BASE module (the registry + page + built-in
      // native integrations like WPML/Polylang ship in every build). The page
      // renders unwrapped - built-in integrations show without a license;
      // external Hub-served integrations only appear when the Pro Hub layer
      // confirms them against the Hub-cached catalogue (payload presence).
      { path: 'integrations', element: <ModuleGate module="integrations" feature="integrations"><IntegrationsPage /></ModuleGate> },
      // Demo Import ships in JKD Theme Companion (Demos engine + Pages add-on) with its
      // own scope + in-app rail (demos / pages / tools / settings). Once the module
      // is present every section is usable with no license.
      { path: 'demo-import', element: <Navigate to="/demo-import/demos" replace /> },
      { path: 'demo-import/:section', element: <ModuleGate module="demo_import" feature="demo-import"><DemoImportPage /></ModuleGate> },
      // Theme Options is companion-delivered. ModuleGate shows the Upgrade
      // placeholder in a free theme (the WP submenu mirrors there) and the real
      // editor once the module is present. Inside the editor, per-control gating
      // still applies via <ProGate>/<FeatureGate> for individual gated controls,
      // groups, tabs, pages, or sections.
      //
      // The bare `theme-options` route lets the WP submenu deep-link land
      // without 404 - ThemeOptionsPage resolves the first available pageId
      // from the loaded schema and redirects with <Navigate replace>.
      { path: 'theme-options', element: <ModuleGate module="theme_options" feature="theme-options"><ThemeOptionsPage /></ModuleGate> },
      // "Advanced" system sub-page - a static Theme Options sub-page (Reset
      // All, etc.). Declared before :pageId; React Router ranks the static
      // segment above the dynamic param so it never resolves as a schema page.
      { path: 'theme-options/advanced', element: <ModuleGate module="theme_options" feature="theme-options"><ThemeOptionsAdvancedPage /></ModuleGate> },
      { path: 'theme-options/:pageId', element: <ModuleGate module="theme_options" feature="theme-options"><ThemeOptionsPage /></ModuleGate> },
      { path: 'theme-options/:pageId/:subPageId', element: <ModuleGate module="theme_options" feature="theme-options"><ThemeOptionsPage /></ModuleGate> },
      // Preferences ships in JKD Theme Companion (Advanced settings + caches + Reset
      // Data); Pro modules register extra settings via `jkd-toolkit/preferences/register`.
      // ModuleGate shows the activate-license / install-Companion placeholder in a
      // bundled install; once the module is present the page is fully usable with no
      // license. It lives as a nav item inside the Dashboard scope's left
      // sidebar, NOT as its own WP submenu. Legacy /preferences/:tab routes
      // collapse to the bare /preferences.
      { path: 'preferences', element: <ModuleGate module="preferences" feature="preferences"><PreferencesPage /></ModuleGate> },
      { path: 'preferences/:tab', element: <Navigate to="/preferences" replace /> },
      // Tools is a mixed-tier surface: Diagnostics / Backup / Child Theme are
      // base, while Health-monitor checks are Pro. The page renders
      // unwrapped - individual Pro tabs/cards wrap themselves in <ProGate>.
      { path: 'tools', element: <ModuleGate module="tools" feature="tools"><ToolsPage /></ModuleGate> },
      { path: 'info', element: <PresentOrHome module="info"><InfoPage /></PresentOrHome> },
      // Notifications - ships in JKD Theme Companion; ModuleGate shows install-Lite /
      // Upgrade / activate-license when the module is absent, real inbox when present.
      { path: 'notifications', element: <ModuleGate module="notifications" feature="notifications"><NotificationsPage /></ModuleGate> },
      // AI + MCP - ships in JKD Theme Companion; ModuleGate shows the placeholder when
      // the module is absent, the real page when present.
      { path: 'ai', element: <ModuleGate module="ai" feature="ai"><AIPage /></ModuleGate> },
      // Legacy paths folded into the consolidated Tools page (Import/Export,
      // Diagnostics, Child Theme now live as tabs under /tools).
      { path: 'import-export', element: <Navigate to="/tools" replace /> },
      { path: 'diagnostics', element: <Navigate to="/tools" replace /> },
      { path: 'child-theme', element: <Navigate to="/tools" replace /> },
      // Fonts Library is base-tier - bundled with every theme, license-agnostic.
      // Tabs are framework-sidebar sub-pages (Library / Catalog / Uploads /
      // Providers); the bare /fonts route deep-links to the first tab.
      { path: 'fonts', element: <Navigate to="/fonts/library" replace /> },
      { path: 'fonts/:tab', element: <ModuleGate module="fonts_library" feature="fonts-library"><FontsPage /></ModuleGate> },
      // Legacy /learn redirect - the Learn page was removed; Resources rail covers it.
      { path: 'learn', element: <Navigate to="/" replace /> },
      // App-internal routes contributed by optional modules (e.g. the marketing
      // module's `free-vs-pro` + `upgrade/:feature` teaser screens). Absent
      // packages contribute nothing, so those routes simply 404.
      ...ext.routes,
  ];

  const appLayoutRoute = {
    path: '/',
    Component: AppLayout,
    ErrorBoundary: RouteErrorBoundary,
    children,
  };

  return createHashRouter([
    appLayoutRoute,
    // Standalone top-level routes contributed by optional modules - rendered
    // OUTSIDE AppLayout (no nav sidebar / rails), e.g. the marketing module's
    // full-bleed `/upgrade` page.
    ...ext.topLevelRoutes,
  ]);
}
