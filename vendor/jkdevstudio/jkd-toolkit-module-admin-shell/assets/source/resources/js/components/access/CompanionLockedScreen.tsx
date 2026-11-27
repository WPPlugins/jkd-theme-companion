import { Loader2 } from 'lucide-react';
import { __, sprintf } from '@wordpress/i18n';
import { Button } from '@/components/ui/button';
import { GateShell } from '@/components/access/GateShell';
import { proName } from '@/lib/proName';
import { useCompanionInstall } from '@/lib/useCompanionInstall';

/**
 * The THIRD branch of the unified gate (see GateShell): license IS active, but
 * the per-theme Companion plugin - which delivers the Pro modules - is not yet
 * active. The feature is owned, the user just has to finish installing/activating
 * the Companion, so this is NOT a "license required" screen. It mirrors the
 * dashboard banner's install/activate action via the shared useCompanionInstall
 * hook, so the user can unlock right where they hit the wall.
 */
export function CompanionLockedScreen() {
  const { installing, busy, label, Icon, run } = useCompanionInstall();
  const pro = proName();

  return (
    <GateShell
      icon={Icon}
      tone="primary"
      title={sprintf(/* translators: %s: Pro plugin name */ __('%s required', 'jkd-toolkit'), pro)}
      description={
        installing
          ? sprintf(/* translators: %s: Pro plugin name */ __('Install %s to unlock this feature and the rest of the Pro toolkit.', 'jkd-toolkit'), pro)
          : sprintf(/* translators: %s: Pro plugin name */ __('%s is installed but not active. Activate it now to unlock this Pro feature.', 'jkd-toolkit'), pro)
      }
    >
      <Button onClick={run} disabled={busy} size="md">
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Icon className="size-4" aria-hidden />}
        {label}
      </Button>
    </GateShell>
  );
}
