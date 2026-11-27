import { __ } from '@wordpress/i18n';
import { Button } from '@/components/ui/button';
import { DismissButton } from '@/components/ui/dismiss-button';
import { useDismissed } from '@/hooks/useDismissed';
import { resolveIcon } from '@/lib/iconRegistry';
import { resolveUpgradeUrl } from './lib/upgradeCta';

/**
 * Sidebar "Upgrade to Pro" CTA - pinned just above the powered-by footer of the
 * left navigation sidebar. Contributed by the optional marketing module via the
 * extension registry, so the host sidebar carries no marketing literal.
 *
 * Config-driven via `window.__JKD_TOOLKIT__.upgradeCta` (label / icon / url, defined
 * under the top-level `upgrade_cta` block in jkd.config.php). The payload is
 * emitted ONLY when the License module is absent, so its presence is the gate -
 * paid users never see it. Within a marketing build it surfaces when:
 *   1. The CTA is enabled (config `enabled !== false`).
 *   2. An upgrade URL resolves - the config `upgrade_cta.url`. An empty-string
 *      `url` is an explicit "hide".
 *   3. The user has not dismissed it (key `sidebar-cta`, permanent, per user).
 */
export function SidebarCta() {
  const cfg = window.__JKD_TOOLKIT__?.upgradeCta;
  const { dismissed, dismiss } = useDismissed('sidebar-cta');
  if (!cfg || cfg.enabled === false || dismissed) return null;

  const href = resolveUpgradeUrl();
  if (!href) return null;

  const Icon = resolveIcon(cfg?.icon ?? 'Crown');
  const label = cfg?.label || __( 'Upgrade to Pro', 'jkd-toolkit' );

  return (
    // MD (36px), centered icon + label - unified with the info-sidebar
    // upgrade button. No trailing arrow on the navigation surface.
    <div className="mx-3 mb-3 flex items-center gap-1">
      <Button asChild size="md" className="min-w-0 flex-1 jkd-toolkit-upgrade-beam">
        <a href={href} data-utm-content="sidebar-cta" target="_blank" rel="noopener noreferrer">
          <Icon size={16} className="flex-shrink-0" />
          <span className="truncate">{label}</span>
        </a>
      </Button>
      <DismissButton onClick={dismiss} />
    </div>
  );
}
