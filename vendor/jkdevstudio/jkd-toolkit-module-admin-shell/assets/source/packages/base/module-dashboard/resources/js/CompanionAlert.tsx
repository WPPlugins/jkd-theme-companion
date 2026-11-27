import { Loader2 } from 'lucide-react';
import { __, sprintf } from '@wordpress/i18n';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { proName } from '@/lib/proName';
import { useCompanionInstall } from '@/lib/useCompanionInstall';

/**
 * Companion-plugin install/activate alert (bundled / licensed builds only).
 *
 * The `companion` payload is seeded by the License module ONLY when the license
 * is active, so the presence of the payload IS the "show this" signal - no
 * edition / license check here. The alert nudges the user to install or activate
 * the per-theme Companion plugin:
 *   - state 'missing'   -> Install  (Hub signed-zip download + install + activate)
 *   - state 'installed' -> Activate (already on disk, just activate)
 *   - state 'active'    -> nothing to do, render null
 *
 * The action itself lives in the shared useCompanionInstall hook (the same one
 * the gated placeholder screen and the setup-checklist row use), so the flow is
 * identical everywhere.
 */
export function CompanionAlert() {
  const { state, installing, manual, busy, label, Icon, run } = useCompanionInstall();
  const lastError = window.__JKD_TOOLKIT__?.companion?.last_error ?? '';

  if (!state || state === 'active') {
    return null;
  }

  const pro = proName();

  return (
    <Alert variant="brand">
      <Icon />
      {/* The action reads as an inline, underlined link right after the copy -
          the alert stays a single calm sentence instead of a banner + button. */}
      <AlertDescription className="text-sm font-medium text-current">
        {manual
          ? sprintf(/* translators: %s: Pro plugin name */ __('Upload the %s zip from your Envato download to add premium demos and theme options.', 'jkd-toolkit'), pro)
          : installing
          ? sprintf(/* translators: %s: Pro plugin name */ __('Install %s to add premium demos, theme options, and updates.', 'jkd-toolkit'), pro)
          : sprintf(/* translators: %s: Pro plugin name */ __('%s is installed but not active. Activate it to use all Pro features.', 'jkd-toolkit'), pro)}{' '}
        {/* The action is an inline link that stays anchored while busy: the
            label never moves, a small spinner trails it, and the link itself
            just dims (disabled) - no absolute overlay that could overlap the
            preceding copy or shift the text. */}
        <Button
          variant="link"
          onClick={run}
          disabled={busy}
          className="h-auto p-0 align-baseline text-sm font-medium text-current underline underline-offset-2 hover:opacity-75"
        >
          {label}
        </Button>
        {busy && (
          <Loader2
            className="ml-1.5 inline-block size-3.5 animate-spin align-[-0.125em] text-current"
            aria-hidden="true"
          />
        )}
        {lastError && !manual && (
          <span className="mt-1 block font-normal opacity-80">
            {sprintf(/* translators: %s: error message */ __('Last attempt failed: %s', 'jkd-toolkit'), lastError)}
          </span>
        )}
      </AlertDescription>
    </Alert>
  );
}
