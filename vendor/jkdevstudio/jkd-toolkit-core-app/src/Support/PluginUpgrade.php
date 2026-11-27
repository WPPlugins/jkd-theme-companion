<?php

declare(strict_types=1);

namespace JkdToolkit\Support;

/**
 * Upgrade one installed plugin to the version in the native `update_plugins`
 * transient, keeping it active.
 *
 * Uses Plugin_Upgrader::bulk_upgrade(), not upgrade(): upgrade() switches an
 * active plugin off before replacing it and leaves turning it back on to the
 * caller, so every in-app "Update" that used it left the plugin deactivated.
 * The bulk path is what the Plugins screen uses: the plugin stays active and
 * its activation hooks do not run again. The one shared path for the Pro
 * Companion, integrations and the Lite updater.
 */
final class PluginUpgrade
{
    /**
     * @return array{success: bool, message: string}
     */
    public static function run(string $pluginFile, string $fallback = 'Plugin update failed.'): array
    {
        self::loadUpgraderClasses();

        $pending = get_site_transient('update_plugins');
        if (!is_object($pending) || !isset($pending->response[$pluginFile])) {
            // bulk_upgrade() reports "nothing to do" as success; callers expect a failure.
            return ['success' => false, 'message' => $fallback];
        }

        $skin     = new \Automatic_Upgrader_Skin();
        $upgrader = new \Plugin_Upgrader($skin);
        $results  = $upgrader->bulk_upgrade([$pluginFile]);
        $result   = is_array($results) ? ($results[$pluginFile] ?? false) : $results;

        if (is_wp_error($result)) {
            return ['success' => false, 'message' => (string) $result->get_error_message()];
        }
        if (is_array($result) || $result === true) {
            return ['success' => true, 'message' => ''];
        }
        // The skin collects the real reason (download/unpack/filesystem) on failure.
        $errors = method_exists($skin, 'get_errors') ? $skin->get_errors() : null;
        if (is_wp_error($errors) && $errors->has_errors()) {
            return ['success' => false, 'message' => (string) $errors->get_error_message()];
        }
        return ['success' => false, 'message' => $fallback];
    }

    /** Load the WP upgrader bundle (Plugin_Upgrader + Theme_Upgrader) once. */
    public static function loadUpgraderClasses(): void
    {
        if (!defined('ABSPATH')) {
            return;
        }
        require_once ABSPATH . 'wp-admin/includes/file.php';
        require_once ABSPATH . 'wp-admin/includes/misc.php';
        require_once ABSPATH . 'wp-admin/includes/plugin.php';
        require_once ABSPATH . 'wp-admin/includes/class-wp-upgrader.php';
        if (!class_exists(\Plugin_Upgrader::class)) {
            require_once ABSPATH . 'wp-admin/includes/class-plugin-upgrader.php';
        }
        if (!class_exists(\Theme_Upgrader::class)) {
            require_once ABSPATH . 'wp-admin/includes/class-theme-upgrader.php';
        }
    }
}
