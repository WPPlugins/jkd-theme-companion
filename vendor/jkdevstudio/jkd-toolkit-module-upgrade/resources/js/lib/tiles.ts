import { __ } from '@wordpress/i18n';
import type { QuickActionTile } from '@/lib/extensions';

/**
 * Quick-action tiles contributed by the marketing layer - the Free vs Pro
 * comparison and the dedicated Upgrade page. Both are base/Lite-only marketing
 * surfaces (no Pro equivalent), so they carry `baseOnly` and need no `requires`:
 * the registry is empty when this package is absent, so the host never has to
 * gate them.
 *
 * Built behind a getter so __() is never called at module top-level (lazy-chunk
 * TDZ safety) - QuickActionsCard merges the result at render.
 */
export function getQuickActionTiles(): QuickActionTile[] {
  return [
    {
      id: 'free-vs-pro',
      label: __('Free vs Pro', 'jkd-toolkit'),
      subtitle: __('Compare plans.', 'jkd-toolkit'),
      icon: 'GitCompareArrows',
      route: 'free-vs-pro',
      tiers: ['base', 'lite'],
      baseOnly: true,
    },
    {
      id: 'upgrade',
      label: __('Upgrade', 'jkd-toolkit'),
      subtitle: __('Get everything.', 'jkd-toolkit'),
      icon: 'Crown',
      route: 'upgrade',
      tiers: ['base', 'lite'],
      baseOnly: true,
    },
  ];
}
