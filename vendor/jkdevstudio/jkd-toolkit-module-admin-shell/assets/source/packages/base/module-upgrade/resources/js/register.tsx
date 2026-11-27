import { lazy } from 'react';
import { __ } from '@wordpress/i18n';
import { registerExtension } from '@/lib/extensions';
import { ProFeatureScreen } from '@/components/access/ProFeatureScreen';
import { PromoBar } from './PromoBar';
import { SidebarPromoBanner } from './SidebarPromoBanner';
import { DashboardPromoCard } from './DashboardPromoCard';
import { LockedFeatureCta } from './LockedFeatureCta';
import { getQuickActionTiles } from './lib/tiles';

const UpgradePage = lazy(() => import('./UpgradePage'));
const FreeVsProPage = lazy(() => import('./FreeVsProPage'));

// Marketing surfaces (Upgrade + Free-vs-Pro pages, promo bar, tiles, CTAs)
// register ONLY when the License module is absent - i.e. the JKD Theme Companion
// (the free theme on its own has no app). A bundled/Pro build ships the License
// module, so the whole marketing layer stays off even if this package happens
// to be compiled into the build. (Production bundled/Pro builds omit this
// package outright; this guard covers dev/combined builds.)
const licensePresent = window.__JKD_TOOLKIT__?.available_modules?.license === true;

if (!licensePresent) {
  registerExtension({
  topLevelRoutes: [
    { path: '/upgrade', Component: UpgradePage },
  ],
  routes: [
    { path: 'free-vs-pro', Component: FreeVsProPage },
    { path: 'upgrade/:feature', Component: ProFeatureScreen },
  ],
  promoBar: PromoBar,
  dashboardPromoCard: DashboardPromoCard,
  // The sidebar Upgrade button (SidebarCta) is not registered: with its dismiss
  // control beside it the pair read badly at the foot of the sidebar.
  railSections: [SidebarPromoBanner],
  quickActionTiles: getQuickActionTiles(),
  lockedFeatureCta: LockedFeatureCta,
  lockCopy: {
    title: __( 'Upgrade to unlock', 'jkd-toolkit' ),
    shortCta: __( 'Upgrade', 'jkd-toolkit' ),
    buttonLabel: __( 'Upgrade to Pro', 'jkd-toolkit' ),
  },
  // Locked Pro affordances (Quick Actions tiles, control gates) lead to the
  // dedicated Upgrade page; the sidebar promo banner links to Free-vs-Pro.
  // Free vs Pro has no sidebar entry: it is reached from the Upgrade page.
  lockRoute: '/upgrade',
  });
}
