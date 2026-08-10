<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Changelog;

use JkdToolkit\Support\LitePlugin;

/**
 * Native (wordpress.org) update surface.
 *
 * Reads WordPress's own update transients (`update_themes` / `update_plugins`)
 * for the active theme + the companion plugin and runs the native upgraders:
 * update if wp.org has a newer version, otherwise you are up to date.
 */
final class NativeUpdatesService
{
    /**
     * @return array{
     *   theme: array{slug: string, current: string, latest: ?string, update_available: bool},
     *   plugin: array{file: string, current: string, latest: ?string, update_available: bool, active: bool}
     * }
     */
    public function status(): array
    {
        return [
            'theme'  => $this->themeStatus(),
            'plugin' => $this->litePluginStatus(),
        ];
    }

    /**
     * @return array{slug: string, current: string, latest: ?string, update_available: bool}
     */
    private function themeStatus(): array
    {
        $slug    = function_exists('get_stylesheet') ? (string) get_stylesheet() : '';
        $current = '';
        if (function_exists('wp_get_theme')) {
            $current = (string) wp_get_theme()->get('Version');
        }

        $latest = null;
        $updates = function_exists('get_site_transient') ? get_site_transient('update_themes') : false;
        if (is_object($updates) && isset($updates->response[$slug]['new_version'])) {
            $latest = (string) $updates->response[$slug]['new_version'];
        }

        return [
            'slug'             => $slug,
            'current'          => $current,
            'latest'           => $latest,
            'update_available' => $latest !== null && $latest !== '' && $latest !== $current,
        ];
    }

    /**
     * @return array{file: string, current: string, latest: ?string, update_available: bool, active: bool}
     */
    private function litePluginStatus(): array
    {
        $file = LitePlugin::file();
        $this->loadPluginFns();

        $current = '';
        if (function_exists('get_plugins')) {
            $all = get_plugins();
            $current = isset($all[$file]['Version']) ? (string) $all[$file]['Version'] : '';
        }

        $latest  = null;
        $updates = function_exists('get_site_transient') ? get_site_transient('update_plugins') : false;
        if (is_object($updates) && isset($updates->response[$file]->new_version)) {
            $latest = (string) $updates->response[$file]->new_version;
        }

        return [
            'file'             => $file,
            'current'          => $current,
            'latest'           => $latest,
            'update_available' => $latest !== null && $latest !== '' && $latest !== $current,
            'active'           => function_exists('is_plugin_active') && is_plugin_active($file),
        ];
    }

    /**
     * Run the native upgrade for one artifact against the wp.org package recorded
     * in the update transient. Capability-checked by the caller.
     *
     * @return array{success: bool, message: string}
     */
    public function run(string $target): array
    {
        $this->loadUpgraderClasses();

        if ($target === 'theme') {
            return $this->runUpgrade(
                static fn() => (new \Theme_Upgrader(new \Automatic_Upgrader_Skin()))
                    ->upgrade((string) get_stylesheet()),
                __('Theme updated.', 'jkd-toolkit'),
            );
        }

        if ($target === 'plugin') {
            $file = LitePlugin::file();
            return $this->runUpgrade(
                static fn() => (new \Plugin_Upgrader(new \Automatic_Upgrader_Skin()))->upgrade($file),
                __('JKD Theme Companion updated.', 'jkd-toolkit'),
            );
        }

        return ['success' => false, 'message' => __('Unknown update target.', 'jkd-toolkit')];
    }

    /**
     * @param callable():mixed $upgrade
     * @return array{success: bool, message: string}
     */
    private function runUpgrade(callable $upgrade, string $okMessage): array
    {
        $result = $upgrade();

        if (is_wp_error($result)) {
            return ['success' => false, 'message' => $result->get_error_message()];
        }
        if ($result === false || $result === null) {
            return ['success' => false, 'message' => __('There was no update to install, or it could not run.', 'jkd-toolkit')];
        }

        return ['success' => true, 'message' => $okMessage];
    }

    private function loadPluginFns(): void
    {
        if (!function_exists('get_plugins') && defined('ABSPATH')) {
            require_once ABSPATH . 'wp-admin/includes/plugin.php';
        }
    }

    private function loadUpgraderClasses(): void
    {
        if (!class_exists('Plugin_Upgrader') && defined('ABSPATH')) {
            require_once ABSPATH . 'wp-admin/includes/file.php';
            require_once ABSPATH . 'wp-admin/includes/misc.php';
            require_once ABSPATH . 'wp-admin/includes/plugin.php';
            require_once ABSPATH . 'wp-admin/includes/class-wp-upgrader.php';
        }
    }
}
