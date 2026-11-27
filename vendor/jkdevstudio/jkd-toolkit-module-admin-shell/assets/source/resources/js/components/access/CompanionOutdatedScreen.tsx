import { PackageX } from 'lucide-react';
import { __, sprintf } from '@wordpress/i18n';
import { GateShell } from '@/components/access/GateShell';
import { proName } from '@/lib/proName';

/**
 * The FOURTH branch of the unified gate (see GateShell): the license is active,
 * the Companion plugin is active, and the module that delivers this feature is
 * still absent. Nothing is locked - the installed plugin simply does not carry
 * it, which in practice means an old build.
 *
 * It exists because the alternative was worse than useless: this case used to
 * fall through to "License required", so a customer with a valid, verified
 * license was sent to the License page to fix a license that was fine. The
 * screen has no CTA on purpose - updating the plugin is the answer, and the
 * update surface itself ships in the missing set.
 */
export function CompanionOutdatedScreen() {
  const pro = proName();

  return (
    <GateShell
      icon={PackageX}
      tone="muted"
      title={__('This feature is not in your plugin yet', 'jkd-toolkit')}
      description={sprintf(
        /* translators: %s: Pro plugin name */
        __('Your license is active, but the installed %s does not include this feature. Update the plugin to get it.', 'jkd-toolkit'),
        pro
      )}
    />
  );
}
