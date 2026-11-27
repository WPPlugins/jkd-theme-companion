import { _x } from '@wordpress/i18n';
import { Badge } from '@/components/ui/badge';
import { resolveIcon } from '@/lib/iconRegistry';
import { cn } from '@/lib/utils';

/**
 * Unified "PRO" chip - a filled pill in the brand color (--primary), led by the configured upgrade icon. The icon
 * comes from `upgrade_cta.icon` (default "Crown") via the shared icon registry -
 * never a hard-coded glyph - so a theme that customises its upgrade icon gets it
 * here too. The single affordance for marking a locked Pro feature.
 */
export function ProChip({ className }: { className?: string }) {
  // Global marketing-badge toggle: the PRO chip is a freemium upsell affordance.
  // It self-hides whenever the marketing layer is off (no upgradeCta payload =
  // bundled / Companion / licensed), so it is safe to drop anywhere without a
  // per-site edition check - the License module's presence elevates the edition
  // to 'pro', which nulls upgradeCta and disappears every chip at once.
  if (!window.__JKD_TOOLKIT__?.upgradeCta) {
    return null;
  }
  const Icon = resolveIcon(window.__JKD_TOOLKIT__?.upgradeCta?.icon || 'Crown');
  return (
    <Badge variant="default" size="sm" className={cn('gap-1', className)}>
      {/* Explicit size: the badge's `[&>svg]:size-3!` uses Tailwind v4 suffix
          syntax that no-ops under Tailwind 3.4, so the icon must size itself. */}
      <Icon size={12} className="shrink-0" aria-hidden="true" />
      {_x('PRO', 'edition badge', 'jkd-toolkit')}
    </Badge>
  );
}
