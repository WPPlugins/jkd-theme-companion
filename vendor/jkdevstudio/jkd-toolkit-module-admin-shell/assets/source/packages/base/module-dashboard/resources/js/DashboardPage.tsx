import { __ } from '@wordpress/i18n';
import { WelcomeBanner } from './WelcomeBanner';
import { QuickActionsCard } from './QuickActionsCard';
import { MoreFromStudio } from './MoreFromStudio';
import { LicenseGraceCard } from './LicenseGraceCard';
import { LicenseStatusCard } from './LicenseStatusCard';
import { RailToggle } from '@/components/layout/RailToggle';
import { getExtensions } from '@/lib/extensions';
import { useDismissed } from '@/hooks/useDismissed';

/**
 * DashboardPage - the toolkit home (main content only).
 *
 * Renders the welcome banner, the License block, the SPA-owned Quick Actions
 * deep-link grid and the "More from jkdevstudio" row. The right-hand utility
 * rail (promo banner, Setup checklist, Resources) is mounted globally in
 * AppLayout as the unified <UtilityRail/>, shared across every content screen,
 * so the Dashboard does not compose its own rail here.
 *
 * The License block is its own labeled, fixed-width info card and renders in
 * EVERY edition: a build with the License payload shows the live activation
 * status (LicenseStatusCard, deep-links to the License page); a build without it
 * shows the upsell card contributed by the optional marketing module (registry
 * dashboardPromoCard slot). Quick Actions always renders as a separate
 * full-width block below it. When the user dismissed
 * the upsell card (key `dashboard-card`) the whole License block is skipped, so
 * no heading is left over an empty cell.
 */
export default function DashboardPage() {
  const hasLicense = !!window.__JKD_TOOLKIT__?.license;
  // The base-edition License-block upsell is contributed by the optional
  // marketing module (absent in licensed/Pro builds).
  const Promo = getExtensions().dashboardPromoCard;
  const { dismissed: promoDismissed } = useDismissed('dashboard-card');
  const showLicense = hasLicense || (!!Promo && !promoDismissed);

  return (
    <div className="@container/page flex flex-1 flex-col gap-8">
      <RailToggle className="self-end" />
      <WelcomeBanner />
      <LicenseGraceCard />
      {showLicense && (
        <section className="space-y-3" aria-label={__('License', 'jkd-toolkit')}>
          <h2 className="text-base font-medium leading-snug text-foreground">
            {__('License', 'jkd-toolkit')}
          </h2>
          <div className="w-full max-w-[400px]">
            {hasLicense ? <LicenseStatusCard /> : Promo ? <Promo /> : null}
          </div>
        </section>
      )}
      <QuickActionsCard />
      <MoreFromStudio />
    </div>
  );
}
