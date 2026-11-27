import { useAppStore, type UpgradeCta } from '@/store/appStore';

/**
 * Resolve the toolkit-wide "Upgrade to Pro" URL.
 *
 * Single source of truth for every upgrade CTA (sidebar Upgrade-to-Pro button,
 * locked Pro-feature screen). The target comes solely from `upgrade_cta.url`
 * (emitted as `upgradeCta.url`) - a non-empty string resolves; an explicit
 * empty string ('') or absence means "hidden".
 *
 * Returns null when nothing resolves (callers hide their CTA).
 */
export function resolveUpgradeUrl(): string | null {
  const configured = window.__JKD_TOOLKIT__?.upgradeCta?.url;
  if (configured === '') return null; // explicit opt-out
  return configured || null;
}

/**
 * Single-source reach for the global Upgrade-to-Pro CTA.
 *
 * Returns:
 *   - the full upgradeCta config from window.__JKD_TOOLKIT__ (null when the License module ships)
 *   - resolveUrl() (the upgrade URL from upgrade_cta.url)
 *
 * Used by:
 *   - PromoBar (hides when !enabled || !message || !url)
 *   - SidebarPromoBanner (hides when !enabled || !banner.title || !url)
 *   - DashboardPromoCard (the dashboard License-block upsell)
 *   - FreeVsProPage + TierMatrix (the comparison page and its Upgrade button)
 *
 * Dismissal is not part of this hook: each surface reads its own key through
 * `useDismissed` (a promo hides for good once the user closes it).
 */
export function useUpgradeCta() {
  const cta = useAppStore((s) => s.upgradeCta);
  const resolveUrl = (): string | null => {
    if (!cta) return null;
    if (cta.url === '') return null; // explicit opt-out
    return cta.url ?? null;
  };

  return {
    cta,
    resolveUrl,
  };
}

export type { UpgradeCta };
