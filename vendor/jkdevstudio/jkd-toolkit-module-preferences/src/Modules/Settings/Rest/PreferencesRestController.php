<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Settings\Rest;

use JkdToolkit\Api\AbstractRestController;
use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Core\UninstallRegistry;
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
 * Permission: nonce + manage_options (checkNonce). The module is base-tier - no
 * license gate. Pro-only fields (e.g. cache_ttl from module-hub-client) self-gate
 * by not registering themselves in non-Pro builds.
 */
class PreferencesRestController extends AbstractRestController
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
     * (base + Pro) in one coordinated pass - options (`<slug>_settings`,
     * legacy rows), Hub/cron transients, license state, demo locks, etc.
     *
     * Intended for users about to delete the theme/plugin who want a clean slate.
     * Destructive + irreversible - the SPA gates it behind a typed confirmation.
     */
    public function resetFramework(WP_REST_Request $request): WP_REST_Response
    {
        $registry = new UninstallRegistry();

        if (function_exists('do_action')) {
            do_action('jkd-toolkit/register_uninstall', $registry, $this->config);
        }

        $registry->fire();

        if (function_exists('wp_cache_flush')) {
            wp_cache_flush();
        }

        return $this->successResponse([
            'reset'   => true,
            'cleaned' => $registry->keys(), // which module callbacks ran
        ]);
    }
}
