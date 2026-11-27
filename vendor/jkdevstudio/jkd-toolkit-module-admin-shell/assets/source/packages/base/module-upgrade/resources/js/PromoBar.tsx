import { X } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import { resolveIcon } from '@/lib/iconRegistry';
import { useDismissed } from '@/hooks/useDismissed';
import { useUpgradeCta } from './lib/upgradeCta';

/**
 * Global Upgrade-to-Pro Promo Bar.
 *
 * Hardcoded, single-purpose: there are no custom promos any more, just the
 * one global upgrade CTA. Content comes from window.__JKD_TOOLKIT__.upgradeCta
 * (set by AssetManager from top-level upgrade_cta config). Hidden when:
 *   - the License module ships (cta is null entirely), OR
 *   - !cta.enabled, OR
 *   - cta.message is empty (theme didn't supply long-form copy), OR
 *   - no upgrade URL resolves, OR
 *   - the current user dismissed the bar (key `promo-bar`).
 *
 * Styling: full width, brand accent background (`bg-primary`), placed at the top of the JkdToolkit SPA content
 * container (sits visually above WP native notices, which live outside the
 * SPA mount). Dismissal is permanent and per user: a bar that returns after a
 * while is a nag.
 */
export function PromoBar() {
  const { cta, resolveUrl } = useUpgradeCta();
  const { dismissed, dismiss } = useDismissed('promo-bar');

  if (!cta || !cta.enabled || !cta.message || dismissed) {
    return null;
  }
  const url = resolveUrl();
  if (!url) return null;

  return (
    <div
      data-utm-content="promo-bar"
      role="region"
      aria-label={__( 'Upgrade to Pro', 'jkd-toolkit' )}
      className="relative flex w-full items-center gap-3 bg-primary px-4 py-2 text-sm text-primary-foreground"
    >
      {(() => {
        const Icon = resolveIcon(cta.icon || 'Crown');
        return <Icon className="h-4 w-4 shrink-0" aria-hidden />;
      })()}
      <span className="flex-1 truncate">{cta.message}</span>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-7 items-center rounded-lg bg-white/15 px-3 text-sm font-medium text-white transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white/60"
      >
        {cta.label}
      </a>
      <button
        type="button"
        onClick={() => dismiss()}
        aria-label={__( 'Dismiss', 'jkd-toolkit' )}
        className="ml-1 rounded-lg p-1 text-white/80 transition-opacity hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
