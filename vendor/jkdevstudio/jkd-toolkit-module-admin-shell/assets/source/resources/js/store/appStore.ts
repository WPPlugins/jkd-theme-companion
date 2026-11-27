import { create } from 'zustand';

export interface UpgradeCtaBanner {
  title: string;
  subtitle: string;
  image: string;
  features: string[];
}

export interface UpgradeCta {
  enabled: boolean;
  label: string;
  icon: string;
  url: string | null;
  /** Direct checkout/payment link for the Upgrade page button; null -> url. */
  direct_url: string | null;
  /** Short price label shown on the Upgrade page (e.g. "$59"). */
  price: string;
  message: string;
  banner: UpgradeCtaBanner;
}

/** One row of the Base/Lite/Pro comparison matrix (top-level `features` payload). */
export interface FeatureRow {
  feature: string;
  base: boolean | string;
  lite: boolean | string;
  pro: boolean | string;
  /** Marks the row for the Upgrade-page short list. */
  brief: boolean;
}

/** One FAQ pair for the Upgrade-page accordion. */
export interface FaqItem {
  q: string;
  a: string;
}

/** One top-level Customizer page (panel or panel-less section) surfaced to the SPA. */
export interface CustomizerPage {
  id: string;
  title: string;
  /** Lucide icon name (resolved via the icon registry); '' falls back. */
  icon: string;
  description: string;
  /** Native-Customizer deep-link (customize.php?autofocus[...]). External URL. */
  url: string;
}

/** JKD Theme Companion companion-plugin install state + install URLs. */
export interface LiteState {
  state: 'active' | 'installed' | 'missing';
  /** One-click install + activate round-trip. */
  install_url: string;
  /** Manual path (native install screen / Plugins screen) when that fails. */
  fallback_url?: string;
}

/** Pro Companion plugin presence on disk + native activate URL (freemium-safe). */
export interface ProPluginState {
  state: 'active' | 'installed' | 'missing';
  activate_url: string;
}

export interface RenewSupport {
  enabled: boolean;
  label: string;
  url: string | null;
  message: string;
}

export interface Welcome {
  screenshot: string;
  name: string;
  description: string;
  start_url: string;
}

interface AppState {
  nonce: string;
  /**
   * Slug -> bool map of Pro modules whose PHP backing is registered in
   * the active container. Populated from window.__JKD_TOOLKIT__.available_modules.
   * Drives Sidebar visibility - entries whose `requires` key is false are
   * hidden entirely.
   */
  availableModules: Record<string, boolean>;
  /**
   * Top-level Customizer pages (panels + panel-less sections) with icon +
   * description + native-Customizer deep-link. Drives the gated Theme Options
   * sidebar hotlinks + the dashboard Quick Actions customizer tiles, shown only
   * when the Theme Options module is absent. Empty when none are registered.
   */
  customizerPages: CustomizerPage[];
  /** Theme Options module present, but the theme registered no pages. */
  themeOptionsEmpty: boolean;
  /** Module slugs the theme switched off - hidden everywhere, never shown locked. */
  disabledModules: string[];
  /**
   * Active translation plugin detected server-side ('wpml' | 'polylang'), or
   * null when neither is active. Drives the Theme Options i18n badge - it names
   * the live translator and hides entirely when no plugin is present.
   */
  i18nPlugin: 'wpml' | 'polylang' | null;
  themeName: string;
  /**
   * Bare product name from config (`name`), WITHOUT the " Pro" suffix that
   * `displayName()` adds in the Pro edition. Used to compose stable product
   * labels ("{base} Theme" / "{base} Pro Plugin") so an already-suffixed
   * themeName never double-appends ("Verba Pro Pro").
   */
  themeBaseName: string;
  themeFullName: string;
  themeVersion: string;
  themeLogo: string;
  themeThumbnail: string;
  themePreviewImage: string;
  /**
   * Hardcoded Welcome Banner payload - screenshot + style.css name/description
   * + the always-hardcoded /theme-options start route. Replaces the old
   * welcomeBanner.{description,cta_buttons} config-driven shape.
   */
  welcome: Welcome;
  /**
   * Global Upgrade-to-Pro CTA - single source of truth for every Upgrade
   * surface (sidebar bottom button, sidebar Promo Banner, Promo Bar). Null
   * in 'pro' edition builds (paid users see no upsell).
   */
  upgradeCta: UpgradeCta | null;
  /** Keys of the promo surfaces the current user dismissed for good. */
  dismissed: string[];
  /**
   * Base/Lite/Pro comparison matrix - single source of truth for the Upgrade
   * page + Free-vs-Pro table. Null when the bootstrap omits it.
   */
  features: FeatureRow[] | null;
  /** Upgrade-page FAQ pairs. Null when the bootstrap omits them. */
  faq: FaqItem[] | null;
  /**
   * JKD Theme Companion companion state, so the UI can surface the install/activate
   * CTA. Null when the bootstrap omits it (no Lite-aware build).
   */
  lite: LiteState | null;
  /**
   * Pro Companion plugin presence on disk - lets the dashboard CTAs prioritise
   * activating an already-present Pro plugin over any JKD Theme Companion prompt.
   */
  proPlugin: ProPluginState | null;
  /**
   * Renew-support CTA - drives the License page Renew button + "support
   * expired" copy. Emitted in every edition; null only if the bootstrap
   * predates this field.
   */
  renewSupport: RenewSupport | null;
  /**
   * Purchase URL (`upgrade_cta.url`) surfaced on the License page as a secondary
   * "Buy a license" CTA for anyone who obtained the item without a license.
   * Emitted in every edition; empty string hides the CTA.
   */
  purchaseUrl: string;
  /** Resource links resolved server-side: {docs,support,support_forum,rate,changelog,...}. */
  links: Record<string, string | null>;
  /**
   * Per-page Knowledge Base URLs resolved from the `knowledge_base` config block
   * (page-key -> url). Drives the static KB link under a page's subtitle.
   */
  knowledgeBase: Record<string, string>;
  sourceId: string;
  version: string;
  /** Site front-end URL, used by the demo-import "View website" success action. */
  homeUrl: string;
  /**
   * Free/Pro badge resolved server-side from `editionBadge` payload. Null
   * hides the sidebar badge entirely. `variant` maps to a Badge primitive
   * variant; SPA does NOT branch on edition itself.
   */
  editionBadge: { label: string; variant: string } | null;
  isDev: boolean;
  /** The current user can manage_options. */
  siteAdmin: boolean;
  sidebarMobileOpen: boolean;
  /** Off-canvas state for the right UtilityRail below the xl breakpoint. */
  railOpen: boolean;
  init: () => void;
  setSidebarMobileOpen: (open: boolean) => void;
  setRailOpen: (open: boolean) => void;
  setDismissed: (keys: string[]) => void;
}

