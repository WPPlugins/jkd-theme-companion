import type { ComponentType, ReactNode } from 'react';
import type { RouteObject } from 'react-router';

export interface QuickActionTile {
  id: string;
  label: string;
  subtitle: string;
  icon: string;          // lucide icon name
  route: string;         // hash route without leading slash
  tiers: string[];       // 'base' | 'lite' | 'pro'
  baseOnly?: boolean;
  requires?: string;
  requiresLicense?: boolean;
}

export interface ExtensionNavItem {
  scopeId: string;       // target sidebar scope id
  item: {
    id: string;
    to: string;
    label: string;
    iconName: string;
    requires?: string;
    gated?: boolean;
    trailing?: ComponentType;
  };
}

export interface LockedFeatureCtaProps {
  feature: string;
  label: string;
  hasComparison: boolean;
  /**
   * 'button' (default) renders Upgrade-to-Pro as the prominent primary button.
   * 'link' renders it as an underlined link-style CTA - used where another
   * action is primary (e.g. the Install-JkdToolkit-Lite placeholder, where
   * installing Lite leads and upgrading is the secondary path).
   */
  emphasis?: 'button' | 'link';
}

export interface JkdToolkitExtensions {
  routes: RouteObject[];
  topLevelRoutes: RouteObject[];
  promoBar?: ComponentType;
  dashboardPromoCard?: ComponentType;
  /** Pinned CTA in the left navigation sidebar footer (the Upgrade-to-Pro button). */
  sidebarCta?: ComponentType;
  /** Product block above the sidebar's action buttons (module-hub-client, Pro only). */
  sidebarDock?: ComponentType;
  /**
   * Theme Options schema-driven sidebar navigation (dynamic pages + System
   * group). Owned by module-theme-options (Pro-only), so the host sidebar never
   * imports the module. Absent in Lite/base - the scope then shows only the
   * Customizer fallback, which the host passes in via `customizerSlot`.
   */
  themeOptionsSchemaNav?: ComponentType<{
    showLock: boolean;
    itemBaseClasses: string;
    customizerSlot: ReactNode;
  }>;
  railSections: ComponentType[];
  quickActionTiles: QuickActionTile[];
  lockedFeatureCta?: ComponentType<LockedFeatureCtaProps>;
  lockCopy?: { title: string; shortCta: string; buttonLabel: string };
  /**
   * Internal route a locked Pro affordance (Quick Actions tile, control gate)
   * navigates to - the dedicated Upgrade page. Distinct from the sidebar promo
   * banner, which links to the Free-vs-Pro comparison.
   */
  lockRoute?: string;
  navItems: ExtensionNavItem[];
}

const registry: JkdToolkitExtensions = {
  routes: [],
  topLevelRoutes: [],
  railSections: [],
  quickActionTiles: [],
  navItems: [],
};

export function registerExtension(part: Partial<JkdToolkitExtensions>): void {
  if (part.routes) registry.routes.push(...part.routes);
  if (part.topLevelRoutes) registry.topLevelRoutes.push(...part.topLevelRoutes);
  if (part.railSections) registry.railSections.push(...part.railSections);
  if (part.quickActionTiles) registry.quickActionTiles.push(...part.quickActionTiles);
  if (part.navItems) registry.navItems.push(...part.navItems);
  if (part.promoBar) registry.promoBar = part.promoBar;
  if (part.dashboardPromoCard) registry.dashboardPromoCard = part.dashboardPromoCard;
  if (part.sidebarCta) registry.sidebarCta = part.sidebarCta;
  if (part.sidebarDock) registry.sidebarDock = part.sidebarDock;
  if (part.themeOptionsSchemaNav) registry.themeOptionsSchemaNav = part.themeOptionsSchemaNav;
  if (part.lockedFeatureCta) registry.lockedFeatureCta = part.lockedFeatureCta;
  if (part.lockCopy) registry.lockCopy = part.lockCopy;
  if (part.lockRoute) registry.lockRoute = part.lockRoute;
}

export function getExtensions(): JkdToolkitExtensions {
  return registry;
}
