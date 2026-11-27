import { useAppStore } from '@/store/appStore';
import { useLicenseGate } from '@packages/module-license/resources/js/useLicenseGate';
import { isCompanionActive } from '@/lib/companion';
import { getExtensions } from '@/lib/extensions';

/** Why a Pro affordance reads as locked (drives copy + CTA target). */
export type ProLockReason = 'marketing' | 'license' | 'companion' | null;

/**
 * Single source of truth for "should this Pro affordance read as locked?".
 *
 * THREE conditions gate a Pro feature, and they must not be conflated:
 *  - **edition** (base vs pro): in base the upgrade-CTA payload is present;
 *    in a Pro build it is null.
 *  - **license-active**: only meaningful when the License module is loaded.
 *  - **Companion-active**: the per-theme Companion plugin actually DELIVERS the
 *    Pro modules. An active license alone is NOT enough - in a bundled theme the
 *    License module ships in the free theme, so the edition reads as `pro` and
 *    the license can be activated while the Companion is still missing/inactive.
 *    Until the Companion is active its modules aren't loaded and their routes
 *    404, so the feature must stay locked. `companion` is seeded only when the
 *    license is active, so this never fires in the unlicensed/base cases.
 *
 * The resolved states (the `reason`):
 *  - base (no License module): lock = the marketing affordance is allowed
 *    (upgrade-CTA present). The padlock leads to the marketing landing route
 *    contributed by the optional marketing module (the comparison page).
 *  - pro + unlicensed: `license` - padlock leads to the License page.
 *  - pro + licensed + Companion inactive: `companion` - padlock leads to the
 *    Dashboard (where the install/activate banner lives).
 *  - pro + licensed + Companion active: nothing locks.
 *
 * While the license status is still resolving nothing locks (avoids a padlock
 * flash on refresh), mirroring the sidebar's `showLock` rule.
 */
export function useProLock(): {
  shouldLock: boolean;
  marketing: boolean;
  lockHref: string;
  reason: ProLockReason;
} {
  const hasLicenseModule = useAppStore((s) => s.availableModules.license === true);
  const marketing = !!window.__JKD_TOOLKIT__?.upgradeCta;
  const { isActive, loading } = useLicenseGate();

  let reason: ProLockReason = null;
  if (!loading) {
    if (hasLicenseModule) {
      if (!isActive) {
        reason = 'license';
      } else if (!isCompanionActive()) {
        reason = 'companion';
      }
    } else if (marketing) {
      reason = 'marketing';
    }
  }

  const shouldLock = reason !== null;
  // The marketing landing target is owned by the optional marketing module - a
  // locked affordance leads to the dedicated Upgrade page (lockRoute), falling
  // back to its first nav item then the dashboard. The host carries no marketing
  // route literal.
  const ext = getExtensions();
  const marketingHref = ext.lockRoute ?? ext.navItems[0]?.item.to ?? '/';
  const lockHref =
    reason === 'marketing' ? marketingHref : reason === 'license' ? '/license' : '/';

  return { shouldLock, marketing, lockHref, reason };
}
