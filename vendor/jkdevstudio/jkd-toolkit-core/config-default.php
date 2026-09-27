<?php
/**
 * Toolkit-level BASE config (jkdevstudio-owned, NOT consumer-overridable).
 *
 * These values are identical for EVERY theme that ships JkdToolkit, so they live
 * here in the toolkit instead of being re-declared in each theme's
 * `jkd.config.php`. They are applied as an authoritative overlay in
 * ConfigManager::load() AFTER the consumer config + the open `jkd-toolkit/config`
 * filter, so a theme cannot change them (no point letting each theme set its
 * own studio website / shared support links / FAQ).
 *
 * Everything here ships in EVERY build (core is in every bundle) and is readable
 * by the free/Lite marketing layer (Upgrade + Free vs Pro pages, the Resources
 * list). Pro-only values (socials, the renew-support CTA) live in the Pro
 * layer's own `config-pro.php` (inside module-pro-bridge), so they never reach a
 * free/Lite vendor tree. Read through {@see \JkdToolkit\Config\ToolkitConfig}.
 *
 * Edit the URLs below to match the live jkdevstudio properties.
 *
 * @return array<string, mixed>
 */

declare(strict_types=1);

return [
    // Shared resource links surfaced in the Dashboard Resources list and the
    // Quick Access widget. Brand/studio links - the same for all themes.
    'links' => [
        // Studio's main marketing website. Rendered as "Our website".
        'main_website'  => 'https://jkdevstudio.com',
        // Customer area / purchases / downloads on the Hub. Rendered as
        // "Customers Hub" in the Resources list.
        'customers_hub' => 'https://hub.jkdevstudio.com/',
        // Technical support - ONE destination for every edition, ours. Reaching
        // it needs a Hub account, which is exactly why the free tier gets the
        // wp.org forum next to it rather than instead of it.
        'support'       => 'https://hub.jkdevstudio.com/support',
        // The theme's support forum on WordPress.org. Shown ONLY while the
        // License module is absent - a licensed or bundled customer has our own
        // support and has no reason to be sent to a public forum. `{slug}` is
        // substituted with the theme slug, so one default serves every product.
        'support_forum' => 'https://wordpress.org/support/theme/{slug}/',
        // Knowledge Base landing - the generic "Knowledge base" entry in the
        // Resources list (NOT per-theme; identical for every JkdToolkit theme).
        'knowledge_base' => 'https://hub.jkdevstudio.com/knowledge-base',
        // Bug reports - last entry in the Resources list. Points at Hub support
        // until a dedicated bug tracker exists; swap the URL here when it does.
        'bug_report'    => 'https://hub.jkdevstudio.com/support',

        // Per-page Knowledge Base articles (page-key => url), surfaced as the
        // PageHeader hint link. Each URL carries the article's OWN category -
        // they are not all under one bucket, and a stale category only survives
        // on Hub's 301, which is a redirect we do not own.
        //
        // FIVE OF THESE MOVED TO `jkd-toolkit` (2026-09-06). Hub's Knowledge Base
        // used to file by genre - a framework screen landed under Configuration,
        // Integration or Upgrade Guide depending on what the article was ABOUT -
        // so the pages that annotate this plugin's own screens were scattered
        // across four buckets. They are one surface and they are one category
        // now. The article slugs did not change; only the segment in front. Kept in the BASE overlay so they resolve in every
        // edition - base, JKD Theme Companion, and Pro alike (the per-module pages they
        // annotate, e.g. Integrations / AI / Fonts, exist in Lite + Pro).
        'kb_license'         => 'https://hub.jkdevstudio.com/knowledge-base/licensing/activating-your-theme-license',
        'kb_tools'           => 'https://hub.jkdevstudio.com/knowledge-base/jkd-toolkit/exporting-and-importing-your-theme-settings',
        'kb_version_control' => 'https://hub.jkdevstudio.com/knowledge-base/jkd-toolkit/updating-your-theme-and-rolling-back-a-version',
        'kb_integrations'    => 'https://hub.jkdevstudio.com/knowledge-base/jkd-toolkit/installing-and-managing-plugin-integrations',
        'kb_ai'              => 'https://hub.jkdevstudio.com/knowledge-base/jkd-toolkit/setting-up-the-ai-assistant',
        'kb_fonts_library'   => 'https://hub.jkdevstudio.com/knowledge-base/jkd-toolkit/adding-fonts-to-your-site',
        'kb_demo_import'     => 'https://hub.jkdevstudio.com/knowledge-base/setup-guide/importing-a-demo-site',
        // What an Envato licence does and does not include, and how to move to a
        // direct one. Linked under the Upgrade button on every Envato-limited
        // screen, so it is the article that has to be PUBLISHED before this
        // ships - it exists on Hub as a draft, which is a public 404.
        'kb_envato_limits'   => 'https://hub.jkdevstudio.com/knowledge-base/licensing/what-an-envato-license-covers',

        // Where an Envato customer goes to upgrade their licence or buy a direct
        // one. Framework-owned like the Hub URL: `{source_id}` is substituted
        // with the theme's own id, so one default serves every product. Like
        // every key here, a theme cannot override it from jkd.config.php.
        'upgrade'         => 'https://hub.jkdevstudio.com/cabinet/product/{source_id}?tab=licenses',

        // "Rate us" for a site with an ACTIVE licence: the review tab of the
        // product's Hub cabinet page, where a verified buyer can leave one.
        // Without a licence the theme's own `links.rate` is used instead (its
        // wp.org review page), and no value there hides the link.
        'rate_licensed'   => 'https://hub.jkdevstudio.com/cabinet/product/{source_id}?tab=review',
        // Our own support policy - what support covers and how long it lasts.
        // Every "renew support" affordance points here; the framework links no
        // marketplace pages.
        'support_policy'  => 'https://jkdevstudio.com/support-policy/',

        // Legal links surfaced on the Upgrade page footer + FAQ. Generic studio
        // policies, identical for every theme, shown in EVERY edition (the free
        // Upgrade page links them), so they live in the BASE overlay.
        'privacy_policy'  => 'https://jkdevstudio.com/privacy-policy',
        'terms_of_use'    => 'https://jkdevstudio.com/terms-conditions/',
        'refund_policy'   => 'https://jkdevstudio.com/refund-policy',
    ],

    // Upgrade-page FAQ (base/Lite edition only - shown when the License module is
    // absent). Generic framework copy, identical for every theme, so it lives
    // here and is NOT declared per-theme. The Upgrade page renders it as an
    // accordion; phrasing stays theme-agnostic ("Pro" / "the Pro plugin").
    'faq' => [
        [
            'q' => 'What do I get with Pro?',
            'a' => 'Pro unlocks the full toolkit: unlimited theme options, the header and footer builder, Custom Fields, custom font uploads, the AI assistant, white-label, the child-theme generator, version control with rollback, all plugin integrations, and premium support.',
        ],
        [
            'q' => 'How does JKD Theme Companion relate to Pro?',
            'a' => 'JKD Theme Companion is a free companion plugin that adds the functional pages kept out of the free theme (demo import, integrations, the fonts library, tools, and more). Pro is a separate paid plugin that builds on top and unlocks every premium feature. You do not need Lite to use Pro.',
        ],
        [
            'q' => 'How many sites can I use my license on?',
            'a' => 'Each purchase covers a single production site. You can deactivate a license from one site and activate it on another at any time from the License page.',
        ],
        [
            'q' => 'Will my settings carry over when I upgrade?',
            'a' => 'Yes. Your theme options, fonts, and content stay exactly as they are. Activating Pro only unlocks additional features - nothing you have already configured is reset.',
        ],
        [
            'q' => 'How do updates work?',
            'a' => 'Updates arrive through the native WordPress Updates screen once your license is active. Version control also lets you roll back to a previous version if you ever need to.',
        ],
        [
            'q' => 'Do you offer support and refunds?',
            'a' => 'Pro includes priority support. Refunds follow our standard refund policy - see the link in the page footer for the full terms.',
        ],
    ],
];
