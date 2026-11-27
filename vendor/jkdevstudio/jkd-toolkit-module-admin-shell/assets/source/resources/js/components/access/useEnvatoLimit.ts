import { useAppStore } from '@/store/appStore';
import { useLicenseStatus } from '@packages/module-license/resources/js/useLicenseStatus';

/**
 * Single source of truth for "is this install on the Envato marketplace tier?".
 *
 * The marketplace (Regular) tier does not include integrations, automatic
 * updates, rollback, or demos published after the marketplace release. Every
 * surface that gates on it reads THIS hook, so the predicate lives in one place.
 *
 * Two rules that look like details and are not:
 *
 *  - **The tier is not the source.** An Envato-sourced key that was upgraded
 *    keeps `source: 'envato'` forever and only the tier moves, so gating on the
 *    source would lock out the customer who already paid to get out.
 *  - **It fails OPEN.** Only an active licence reporting `tier === 'regular'`
 *    reads as restricted. An unknown tier (a licence activated before Hub began
 *    reporting it and not yet re-verified) does not, because this is a marketing
 *    lock and Hub re-decides the real entitlement server-side on every update
 *    and download call. Guessing wrong here takes features away from a customer
 *    who paid for them.
 *
 * `updatesIncluded` is deliberately a separate answer read from Hub's own flag:
 * the entitlement ladder is Hub's to move, and it has moved once already.
 */
export function useEnvatoLimit(): {
  /** The licence is the Envato marketplace tier - restricted features apply. */
  restricted: boolean;
  /** 'regular' | 'premium' | 'agency' | 'free' | '' when unknown. */
  tier: string;
  /** Whether the licence includes automatic updates (true when unknown). */
  updatesIncluded: boolean;
  /** Where to send the customer to upgrade, or null when unconfigured. */
  upgradeUrl: string | null;
  /** The article explaining what an Envato licence covers, or null. */
  kbUrl: string | null;
} {
  const { data } = useLicenseStatus();
  const links = useAppStore((s) => s.links);
  const kb = useAppStore((s) => s.knowledgeBase);

  const tier = data?.tier ?? '';
  const active = data?.status === 'active' || data?.status === 'grace_period';

  return {
    restricted: active && tier === 'regular',
    tier,
    updatesIncluded: data?.automatic_updates ?? true,
    upgradeUrl: links.upgrade ?? null,
    kbUrl: kb.envato_limits ?? null,
  };
}
