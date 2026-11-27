import type { ReactNode } from 'react';
import { useLicenseGate } from '@packages/module-license/resources/js/useLicenseGate';
import { FeatureGate } from '@/components/access/ProFeatureScreen';

/**
 * Panel-level license gate for a Pro surface that should REPLACE its body when
 * the license is inactive (e.g. a Tools tab), as opposed to <ProGate> which
 * overlays individual controls.
 *
 * Transparent in two cases - so it is a no-op in a free build and for a licensed
 * Pro install:
 *   - no License module loaded (base) -> useLicenseGate reports isActive:true;
 *   - license active, or status still loading (avoids a flash).
 * Otherwise it renders the dry "activate your license" screen via FeatureGate.
 *
 * This keeps base-tier callers free of any explicit license check: they branch
 * only on module presence and delegate the license decision to this host-shell
 * component, which is inert unless the License module is present.
 */
export function LicenseGate({
  feature,
  children,
}: {
  feature?: string;
  children: ReactNode;
}) {
  const { isActive, loading } = useLicenseGate();
  if (isActive || loading) return <>{children}</>;
  return <FeatureGate feature={feature} variant="dry" />;
}
