<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Settings\Rest;

use JkdToolkit\Api\AppRestController;
use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Modules\Settings\SettingsModule;
use WP_REST_Request;
use WP_REST_Response;

/**
 * REST endpoints owned by the Preferences module.
 *
 *  GET  /settings        - { schema, values }
 *  POST /settings        - accepts { id => value } map; returns updated values
 *  POST /reset-framework - purge ALL framework data (Danger Zone)
 *
 * Permission: nonce + edit_theme_options (checkNonce) for /settings;
 * manage_options (checkSiteAdmin) for /reset-framework. No license gate. Fields
 * come from the `jkd-toolkit/preferences/register` filter, so a module's field
 * shows only in builds that ship that module.
 */
class PreferencesRestController extends AppRestController
{
    public function __construct(
        private readonly SettingsModule $settings,
        private readonly ConfigManager $config,
    ) {
        parent::__construct(null);
    }

    public function get(WP_REST_Request $request): WP_REST_Response
    {
        return $this->successResponse([
            'schema' => $this->settings->getSchema(),
            'values' => $this->settings->getSettings(),
        ]);
    }

    public function update(WP_REST_Request $request): WP_REST_Response
    {
        $params = $request->get_json_params();
        if (!is_array($params)) {
            $params = [];
        }

        return $this->successResponse([
            'schema' => $this->settings->getSchema(),
            'values' => $this->settings->saveSettings($params),
        ]);
    }

    /**
     * Danger Zone - purge ALL toolkit data.
     *
     * Reuses the SAME cleanup the uninstall path runs, but fires it at runtime.
     * That is strictly MORE complete than the real uninstall hook: at runtime
     * both the base theme AND the Companion plugin are loaded, so firing
     * `jkd-toolkit/register_uninstall` collects every module's cleanup callback
     * (base + Pro) in one coordinated pass - options (`<slug>_settings`),
     * Hub/cron transients, license state, demo locks, etc.
     *
     * Intended for users about to delete the theme/plugin who want a clean slate.
     * Destructive + irreversible - the SPA asks for a browser confirm first.
     */
    public function resetFramework(WP_REST_Request $request): WP_REST_Response
    {
        $cleaned = \JkdToolkit\Bootstrap::purge($this->config);

        if (function_exists('wp_cache_flush')) {
            wp_cache_flush();
        }

        return $this->successResponse([
            'reset'   => true,
            'cleaned' => $cleaned, // which module callbacks ran
        ]);
    }
}
