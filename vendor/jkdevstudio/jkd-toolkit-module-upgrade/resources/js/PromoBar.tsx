import { X } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import { resolveIcon } from '@/lib/iconRegistry';
import { useUpgradeCta } from './lib/upgradeCta';

/**
 * Global Upgrade-to-Pro Promo Bar.
 *
 * Hardcoded, single-purpose: there are no custom promos any more, just the
 * one global upgrade CTA. Content comes from window.__JKD_TOOLKIT__.upgradeCta
 * (set by AssetManager from top-level upgrade_cta config). Hidden when:
 *   - 'pro' edition build (cta is null entirely), OR
 *   - !cta.enabled, OR
 *   - cta.message is empty (theme didn't supply long-form copy), OR
 *   - no upgrade URL resolves, OR
 *   - the current user dismissed the bar within the last 48 hours.
 *
 * Styling: full width, WP primary color background (so it matches the
 * user's admin color scheme), placed at the top of the JkdToolkit SPA content
 * container (sits visually above WP native notices, which live outside the
 * SPA mount). Dismiss writes to user_meta with a 48h TTL - re-appears
 * after expiry by design.
 */
export function PromoBar() {
  const { cta, dismissed, dismiss, isDismissing, resolveUrl } = useUpgradeCta();

  if (!cta || !cta.enabled || !cta.message || dismissed) {
    return null;
  }
  const url = resolveUrl();
  if (!url) return null;

  return (
    <div
      role="region"
      aria-label={__( 'Upgrade to Pro', 'jkd-toolkit' )}
      className="relative flex w-full items-center gap-3 px-4 py-2 text-sm text-white shadow-sm"
      style={{ backgroundColor: 'var(--wp-admin-theme-color, #2271b1)' }}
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
        aria-label={__( 'Dismiss for 48 hours', 'jkd-toolkit' )}
        disabled={isDismissing}
        className="ml-1 rounded-lg p-1 text-white/80 transition-opacity hover:text-white disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
