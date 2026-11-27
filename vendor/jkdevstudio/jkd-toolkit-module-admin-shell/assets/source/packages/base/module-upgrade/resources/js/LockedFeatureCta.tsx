import { Link } from 'react-router';
import { ArrowRight, Crown } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import { Button } from '@/components/ui/button';
import { resolveUpgradeUrl } from './lib/upgradeCta';
import type { LockedFeatureCtaProps } from '@/lib/extensions';

/**
 * The marketing call-to-action for a locked Pro feature - the Upgrade-to-Pro
 * button plus an optional "Compare Free vs Pro" link. Rendered as the
 * registry's `lockedFeatureCta` slot inside the host's ProFeatureScreen, so the
 * upgrade route/literals live only in this (optional) marketing package: a build
 * without it shows a locked feature screen with no upsell.
 *
 * `feature` is accepted for parity with the slot contract; the CTA is the same
 * for every gated feature (one unified upsell, crown icon, no per-feature glyph).
 */
export function LockedFeatureCta({ feature, label, hasComparison, emphasis = 'button' }: LockedFeatureCtaProps) {
  const upgradeUrl = resolveUpgradeUrl();

  return (
    <>
      {upgradeUrl && (
        emphasis === 'link' ? (
          // Secondary path (e.g. the Install-JkdToolkit-Lite placeholder): link-style
          // with a persistent underline.
          <Button asChild variant="link" size="sm" className="underline" aria-label={label}>
            <a href={upgradeUrl} data-utm-content={`locked-${feature}`} target="_blank" rel="noopener noreferrer">
              {__( 'Upgrade to Pro', 'jkd-toolkit' )}
            </a>
          </Button>
        ) : (
          <Button asChild size="md" className="jkd-toolkit-upgrade-beam w-full sm:w-auto" aria-label={label}>
            <a href={upgradeUrl} data-utm-content={`locked-${feature}`} target="_blank" rel="noopener noreferrer">
              <Crown size={16} />
              {__( 'Upgrade to Pro', 'jkd-toolkit' )}
              <ArrowRight size={14} className="opacity-70" />
            </a>
          </Button>
        )
      )}
      {hasComparison && (
        <Button asChild variant="link" size="sm" className="underline">
          <Link to="/free-vs-pro">{__( 'Compare Free vs Pro', 'jkd-toolkit' )}</Link>
        </Button>
      )}
    </>
  );
}
