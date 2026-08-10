import { useMutation } from '@tanstack/react-query';
import { __ } from '@wordpress/i18n';
import { Loader2, RefreshCw } from 'lucide-react';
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
    <div className="grid grid-cols-1 gap-4 border-t border-border pt-5 sm:grid-cols-2 sm:gap-12">
      <div>
        <p className="text-sm font-medium leading-snug text-foreground">{__('Refresh downloaded data', 'jkd-toolkit')}</p>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          {__('Delete the demos, news, and product info stored on your site and download fresh copies now. Safe to do anytime.', 'jkd-toolkit')}
        </p>
      </div>
      <div>
        <Button
          type="button"
          variant="secondary"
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
