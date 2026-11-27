import { useMutation } from '@tanstack/react-query';
import { __ } from '@wordpress/i18n';
import { Loader2, Paintbrush, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/api/client';
import { jkdToast } from '@/lib/toast';
import type { ApiResponse } from '@/types/api';

/**
 * "Invalidate caches" action - clears + re-syncs every JkdToolkit cache in one pass
 * via POST /caches/invalidate (item-info + catalogues in Pro, the public feeds
 * in JKD Theme Companion). Server-side throttled + locked, so a closed tab or
 * double-click is safe; a 429 surfaces as a "please wait" toast.
 *
 * Renders inline (no Card) as a row inside the Preferences "Advanced" block.
 */
export function InvalidateCaches() {
  const invalidate = useMutation({
    mutationFn: () =>
      apiFetch<ApiResponse<{ invalidated: boolean }>>('caches/invalidate', { method: 'POST' }),
    onSuccess: () => jkdToast({ type: 'success', message: __('Data refreshed.', 'jkd-toolkit') }),
    onError: (e) =>
      jkdToast({
        type: 'error',
        message: e instanceof Error ? e.message : __('Could not refresh the data.', 'jkd-toolkit'),
      }),
  });

  return (
    <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] sm:gap-8">
      <div>
        <p className="text-sm font-medium leading-snug text-foreground">{__('Refresh downloaded data', 'jkd-toolkit')}</p>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          {__('Deletes the stored demos, news and product info, then downloads them again.', 'jkd-toolkit')}
        </p>
      </div>
      <div>
        <Button
          type="button"
          variant="primary"
          onClick={() => invalidate.mutate()}
          disabled={invalidate.isPending}
        >
          {invalidate.isPending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <RefreshCw className="size-4" aria-hidden />
          )}
          {invalidate.isPending ? __('Refreshing...', 'jkd-toolkit') : __('Refresh now', 'jkd-toolkit')}
        </Button>
      </div>
    </div>
  );
}

/**
 * "Rebuild styles" action - drops every stylesheet the toolkit generates (Theme
 * Options tokens, the Customizer's front-end CSS, the Style Kits cards and the
 * local font CSS) via POST /css/regenerate, so the next front-end request builds
 * them again from current values.
 *
 * Separate from the data refresh above because it is local: a site that cannot
 * reach Hub can still fix its own styles. Same lock + throttle contract, its own
 * keys and a shorter window.
 *
 * Renders inline (no Card) as a row inside the Preferences "Advanced" block.
 */
export function RegenerateCss() {
  const regenerate = useMutation({
    mutationFn: () =>
      apiFetch<ApiResponse<{ regenerated: boolean }>>('css/regenerate', { method: 'POST' }),
    onSuccess: () => jkdToast({ type: 'success', message: __('Styles rebuilt.', 'jkd-toolkit') }),
    onError: (e) =>
      jkdToast({
        type: 'error',
        message: e instanceof Error ? e.message : __('Could not rebuild the styles.', 'jkd-toolkit'),
      }),
  });

  return (
    <div className="mt-4 grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] sm:gap-8">
      <div>
        <p className="text-sm font-medium leading-snug text-foreground">{__('Rebuild styles', 'jkd-toolkit')}</p>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          {__('Builds your site styles again from the current options, colors, fonts and style kit. Use it when the site still shows the old look after a change.', 'jkd-toolkit')}
        </p>
      </div>
      <div>
        <Button
          type="button"
          variant="primary"
          onClick={() => regenerate.mutate()}
          disabled={regenerate.isPending}
        >
          {regenerate.isPending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Paintbrush className="size-4" aria-hidden />
          )}
          {regenerate.isPending ? __('Rebuilding...', 'jkd-toolkit') : __('Rebuild now', 'jkd-toolkit')}
        </Button>
      </div>
    </div>
  );
}
