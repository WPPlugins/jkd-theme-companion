import { useMutation } from '@tanstack/react-query';
import { __ } from '@wordpress/i18n';
import { AlertTriangle, Loader2, Trash2 } from 'lucide-react';
import { apiFetch } from '@/api/client';
import type { ApiResponse } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { jkdToast } from '@/lib/toast';

function getWipes(): string[] {
  return [
    __('Your theme options and preferences', 'jkd-toolkit'),
    __('Integrations and font settings', 'jkd-toolkit'),
    __('Downloaded data and background tasks', 'jkd-toolkit'),
    __('Your license activation', 'jkd-toolkit'),
  ];
}

/**
 * Reset Data block - full toolkit reset.
 *
 * Triggers POST /reset-framework, which fires the SAME cleanup as uninstall but
 * at runtime - so it covers BOTH base and Pro module data in one coordinated
 * pass (the real uninstall hook only fires from one side). Intended for a clean
 * slate before deleting the theme/plugin. Destructive + irreversible, guarded
 * by the native browser confirm prompt (no custom modal).
 *
 * Renders inline (no Card) as the second block of the Preferences card; the
 * page owns the "Reset Data" heading.
 */
export function ResetDataBlock() {
  const reset = useMutation({
    mutationFn: () =>
      apiFetch<ApiResponse<{ reset: boolean }>>('reset-framework', { method: 'POST' }),
    onSuccess: () => {
      jkdToast({ type: 'success', message: __('Data reset. Reloading...', 'jkd-toolkit') });
      // All data is gone - re-bootstrap the SPA from a clean slate.
      setTimeout(() => window.location.reload(), 900);
    },
    onError: () =>
      jkdToast({ type: 'error', message: __('Reset failed. Please try again.', 'jkd-toolkit') }),
  });

  const handleReset = () => {
    if (reset.isPending) return;
    const ok = window.confirm(
      __('This erases everything the toolkit has saved, then reloads the page. You cannot undo it. Continue?', 'jkd-toolkit')
    );
    if (ok) reset.mutate();
  };

  return (
    <div className="space-y-4">
      <Alert variant="destructive" icon={AlertTriangle}>
        {__('This erases everything the toolkit has saved and reloads the page. You cannot undo it, so only use it right before you remove the theme or its companion plugin.', 'jkd-toolkit')}
      </Alert>

      <ul className="ml-1 space-y-1 text-sm text-muted-foreground">
        {getWipes().map((w) => (
          <li key={w} className="flex items-start gap-2">
            <Trash2 className="mt-0.5 size-3.5 shrink-0 text-destructive opacity-70" aria-hidden />
            <span>{w}</span>
          </li>
        ))}
      </ul>

      <Button variant="destructive" onClick={handleReset} disabled={reset.isPending}>
        {reset.isPending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <Trash2 className="size-4" aria-hidden />
        )}
        {reset.isPending ? __('Resetting...', 'jkd-toolkit') : __('Reset Data', 'jkd-toolkit')}
      </Button>
    </div>
  );
}
