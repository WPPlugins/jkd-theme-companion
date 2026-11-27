import { __, sprintf } from '@wordpress/i18n';
import { Crown } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/store/appStore';
import { proName } from '@/lib/proName';
import { useDismissed } from '@/hooks/useDismissed';

/**
 * Companion-build alert above every app page (mounted in AppLayout): the Pro
 * plugin is on disk but not active, so the next step is to activate it.
 *
 * Only renders in the marketing layer (no License module). The Pro signal is the
 * `pro_plugin` payload (no Hub). The user can close it for good (`pro-activate-alert`).
 */
export function ProActivateAlert() {
  const proPlugin = useAppStore((s) => s.proPlugin);
  const freemium = !!window.__JKD_TOOLKIT__?.upgradeCta;
  const proAlert = useDismissed('pro-activate-alert');

  if (!freemium || proPlugin?.state !== 'installed' || !proPlugin.activate_url || proAlert.dismissed) {
    return null;
  }

  const pro = proName();
  return (
    <Alert variant="brand" dismissable onDismiss={proAlert.dismiss}>
      <Crown />
      <AlertDescription className="text-sm font-medium text-current">
        {sprintf(
          /* translators: %s: Pro plugin name */
          __('%s is installed but not active. Activate it to use the Pro features.', 'jkd-toolkit'),
          pro
        )}{' '}
        <Button
          asChild
          variant="link"
          className="h-auto p-0 align-baseline text-sm font-medium text-current underline underline-offset-2 hover:opacity-75"
        >
          <a href={proPlugin.activate_url}>{sprintf(/* translators: %s: Pro plugin name */ __('Activate %s', 'jkd-toolkit'), pro)}</a>
        </Button>
      </AlertDescription>
    </Alert>
  );
}
