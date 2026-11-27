import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { useAppStore } from '@/store/appStore';
import { FeatureGate } from '@/components/access/ProFeatureScreen';

/**
 * Page-level gate keyed on MODULE PRESENCE (not the license). A gated feature's
 * page renders its real content once the delivering module is loaded, and the
 * shared `FeatureGate` placeholder when it is absent - which picks the right
 * screen by edition: Upgrade (the companion build), or activate-license / install
 * Companion (bundled).
 *
 * This is the counterpart to the sidebar's gated mirror: the padlocked nav entry
 * routes here, and this renders the matching placeholder so the click always
 * lands on a real screen instead of an empty page. Lite-delivered features need
 * no license, so once their module is present the page is fully usable; any
 * Pro-only sub-parts inside gate again with `FeatureGate`.
 */
export function ModuleGate({
  module,
  feature,
  children,
}: {
  /** `available_modules` slug that delivers this page. */
  module: string;
  /** Feature id for the placeholder copy (FEATURE_DETAILS key). */
  feature: string;
  children: ReactNode;
}) {
  const present = useAppStore((s) => s.availableModules[module] === true);
  // Switched off by the theme: there is nothing to unlock, so no placeholder.
  const disabled = useAppStore((s) => s.disabledModules.includes(module));
  if (disabled) {
    return <Navigate to="/" replace />;
  }
  if (!present) {
    return <FeatureGate feature={feature} />;
  }
  return <>{children}</>;
}
