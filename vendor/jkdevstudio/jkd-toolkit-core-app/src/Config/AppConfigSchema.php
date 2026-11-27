<?php

declare(strict_types=1);

namespace JkdToolkit\Config;

/**
 * Config keys that only the admin app uses: the license and version-control
 * blocks and the studio links behind them. Hooked on
 * `jkd-toolkit/config/schema`, which ConfigManager fires before it reads the
 * theme config.
 */
final class AppConfigSchema
{
    public static function apply(ConfigManager $config): void
    {
        $config->protectKeys(['license', 'version_control.companion_plugin']);

        $config->addTypes([
            'license.verify_interval'          => 'int',
            'license.grace_period'             => 'int',
            'version_control.check_interval'   => 'int',
            'version_control.companion_plugin' => 'string',
        ]);

        $config->addDefaults([
            // Filled from the Hub item info when the theme sets none.
            'links' => ['roadmap' => null],
            'license' => [
                'verify_interval' => 86400,   // 24h
                'grace_period'    => 259200,  // 72h
            ],
            'version_control' => [
                'companion_plugin' => '',
                'check_interval'   => 43200,  // 12h
            ],
        ]);

        // Studio-owned like the rest of config-default.php: a theme cannot
        // redeclare them. `{source_id}` is substituted by AppLinks.
        $config->addOverlay([
            'links' => [
                'customers_hub'      => 'https://hub.jkdevstudio.com/',
                'subscribe'          => 'https://jkdevstudio.com/subscribe/',
                'support_policy'     => 'https://jkdevstudio.com/support-policy/',
                // Per-page Knowledge Base articles, one `kb_<page>` key per page.
                'kb_license'         => 'https://hub.jkdevstudio.com/knowledge-base/licensing/activating-your-theme-license',
                'kb_tools'           => 'https://hub.jkdevstudio.com/knowledge-base/jkd-toolkit/exporting-and-importing-your-theme-settings',
                'kb_version_control' => 'https://hub.jkdevstudio.com/knowledge-base/jkd-toolkit/updating-your-theme-and-rolling-back-a-version',
                'kb_integrations'    => 'https://hub.jkdevstudio.com/knowledge-base/jkd-toolkit/installing-and-managing-plugin-integrations',
                'kb_ai'              => 'https://hub.jkdevstudio.com/knowledge-base/jkd-toolkit/setting-up-the-ai-assistant',
                'kb_fonts_library'   => 'https://hub.jkdevstudio.com/knowledge-base/jkd-toolkit/adding-fonts-to-your-site',
                'kb_demo_import'     => 'https://hub.jkdevstudio.com/knowledge-base/setup-guide/importing-a-demo-site',
                'kb_envato_limits'   => 'https://hub.jkdevstudio.com/knowledge-base/licensing/what-an-envato-license-covers',
                // Where an Envato customer upgrades their license or buys a direct one.
                'upgrade'            => 'https://hub.jkdevstudio.com/cabinet/product/{source_id}?tab=licenses',
                // "Rate us" for a site with an active license: the review tab of the product page.
                'rate_licensed'      => 'https://hub.jkdevstudio.com/cabinet/product/{source_id}?tab=review',
            ],
        ]);
    }
}
