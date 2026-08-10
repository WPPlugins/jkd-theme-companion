import { useMutation } from '@tanstack/react-query';
import { apiFetch } from '@/api/client';
import { useAppStore, type UpgradeCta } from '@/store/appStore';

interface DismissResponse {
  success: boolean;
  data: { dismissed_until: number | null };
}

/**
 * Resolve the toolkit-wide "Upgrade to Pro" URL.
 *
 * Single source of truth for every upgrade CTA (sidebar Upgrade-to-Pro button,
 * locked Pro-feature screen). The target comes solely from `upgrade_cta.url`
 * (emitted as `upgradeCta.url`) - a non-empty string resolves; an explicit
 * empty string ('') or absence means "hidden".
 *
 * Promo bars are deliberately NOT covered here - each promo carries its own
 * `cta_url`, independent of the global upgrade target.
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
 *   - the full upgradeCta config from window.__JKD_TOOLKIT__ (or null in 'pro' builds)
 *   - dismissedUntil (per-user 48h timestamp; null when not dismissed)
 *   - dismissed (derived boolean - bar should hide)
 *   - dismiss() (mutation that hits /upgrade-cta/dismiss and updates the store)
 *   - resolveUrl() (the upgrade URL from upgrade_cta.url)
 *
 * Used by:
 *   - PromoBar (hides when !enabled || !message || !url || dismissed)
 *   - SidebarPromoBanner (hides when !enabled || !banner.title || !url)
 *   - DashboardPromoCard (the dashboard License-block upsell)
 */
export function useUpgradeCta() {
  const cta = useAppStore((s) => s.upgradeCta);
  const dismissedUntil = useAppStore((s) => s.upgradeCtaDismissedUntil);
  const setDismissedUntil = useAppStore((s) => s.setUpgradeCtaDismissedUntil);

  const now = Math.floor(Date.now() / 1000);
  const dismissed = dismissedUntil !== null && dismissedUntil > now;

  const dismissMutation = useMutation({
    mutationFn: async () => {
      const res = await apiFetch<DismissResponse>('/upgrade-cta/dismiss', { method: 'POST' });
      return res.data.dismissed_until ?? null;
    },
    onSuccess: (ts) => setDismissedUntil(ts),
    onMutate: () => {
      // Optimistic: hide immediately, server confirms within milliseconds.
      setDismissedUntil(Math.floor(Date.now() / 1000) + 48 * 3600);
    },
  });

  const resolveUrl = (): string | null => {
    if (!cta) return null;
    if (cta.url === '') return null; // explicit opt-out
    return cta.url ?? null;
  };

  return {
    cta,
    dismissed,
    dismissedUntil,
    dismiss: () => dismissMutation.mutate(),
    isDismissing: dismissMutation.isPending,
    resolveUrl,
  };
}

export type { UpgradeCta };
