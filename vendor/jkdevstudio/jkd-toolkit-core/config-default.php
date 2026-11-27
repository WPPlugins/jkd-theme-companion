<?php
/**
 * Toolkit-level base config (jkdevstudio-owned, NOT consumer-overridable).
 *
 * These values are identical for EVERY theme that ships JkdToolkit, so they live
 * here instead of being re-declared in each theme's `jkd.config.php`. They are
 * applied as an authoritative overlay in ConfigManager::load() AFTER the
 * consumer config + the open `jkd-toolkit/config` filter, so a theme cannot
 * change them. Read through {@see \JkdToolkit\Config\ToolkitConfig}.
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
        // Technical support page.
        'support'       => 'https://hub.jkdevstudio.com/support',
        // The theme's support forum on WordPress.org. No default: the board
        // exists only once the theme is listed on wp.org, and a generic
        // `wordpress.org/support/theme/{slug}/` is a 404 before that. A listed
        // theme sets it in jkd.config.php (`{slug}` is substituted).
        'support_forum' => null,
        // Knowledge Base landing - the generic "Knowledge base" entry in the
        // Resources list (NOT per-theme; identical for every JkdToolkit theme).
        'knowledge_base' => 'https://hub.jkdevstudio.com/knowledge-base',
        // Bug reports - last entry in the Resources list. Opens a new support
        // ticket with the product and the "bug report" category already chosen
        // (`{source_id}` is substituted; the plain support page when there is none).
        'bug_report'    => 'https://hub.jkdevstudio.com/cabinet/support?new=1&item={source_id}&category=bug_report',

        // Legal links: generic studio policies, identical for every theme.
        'privacy_policy'  => 'https://jkdevstudio.com/privacy-policy',
        'terms_of_use'    => 'https://jkdevstudio.com/terms-conditions/',
        'refund_policy'   => 'https://jkdevstudio.com/refund-policy',
    ],

];
