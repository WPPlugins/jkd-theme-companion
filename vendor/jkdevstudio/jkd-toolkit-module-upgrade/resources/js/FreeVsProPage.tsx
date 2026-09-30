import { Navigate } from 'react-router';
import { __ } from '@wordpress/i18n';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { resolveIcon } from '@/lib/iconRegistry';
import { useAppStore } from '@/store/appStore';
import { TierMatrix } from './TierMatrix';
import { useUpgradeCta } from './lib/upgradeCta';

/**
 * Full-width comparison page rendered inside AppLayout. The 3-column TierMatrix
 * caps its own width (920px); a closing upgrade banner sits below it at the same
 * width. Gated: the server emits `upgradeCta` ONLY when the License module is
 * absent - absence bounces licensed users home.
 */
export default function FreeVsProPage() {
  const features = useAppStore((s) => s.features);
  const { cta, resolveUrl } = useUpgradeCta();

  if (!cta) {
    return <Navigate to="/" replace />;
  }

  const hasRows = (features ?? []).length > 0;
  const upgradeUrl = cta.direct_url || resolveUrl();
  const Icon = resolveIcon(cta.icon || 'Crown');
  const message = cta.message || __('Get everything with Pro.', 'jkd-toolkit');

  return (
    <div data-utm-content="free-vs-pro" className="space-y-8">
      <PageHeader
        title={__('Free vs Pro', 'jkd-toolkit')}
        description={__(
          'See what comes with the free theme and what you get when you activate a Pro license.',
          'jkd-toolkit'
        )}
      />

      {hasRows ? (
        <>
          <TierMatrix variant="full" />

          {/* Closing upgrade banner - single line, same look as the top Promo Bar
              (WP admin theme color + a white pill button; no icon in the button). */}
          {upgradeUrl && (
            <div
              role="region"
              aria-label={__('Upgrade to Pro', 'jkd-toolkit')}
              className="jkd-slab [--slab-edge:var(--edge-brand)] flex w-full items-center gap-3 rounded-lg bg-primary px-4 py-2.5 text-sm text-primary-foreground"
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              <span className="flex-1 truncate">{message}</span>
              <a
                href={upgradeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-7 items-center rounded-lg bg-white/15 px-3 text-sm font-medium text-white transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white/60"
              >
                {cta.label || __('Upgrade to Pro', 'jkd-toolkit')}
              </a>
            </div>
          )}
        </>
      ) : (
        <EmptyState
          description={__(
            "The feature comparison isn't ready yet. Check back soon.",
            'jkd-toolkit'
          )}
        />
      )}
    </div>
  );
}
