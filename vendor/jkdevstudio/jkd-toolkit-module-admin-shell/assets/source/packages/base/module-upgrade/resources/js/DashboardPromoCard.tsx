import { Link } from 'react-router';
import { Crown, KeyRound } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import { useUpgradeCta } from './lib/upgradeCta';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { DismissButton } from '@/components/ui/dismiss-button';
import { useDismissed } from '@/hooks/useDismissed';

/**
 * Dashboard license widget for BASE builds (no License module / no license
 * payload). It mirrors LicenseStatusCard's shape but, instead of deep-linking
 * to the License page, doubles as a Pro upsell: it states the license is
 * inactive and offers an "Upgrade to Pro" action. This keeps the Overview's
 * License block present in every edition - a marketing surface even where the
 * License module is absent.
 *
 * The button resolves to the configured upgrade URL (`useUpgradeCta`); when none
 * is set it falls back to the in-app Upgrade page so the CTA always
 * leads somewhere. The user can close the card for good (key `dashboard-card`).
 */
export function DashboardPromoCard() {
  const { cta, resolveUrl } = useUpgradeCta();
  const { dismissed, dismiss } = useDismissed('dashboard-card');
  const url = resolveUrl();
  const label = cta?.label || __('Upgrade to Pro', 'jkd-toolkit');

  if (dismissed) return null;

  return (
    <Card className="relative h-full" data-utm-content="dashboard-card">
      <DismissButton onClick={dismiss} className="absolute right-2 top-2" />
      <CardContent className="space-y-4">
        <div className="flex items-start gap-2.5">
          <KeyRound size={24} className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden />
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">{__('License inactive', 'jkd-toolkit')}</p>
            <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
              {__('Activate a license to get automatic updates, premium support and every Pro feature.', 'jkd-toolkit')}
            </p>
          </div>
        </div>

        <Button asChild variant="link" size="sm" className="h-auto justify-start p-0 underline underline-offset-4">
          {url ? (
            <a href={url} target="_blank" rel="noopener noreferrer">
              <Crown className="h-4 w-4" aria-hidden />
              {label}
            </a>
          ) : (
            <Link to="/upgrade">
              <Crown className="h-4 w-4" aria-hidden />
              {label}
            </Link>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
