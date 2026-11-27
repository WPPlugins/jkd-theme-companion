import { __, sprintf } from '@wordpress/i18n';
import { Badge } from '@/components/ui/badge';
import { useOnboarding } from './useOnboarding';

/**
 * Compact setup-progress badge for the dashboard welcome block. The badge is
 * the metric (just the percent); the text beside it carries the context. Colour
 * tracks progress through the existing semantic Badge variants (no new tokens):
 * brand -> warning -> info -> success. At 100% the badge celebrates with an
 * emoji and the text becomes a congratulations line.
 */
export function OnboardingProgressBadge() {
  const { data } = useOnboarding();

  // No steps to track - render nothing rather than a meaningless 0%.
  if (data.total === 0) {
    return null;
  }

  const pct = data.pct;
  const complete = pct === 100;

  const variant: 'brand' | 'warning' | 'info' | 'success' =
    complete ? 'success' : pct >= 70 ? 'info' : pct >= 31 ? 'warning' : 'brand';

  const text = complete
    ? __('Nice work. Your site is fully set up.', 'jkd-toolkit')
    : sprintf(
        /* translators: %d: setup completion percentage */
        __("You've set up %d%% of your site.", 'jkd-toolkit'),
        pct
      );

  return (
    <div className="flex items-center gap-2.5">
      <Badge variant={variant}>{complete ? `🎉 ${pct}%` : `${pct}%`}</Badge>
      <span className="text-sm text-foreground">{text}</span>
    </div>
  );
}
