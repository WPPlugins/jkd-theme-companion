import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import '../css/app.css';
import { loadExtensions } from './lib/loadExtensions';
import { installOutboundTracking } from './lib/outbound';
import { createRouter } from './router';
import { useAppStore } from './store/appStore';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Toaster } from './components/ui/sonner';
import { TooltipProvider } from './components/ui/tooltip';
import { isQueryDevtoolsEnabled } from './lib/queryDevtools';

// Loaded only behind the opt-in flag; a production build drops the import.
const ReactQueryDevtools = isQueryDevtoolsEnabled()
  ? lazy(() => import('@tanstack/react-query-devtools').then((m) => ({ default: m.ReactQueryDevtools })))
  : null;

// Register optional-module extensions BEFORE the router is built so
// `createRouter()` (called below, at render time) reads a fully-populated
// registry (routes, top-level routes, etc.). Absent packages contribute nothing.
loadExtensions();
installOutboundTracking();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

// Recover from stale lazy chunks. After a rebuild/deploy the hashed chunk
// filenames change and the old ones are removed; a tab still holding the
// previous entry then fails to import a now-missing chunk
// ("Failed to fetch dynamically imported module"). Vite fires
// `vite:preloadError` in that case - reload once (guarded so a genuinely
// broken chunk can't loop) to pull the fresh manifest.
window.addEventListener('vite:preloadError', () => {
  const KEY = 'jkd_toolkit_chunk_reloaded';
  if (sessionStorage.getItem(KEY)) return;
  sessionStorage.setItem(KEY, '1');
  window.location.reload();
});
// A clean render means the fresh chunks loaded - clear the guard so a future
// stale-chunk event can recover again.
window.addEventListener('load', () => {
  window.setTimeout(() => sessionStorage.removeItem('jkd_toolkit_chunk_reloaded'), 0);
});

// Seed itemInfo from bootstrap into TanStack Query cache before first render
// to avoid logo/name flash
const bootstrap = window.__JKD_TOOLKIT__;
if (bootstrap?.itemInfo) {
  queryClient.setQueryData(['itemInfo'], bootstrap.itemInfo);
}

// Initialize Zustand store from bootstrap data
useAppStore.getState().init();

const container = document.getElementById('jkd-toolkit-app');

/**
 * Seed the hash from the PHP-injected `data-startup-route` attribute so the
 * HashRouter boots straight into the sub-page that the active WP submenu
 * owns - no redirect, no flash. Only seeds when the URL has no explicit
 * hash yet (lets bookmarked deep links win).
 *
 * Setting `window.location.hash` (instead of `history.replaceState`) is
 * deliberate: assignments to `location.hash` fire the `hashchange` event,
 * which React Router's HashRouter listens for. With `replaceState` the hash
 * would update silently and the SPA would never re-render - leaving the
 * sidebar's scope correct but the content frozen on whatever the previous
 * page was. We also re-run on `pageshow` so back-forward-cache restores
 * (common in WP admin's submenu navigation) pick up the right route.
 */
function applyStartupRoute(): void {
  if (!container) return;
  const startupRoute = container.dataset.startupRoute;
  if (!startupRoute || startupRoute === '/') return;
  const desired = '#' + startupRoute;
  if (window.location.hash === desired) return;
  if (!window.location.hash) {
    window.location.hash = startupRoute;
  }
}

applyStartupRoute();
window.addEventListener('pageshow', applyStartupRoute);

// Build the router after extensions have registered (loadExtensions() ran at
// module init, above) so registry-contributed routes are merged in.
const router = createRouter();

if (container) {
  createRoot(container).render(
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        {/* Single app-wide tooltip context so every page/lazy chunk shares one
            provider - no per-component or per-page TooltipProvider needed. */}
        <TooltipProvider delayDuration={150}>
          <RouterProvider router={router} />
        </TooltipProvider>
      </ErrorBoundary>
      {/* Toasts are portaled into <body> by sonner, so we mount the Toaster
          inside the SPA root but outside the router - this keeps it alive
          across route transitions without re-attaching the DOM portal. */}
      <Toaster position="bottom-center" />
      {ReactQueryDevtools && (
        <Suspense fallback={null}>
          <ReactQueryDevtools initialIsOpen={false} />
        </Suspense>
      )}
    </QueryClientProvider>
  );
}
