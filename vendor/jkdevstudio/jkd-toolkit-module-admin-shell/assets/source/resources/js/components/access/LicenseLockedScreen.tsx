import { Link } from 'react-router';
import { KeyRound } from 'lucide-react';
import { __, sprintf } from '@wordpress/i18n';
import { Button } from '../ui/button';
import { useLicenseGate } from '@packages/module-license/resources/js/useLicenseGate';
import { GateShell } from '@/components/access/GateShell';
import { useAppStore } from '@/store/appStore';
import { proName } from '@/lib/proName';

function getReasonCopy(): Record<string, { title: string; description: string }> {
  return {
    inactive: {
      title: __( 'License required', 'jkd-toolkit' ),
      description: __( 'Activate your license to unlock this feature.', 'jkd-toolkit' ),
    },
    unverified: {
      title: __( 'License required', 'jkd-toolkit' ),
      description: __( 'Activate your license to unlock this feature.', 'jkd-toolkit' ),
    },
    expired: {
      title: __( 'License expired', 'jkd-toolkit' ),
      description: __( 'Your license is no longer valid. Renew it to restore access.', 'jkd-toolkit' ),
    },
    blocked: {
      title: __( 'License blocked', 'jkd-toolkit' ),
      description: __( 'This license has been blocked. Contact support for details.', 'jkd-toolkit' ),
    },
    error: {
      title: __( 'License check failed', 'jkd-toolkit' ),
      description: __( 'We could not verify your license. Re-activate or try again later.', 'jkd-toolkit' ),
    },
  };
}

/**
 * The pro-unlicensed branch of the unified gate (see GateShell). Same shell as
 * the marketing ProFeatureScreen, "opposite" tone: a gray key icon, a
 * license-status title, and a single plain CTA to the License page (no beam).
 *
 * A bought theme whose Pro plugin is not on the site yet is missing the plugin,
 * not a license: it names the plugin, and the license is the step that installs
 * it. A license that expired, was blocked or failed its check keeps its own copy.
 */
export function LicenseLockedScreen() {
  const { status } = useLicenseGate();
  const proPluginActive = useAppStore((s) => s.availableModules.pro_bridge === true);
  const reasonCopy = getReasonCopy();
  const neverActivated = status === 'inactive' || status === 'unverified' || !reasonCopy[status];
  const copy = !proPluginActive && neverActivated
    ? {
        title: sprintf(/* translators: %s: Pro plugin name */ __('%s required', 'jkd-toolkit'), proName()),
        description: sprintf(
          /* translators: %s: Pro plugin name */
          __('This feature comes with %s. Activate your license to install it.', 'jkd-toolkit'),
          proName(),
        ),
      }
    : reasonCopy[status] ?? reasonCopy.inactive;

  return (
    <GateShell icon={KeyRound} tone="muted" title={copy.title} description={copy.description}>
      <Button asChild size="md" variant="primary">
        <Link to="/license">{__( 'Activate license', 'jkd-toolkit' )}</Link>
      </Button>
    </GateShell>
  );
}
