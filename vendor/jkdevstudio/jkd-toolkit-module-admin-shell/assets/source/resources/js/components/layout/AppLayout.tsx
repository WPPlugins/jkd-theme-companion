import { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { Menu, X } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import Sidebar from './Sidebar';
import { BrandHeader } from './BrandHeader';
import { NoticeBar } from './NoticeBar';
import { getExtensions } from '../../lib/extensions';
import { useAppStore } from '../../store/appStore';
import { useNotices } from '../../hooks/useNotices';
import { useNotifications } from '@packages/module-notifications/resources/js/useNotifications';
import { useActiveSubPage } from '../../hooks/useActiveSubPage';
import { syncWpAdminMenuActive } from '../../lib/wpAdminMenuSync';
import { Skeleton } from '../ui/skeleton';
import { cn } from '../../lib/utils';
import { UtilityRail } from '@packages/module-dashboard/resources/js/UtilityRail';
import { CompanionAlert } from '@packages/module-dashboard/resources/js/CompanionAlert';
import { ProActivateAlert } from '@packages/module-dashboard/resources/js/ProActivateAlert';

export default function AppLayout() {
  const { sidebarMobileOpen, setSidebarMobileOpen, railOpen, setRailOpen } =
    useAppStore();
  const { notices, loading: noticesLoading, dismiss } = useNotices();
  const { banner: notificationBanners, loading: notificationsLoading, dismissBanner } = useNotifications();

  // Merge the two persistent-notice sources into the single top banner: the
  // core computed conditions (update/support/hub) + the Notifications module's
  // banner-flagged entries. Dismissal routes back to whichever source owns the id.
  const topNotices = [...notices, ...notificationBanners];
  const handleNoticeDismiss = (id: string) => {
    if (notificationBanners.some((b) => b.id === id)) {
      dismissBanner(id);
    } else {
      dismiss(id);
    }
  };
  const location = useLocation();

  // Close mobile sidebar + off-canvas rail on navigation
  useEffect(() => {
    setSidebarMobileOpen(false);
    setRailOpen(false);
  }, [location.pathname, setSidebarMobileOpen, setRailOpen]);

  // Escape closes the off-canvas rail.
  useEffect(() => {
    if (!railOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setRailOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [railOpen, setRailOpen]);

  // Keep the WP admin sidebar's `current` highlight in sync with the SPA
  // scope. SPA-internal navigation (Dashboard widget links, sidebar nav)
  // doesn't trigger a full page reload, so without this the WP menu would
  // stay anchored on whichever submenu the page was originally loaded
  // under - visually inconsistent with the content the user is reading.
  const scope = useActiveSubPage();
  useEffect(() => {
    syncWpAdminMenuActive(scope);
  }, [scope]);

  // The notice + notification feeds load async. While EITHER is still on its
  // first fetch, show a skeleton placeholder in the alert zone so the area
  // reserves space instead of popping in late. `loading` is the query's
  // isLoading (pending AND fetching), so a DISABLED notifications query (module
  // absent) reports false - the skeleton never hangs waiting on a feed that
  // never fires.
  const feedsLoading = noticesLoading || notificationsLoading;
  const hasTopMessages = topNotices.length > 0;

  // Rail visibility: hidden only when the active scope opts out (scope.hideRail).
  const showRail = !scope.hideRail;

  // Global Promo Bar - contributed by the optional marketing module (absent in
  // licensed/Pro builds, so no bar). Rendered above the SPA frame.
  const PromoBar = getExtensions().promoBar;

  // Single Suspense boundary for route-level lazy() chunks - reused whether
  // or not the rail is present so navigations always render the layout
  // (sidebar, rail, top banners) instantly while the page chunk downloads.
  const pageOutlet = (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <Outlet />
    </Suspense>
  );

  return (
    // The outer frame is transparent so the native WP admin page background
    // (grey #f0f0f1, painted on #wpbody-content in app.css) shows through the
    // padding gap - the sidebar and content render as two rounded panels
    // floating on standard WP chrome (no borders; the colour contrast +
    // shadow does the separation).
    //
    // PromoBar sits OUTSIDE the flex frame as the very first child of the
    // SPA mount, so it spans the full jkd-toolkit-App width above the sidebar
    // and content (also above WP native notices, which live above #jkd-toolkit-app).
    <>
    {PromoBar ? <PromoBar /> : null}
    {/* `items-stretch`: the content column always grows to the tallest column,
        so when a side panel is taller than the content the white content panel
        still reaches its bottom (no short, floating panel beside a tall rail).
        The two side panels opt OUT of the stretch with `self-start` and stay
        sticky + natural-height (their own min-height floor), so on a long content
        page they pin under the WP admin bar and scroll with the page once their
        bottom is reached - they never balloon to a 1000px content column. */}
    <div className="flex items-stretch gap-2 p-2 sm:gap-4 sm:p-4">
      {/* Desktop nav sidebar - sticky under the WP admin bar. It opts OUT of the
          row's `items-stretch` with `self-start` so it keeps its natural height
          (floored at the viewport by `min-h`) instead of ballooning to a tall
          content column; once the content is taller, the sticky offset pins it
          under the admin bar and it scrolls with the page. lg+ only; below lg the
          mobile drawer (outside this flex frame) takes over. */}
      <div
        id="jkd-toolkit-sidebar"
        className="hidden lg:flex flex-col flex-shrink-0 self-start sticky top-[calc(var(--wp-admin--admin-bar--height,32px)_+_0.5rem)] min-h-[calc(100vh_-_var(--wp-admin--admin-bar--height,32px)_-_2rem_-_32px)]"
      >
        <Sidebar />
      </div>

      {/* Main content - a rounded panel floating on the WP page background, the
          SAME treatment as the sidebar: white surface, rounded, no border, the
          matching `shadow-sm`. Separation from the inner white cards comes from
          their borders, not a panel tint. It flows in the document; the page
          scrolls natively rather than in an isolated inner column, so long pages
          stay fully reachable and the native WP footer renders below the
          content. No `overflow-hidden` here on purpose - it would trap the Theme
          Options groups `position: sticky` sidebar in a non-scrolling container. */}
      <div className="flex-1 min-w-0 flex flex-col rounded-lg bg-white shadow-sm min-h-[calc(100vh_-_var(--wp-admin--admin-bar--height,32px)_-_2rem_-_32px)]">
        {/* Mobile header - the same theme brand block as the sidebar header,
            fronted by the nav toggle. Light divider to match the sidebar. */}
        <div className="lg:hidden flex items-center gap-1.5 px-2 py-2 border-b border-gray-100 bg-white rounded-t-lg">
          <button
            onClick={() => setSidebarMobileOpen(true)}
            className="shrink-0 p-2 rounded-lg hover:bg-gray-100 text-gray-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            aria-label={__('Open navigation', 'jkd-toolkit')}
            aria-expanded={sidebarMobileOpen}
            aria-controls="jkd-toolkit-mobile-sidebar"
          >
            <Menu size={20} aria-hidden="true" />
          </button>
          <BrandHeader className="min-w-0 flex-1 pr-2" />
        </div>

        {/* Single canonical content container - every page block, banner and notice
            renders inside this. The wrapper provides horizontal padding and vertical
            rhythm; it intentionally does NOT cap width. Every page (Dashboard, Theme
            Options, Tools, ...) runs full-width in the content zone - no per-page
            max-width constraint. The right rail is NOT nested here - it floats as a
            separate sibling panel (see below). */}
        <main className="flex-1 flex flex-col">
          <div className="flex flex-1 flex-col p-5 space-y-3">
            {/* Companion install prompt - a NON-dismissable banner on EVERY SPA
                page (renders itself only when the license is active and the
                Companion still needs installing/activating). */}
            <CompanionAlert />
            {/* Bundled theme with a license but no Pro plugin active: nudges
                activating the Pro plugin. */}
            <ProActivateAlert />
            {/* Top alert zone - non-blocking chrome. While the notice /
                notification feeds make their first fetch, a skeleton bar holds
                the space; once settled it resolves to the real banners or
                collapses to nothing. */}
            {feedsLoading || hasTopMessages ? (
              <div className="space-y-2">
                {feedsLoading ? (
                  <Skeleton className="h-9 w-full rounded-lg" />
                ) : (
                  <NoticeBar notices={topNotices} onDismiss={handleNoticeDismiss} />
                )}
              </div>
            ) : null}
            {pageOutlet}
          </div>
        </main>
      </div>

      {/* UtilityRail - the framework's single right rail, mounted ONCE here as a
          THIRD floating panel that mirrors the nav sidebar: same 300px width and
          the same `bg-white rounded-lg shadow-sm` chrome, with the outer
          `flex gap-4` supplying the symmetric gap to the content panel (matching
          the sidebar's gap on the left). Like the sidebar it is sticky with a
          natural height floored at the viewport (minus chrome), the inner panel
          `flex-1` filling it. `hidden xl:block` - three side panels only fit from xl;
          below that the rail is suppressed and the content runs full width.
          Scopes opt out via `scope.hideRail`. */}
      {showRail && (
        <aside
          className="hidden xl:flex flex-col flex-shrink-0 self-start w-[300px] sticky top-[calc(var(--wp-admin--admin-bar--height,32px)_+_0.5rem)] min-h-[calc(100vh_-_var(--wp-admin--admin-bar--height,32px)_-_2rem_-_32px)]"
          aria-label={__('Setup and resources', 'jkd-toolkit')}
        >
          <div className="flex-1 rounded-lg bg-white shadow-sm">
            <UtilityRail />
          </div>
        </aside>
      )}
    </div>

    {/* Mobile nav drawer (below lg): the Sidebar slides in from the LEFT over a
        backdrop. Lives OUTSIDE the flex frame (fixed-positioned) so it never
        contributes a flex gap - which previously left the content panel an
        asymmetric extra gap on the right. Closes on backdrop tap and on
        navigation (see the route-change effect above). */}
    <div className="lg:hidden">
      <div
        aria-hidden
        onClick={() => setSidebarMobileOpen(false)}
        style={{ top: 'var(--wp-admin--admin-bar--height, 32px)' }}
        className={cn(
          'fixed inset-x-0 bottom-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-200',
          sidebarMobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
      />
      <aside
        id="jkd-toolkit-mobile-sidebar"
        role="dialog"
        aria-modal="true"
        aria-label={__('Theme navigation', 'jkd-toolkit')}
        style={{ top: 'var(--wp-admin--admin-bar--height, 32px)' }}
        className={cn(
          'fixed bottom-0 left-0 z-50 w-[260px] max-w-[85vw] overflow-y-auto transition-transform duration-200 ease-out',
          sidebarMobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <Sidebar />
      </aside>
    </div>

    {/* Off-canvas rail (below xl): the same UtilityRail slides in from the
        right over a blurred backdrop, opened from the content toolbar. Also
        OUTSIDE the flex frame for the same reason. */}
    {showRail && (
      <div className="xl:hidden">
        <div
          aria-hidden
          onClick={() => setRailOpen(false)}
          style={{ top: 'var(--wp-admin--admin-bar--height, 32px)' }}
          className={cn(
            'fixed inset-x-0 bottom-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-200',
            railOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
          )}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label={__('Setup and resources', 'jkd-toolkit')}
          style={{ top: 'var(--wp-admin--admin-bar--height, 32px)' }}
          className={cn(
            'fixed bottom-0 right-0 z-50 w-[300px] max-w-[85vw] overflow-y-auto bg-white shadow-2xl transition-transform duration-200 ease-out',
            railOpen ? 'translate-x-0' : 'translate-x-full'
          )}
        >
          <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
            <span className="text-sm font-medium text-muted-foreground">{__('More', 'jkd-toolkit')}</span>
            <button
              type="button"
              onClick={() => setRailOpen(false)}
              aria-label={__('Close', 'jkd-toolkit')}
              className="rounded-lg p-1 text-muted-foreground opacity-70 transition-colors hover:bg-muted hover:text-foreground hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <UtilityRail />
        </aside>
      </div>
    )}
    </>
  );
}
