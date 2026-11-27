const wp = typeof window !== "undefined" ? window.wp : void 0;
const i18n = (wp == null ? void 0 : wp.i18n) ?? {};
const __ = i18n.__ ?? ((text) => text);
const _x = i18n._x ?? ((text) => text);
const _n = i18n._n ?? ((single, plural, number) => number === 1 ? single : plural);
i18n._nx ?? ((single, plural, number) => number === 1 ? single : plural);
const sprintf = i18n.sprintf ?? ((format, ...args) => {
  let i = 0;
  return format.replace(/%(\d+\$)?[sd]/g, (_m, pos) => {
    const idx = pos ? parseInt(pos, 10) - 1 : i++;
    return String(args[idx] ?? "");
  });
});
i18n.setLocaleData ?? (() => void 0);
i18n.isRTL ?? (() => false);
i18n.hasTranslation ?? (() => false);
const registry = {
  routes: [],
  topLevelRoutes: [],
  railSections: [],
  quickActionTiles: [],
  navItems: []
};
function registerExtension(part) {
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
function getExtensions() {
  return registry;
}
export {
  __ as _,
  _x as a,
  _n as b,
  getExtensions as g,
  registerExtension as r,
  sprintf as s
};