const EMPTY_WELCOME: Welcome = { screenshot: '', name: '', description: '', start_url: '#/theme-options' };

export const useAppStore = create<AppState>((set) => ({
  nonce: '',
  availableModules: {},
  customizerPages: [],
  themeOptionsEmpty: false,
  disabledModules: [],
  i18nPlugin: null,
  themeName: '',
  themeBaseName: '',
  themeFullName: '',
  themeVersion: '',
  themeLogo: '',
  themeThumbnail: '',
  themePreviewImage: '',
  welcome: EMPTY_WELCOME,
  upgradeCta: null,
  dismissed: [],
  features: null,
  faq: null,
  lite: null,
  proPlugin: null,
  renewSupport: null,
  purchaseUrl: '',
  links: {},
  knowledgeBase: {},
  sourceId: '',
  version: '',
  homeUrl: '',
  editionBadge: null,
  isDev: false,
  siteAdmin: false,
  sidebarMobileOpen: false,
  railOpen: false,

  init() {
    const bootstrap = window.__JKD_TOOLKIT__;
    if (!bootstrap) return;
    set({
      nonce: bootstrap.nonce ?? '',
      availableModules: bootstrap.available_modules ?? {},
      customizerPages: bootstrap.customizer_pages ?? [],
      // A switched-off Theme Options reads like one with no pages: no entry anywhere.
      themeOptionsEmpty: bootstrap.theme_options_empty === true
        || (bootstrap.disabled_modules ?? []).includes('theme_options'),
      disabledModules: bootstrap.disabled_modules ?? [],
      i18nPlugin: bootstrap.i18n_plugin ?? null,
      themeName: bootstrap.theme_name ?? '',
      themeBaseName: bootstrap.theme_base_name ?? '',
      themeFullName: bootstrap.theme_full_name ?? bootstrap.theme_name ?? '',
      themeVersion: bootstrap.theme_version ?? '',
      themeLogo: bootstrap.theme_thumbnail ?? '',
      themeThumbnail: bootstrap.theme_thumbnail ?? '',
      themePreviewImage: bootstrap.theme_preview_image ?? '',
      welcome: bootstrap.welcome ?? EMPTY_WELCOME,
      upgradeCta: bootstrap.upgradeCta ?? null,
      dismissed: bootstrap.dismissed ?? [],
      features: bootstrap.features ?? null,
      faq: bootstrap.faq ?? null,
      lite: bootstrap.lite ?? null,
      proPlugin: bootstrap.pro_plugin ?? null,
      renewSupport: bootstrap.renewSupport ?? null,
      purchaseUrl: bootstrap.purchaseUrl ?? '',
      links: bootstrap.resourceLinks?.links ?? {},
      knowledgeBase: bootstrap.knowledgeBase ?? {},
      sourceId: bootstrap.source_id ?? '',
      version: bootstrap.version ?? '',
      homeUrl: bootstrap.home_url ?? '',
      editionBadge: bootstrap.editionBadge ?? null,
      isDev: bootstrap.is_dev ?? false,
      siteAdmin: bootstrap.site_admin ?? false,
    });
  },


  setSidebarMobileOpen(open: boolean) {
    set({ sidebarMobileOpen: open });
  },

  setRailOpen(open: boolean) {
    set({ railOpen: open });
  },

  setDismissed(keys: string[]) {
    set({ dismissed: keys });
    if (window.__JKD_TOOLKIT__) {
      window.__JKD_TOOLKIT__.dismissed = keys;
    }
  },
}));
