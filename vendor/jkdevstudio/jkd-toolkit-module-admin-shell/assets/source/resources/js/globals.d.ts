interface IconPackBootstrap {
  name: string;
  /**
   * `'svg'` (default) - `icons` is an `id => svg_string` map rendered inline.
   * `'font'` - an icon font; `icons` is a `name => ''` membership map and each
   * icon renders as `<i class>` from `class_template` (the font stylesheet is
   * enqueued in admin by the framework).
   */
  type?: 'svg' | 'font';
  /**
   * Map of `icon_id => svg_string` for SVG packs (or `name => ''` for font packs).
   * `null` for the built-in `lucide` pack (rendered via lucide-react on the client).
   */
  icons: Record<string, string> | null;
  /** Font packs only: class template, e.g. `'ti ti-{id}'` (`{id}` -> icon name). */
  class_template?: string;
}

declare global {
  interface Window {
    __JKD_TOOLKIT__: {
      nonce: string;
      rest_url: string;
      /** Site front-end URL ('View website' on the demo-import success screen). */
      home_url?: string;
      /**
       * Technical tier identifier - direct mirror of the PHP `edition` config
       * value ('base' | 'pro'). Pro-tier SPA code reads this to gate its UI
       * (`window.__JKD_TOOLKIT__.tier === 'pro'`). The base SPA never reads it -
       * tier-gating logic lives exclusively in Pro modules.
       */
      tier: 'base' | 'pro';
      /**
       * Origin of the jkdevstudio Hub, exposed so the License OAuth
       * postMessage listener can strictly validate `event.origin` before
       * accepting any activation payload.
       */
      hub_url: string;
      /**
       * Hub lists the item as given away. Seeded by the Pro License module only
       * while the site is not activated; the activation card warns about the
       * sign-in step. Absent in base builds.
       */
      license_item_free?: boolean;
      plugin_url: string;
      version: string;
      source_id: string;
      theme_name: string;
      /** Bare product name (config `name`, no " Pro" suffix). */
      theme_base_name?: string;
      theme_full_name: string;
      theme_version: string;
      /** Small theme mark (sidebar header / banner). Canonical `thumbnail` config key. */
      theme_thumbnail: string;
      /** Large wide preview screenshot for the welcome banner. */
      theme_preview_image: string;
      /**
       * Hardcoded Welcome Banner payload. Replaces the deprecated
       * `welcomeBanner.{description,cta_buttons}` config-driven shape.
       *   screenshot   - preview_image config override or wp_get_theme()
       *   name         - wp_get_theme()->get('Name') or config name
       *   description  - wp_get_theme()->get('Description') from style.css
       *   start_url    - always '#/theme-options'
       */
      welcome?: {
        screenshot: string;
        name: string;
        description: string;
        start_url: string;
      };
      available_modules: Record<string, boolean>;
      /**
       * Active translation plugin detected server-side by module-i18n - 'wpml'
       * or 'polylang', null/absent when neither is active. The Theme Options
       * i18n badge names the live translator and hides when this is null.
       */
      i18n_plugin?: 'wpml' | 'polylang' | null;
      is_dev: boolean;
      /** The current user can manage_options (site-admin-only actions). */
      site_admin?: boolean;
      /**
       * License status snapshot seeded by the Pro License module so the SPA
       * knows the license state synchronously on first paint - this removes the
       * brief locked-UI flash that otherwise showed before the async
       * /license/status request returned. Consumed as the React Query
       * initialData for the license status. Absent in base builds (no License
       * module) and whenever no seed is injected.
       */
      license?: {
        status: 'active' | 'inactive' | 'error' | 'expired' | 'grace_period' | 'blocked' | 'unverified';
        [key: string]: unknown;
      };
      /**
       * Companion-plugin state. Seeded by the License module ONLY when the
       * license is active, so its presence is the "show the install/activate
       * alert" signal. `slug` is the predictable `{theme-slug}-pro` name.
       */
      companion?: {
        state: 'active' | 'installed' | 'missing';
        slug: string;
        /** True when this licence cannot download the plugin (Envato Regular): upload it by hand. */
        manual?: boolean;
        upload_url?: string;
        /** Message of the last failed install/activate, '' when none. */
        last_error?: string;
      };
      /** Hub item payload - see the ItemInfo declaration in `resources/js/types/api.ts`. */
      itemInfo?: import('./types/api').ItemInfo;
      /**
       * Resource links surfaced by the Dashboard Quick Access widget.
       * Each link value is a string URL or null (link is suppressed).
       */
      resourceLinks?: {
        links: {
          docs: string | null;
          support: string | null;
          support_forum: string | null;
          rate: string | null;
          faq: string | null;
          roadmap: string | null;
          community: string | null;
          changelog: string | null;
          main_website: string | null;
          customers_hub: string | null;
          bug_report: string | null;
        };
      };
      /** Per-page Knowledge Base URLs from the `knowledge_base` config block. */
      knowledgeBase?: Record<string, string>;
      icon_packs?: Record<string, IconPackBootstrap>;
      /**
       * Global Upgrade-to-Pro CTA - single source of truth for every Upgrade
       * surface (sidebar bottom button, sidebar Promo Banner, global Promo
       * Bar). Present only in 'free' edition builds (null in 'pro'). `url`
       * is nullable - null/absent hides the button; an empty string means the
       * theme explicitly hid it. `message` powers the
       * Promo Bar; empty hides the bar. `banner` powers the sidebar Promo
       * Banner; empty title hides the banner. The animated beam highlight is
       * always ON for every Upgrade surface - no config knob.
       */
      upgradeCta?: {
        enabled: boolean;
        label: string;
        icon: string;
        url: string | null;
        direct_url: string | null;
        price: string;
        message: string;
        banner: {
          title: string;
          subtitle: string;
          image: string;
          features: string[];
        };
      } | null;
      /** Keys of the promo surfaces the current user dismissed for good. */
      dismissed?: string[];
      /**
       * Renew-support CTA - License page Renew button + "support expired" copy.
       * Emitted in every edition (relevant to licensed Pro users whose premium
       * support window lapsed).
       */
      renewSupport?: {
        enabled: boolean;
        label: string;
        url: string | null;
        message: string;
      } | null;
      /**
       * Purchase URL (`upgrade_cta.url`) surfaced on the License page as a
       * secondary "Buy a license" CTA for anyone who obtained the item without
       * a license. Emitted in EVERY edition (the License page lives in Pro
       * builds where the marketing `upgradeCta` is intentionally null); empty
       * when no URL is configured, which hides the CTA.
       */
      purchaseUrl?: string;
      /**
       * Locked Pro-feature teasers. Present only in 'free' edition builds
       * (null in 'pro'). Each entry renders as a dimmed, padlocked sidebar
       * item that routes to the shared upgrade screen (`/upgrade/:id`). The
       * `id` matches an `available_modules` slug so the sidebar can de-dupe a
       * teaser against a real nav item that happens to be present.
       */
      proTeasers?: Array<{
        id: string;
        label: string;
        icon: string;
        order: number;
        /**
         * When true the sidebar ENTRY itself is clickable with no padlock
         * (the user can enter to see what's offered); its sub-items still
         * carry locks. Default false = the whole entry is a locked teaser.
         */
        accessible?: boolean;
        /**
         * Module slug (matches `available_modules`) used to de-dupe the
         * teaser when the real module is present (dev/pro environments).
         */
        requires?: string;
        /** Locked child rows shown under the entry (e.g. Demo Import sub-pages). */
        subItems?: Array<{ label: string; icon?: string }>;
      }> | null;
      /**
       * Full Base/Lite/Pro comparison matrix - single source of truth for the
       * Upgrade page + Free-vs-Pro table. Each cell is a bool (check/cross) or
       * a string (custom label); `brief` flags the row for the short list.
       */
      features?: Array<{
        feature: string;
        base: boolean | string;
        lite: boolean | string;
        pro: boolean | string;
        brief: boolean;
      }> | null;
      /** Frequently-asked-questions pairs for the Upgrade page accordion. */
      faq?: Array<{ q: string; a: string }> | null;
      /**
       * JKD Theme Companion companion-plugin state, so the UI can tell whether the
       * generic freemium companion is missing/installed/active and surface the
       * matching install/activate CTA (`install_url` is the one-click
       * install+activate round-trip; `fallback_url` is the manual path offered
       * when that round-trip fails).
       */
      lite?: {
        state: 'active' | 'installed' | 'missing';
        install_url: string;
        fallback_url?: string;
      };
      /**
       * Pro Companion plugin presence on disk (freemium-safe). Lets the
       * dashboard CTAs prioritise activating an already-present Pro plugin over
       * any JKD Theme Companion prompt. `activate_url` is the native WP activate link.
       */
      pro_plugin?: { state: 'active' | 'installed' | 'missing'; activate_url: string };
      /**
       * Native-WP theme update signal (read from the `update_themes` site
       * transient - no Hub call, no marketplace reference). Drives the
       * "version available" notice on the Version Control page. Emitted in
       * both editions; only the (Pro) Version Control page renders it, while
       * free relies on the native Appearance -> Themes flow.
       */
      themeUpdate?: {
        update_available: boolean;
        current_version: string;
        new_version: string;
      } | null;
      /**
       * Free/Pro badge rendered next to the theme name in the sidebar
       * header. Resolved server-side from edition + a single filter so
       * the SPA stays edition-agnostic - null hides the badge entirely.
       * `variant` matches a Badge primitive variant ('info',
       * 'brand', 'success', 'warning', 'lite'). Any other value is shown as 'info'.
       */
      editionBadge?: { label: string; variant: string } | null;
      /**
       * WP Customizer URL (admin_url('customize.php')) opened by the Dashboard
       * "Customize" quick action - an external admin URL, not a hash route. The
       * Quick Actions grid itself is SPA-owned (no server-emitted list).
       */
      customize_url?: string;
      /**
       * Top-level Customizer pages (panels + panel-less sections) seeded by the
       * Customizer module - id, title, lucide icon name, short description, and a
       * native-Customizer deep-link URL (autofocus). The SPA renders them as
       * hotlinks in the gated Theme Options sidebar and as dashboard Quick Action
       * tiles, but ONLY when the Theme Options module is absent. Empty when the
       * theme declared no Customizer pages.
       */
      /** Theme Options module present but the theme registered no pages. */
      theme_options_empty?: boolean;
      /** Module slugs the theme switched off - hidden everywhere, never shown locked. */
      disabled_modules?: string[];
      /** Settings migrations (Pro module-migrations) the nav item stands for, and where each stands. */
      migrations?: Array<{ id: string; state: string; background: boolean }>;
      customizer_pages?: Array<{
        id: string;
        title: string;
        icon: string;
        description: string;
        url: string;
      }>;
      /**
       * Setup-progress payload seeded by the base onboarding module. Single
       * source of truth for the rail Setup checklist (SetupHealth) and the
       * dashboard Progress Badge. Steps come from the server (extensible via
       * the `jkd-toolkit/onboarding/steps` PHP filter); `pct` is derived from the
       * non-optional, non-locked steps so a base build can reach 100% on its
       * free steps. Used as React Query initialData for `GET /onboarding`.
       */
      onboarding?: {
        steps: Array<{
          id: string;
          label: string;
          description: string;
          gated: boolean;
          optional: boolean;
          done: boolean;
          route: string | null;
          icon: string;
        }>;
        completed: number;
        total: number;
        pct: number;
      };
    };
  }
}
export {};
