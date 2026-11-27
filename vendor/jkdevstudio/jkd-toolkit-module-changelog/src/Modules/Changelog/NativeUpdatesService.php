<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Changelog;

use JkdToolkit\Support\LitePlugin;
use JkdToolkit\Support\PluginUpgrade;
use JkdToolkit\Support\UpdateTransient;

/**
 * Native (wordpress.org) update surface.
 *
 * Reads WordPress's own update transients (`update_themes` / `update_plugins`)
 * for the active parent theme + the companion plugin and runs the native upgraders:
 * update if wp.org has a newer version, otherwise you are up to date. The parent
 * theme (`get_template()`) is the one checked and updated, as everywhere else in the
 * toolkit, so a child theme does not shadow it.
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
        $slug    = function_exists('get_template') ? (string) get_template() : '';
        $current = '';
        if (function_exists('wp_get_theme')) {
            $current = (string) wp_get_theme($slug)->get('Version');
        }

        $latest = UpdateTransient::newVersion('update_themes', $slug);

        return [
            'slug'             => $slug,
            'current'          => $current,
            'latest'           => $latest !== '' ? $latest : null,
            'update_available' => self::isNewer($current, $latest),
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

        $latest = UpdateTransient::newVersion('update_plugins', $file);

        return [
            'file'             => $file,
            'current'          => $current,
            'latest'           => $latest !== '' ? $latest : null,
            'update_available' => self::isNewer($current, $latest),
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
        if ($target === 'theme') {
            PluginUpgrade::loadUpgraderClasses();
            return $this->runUpgrade(
                static fn() => (new \Theme_Upgrader(new \Automatic_Upgrader_Skin()))
                    ->upgrade((string) get_template()),
                __('Theme updated.', 'jkd-toolkit'),
            );
        }

        if ($target === 'plugin') {
            $result = PluginUpgrade::run(
                LitePlugin::file(),
                __('There was no update to install, or it could not run.', 'jkd-toolkit'),
            );
            return $result['success']
                ? ['success' => true, 'message' => __('JKD Theme Companion updated.', 'jkd-toolkit')]
                : $result;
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

    /** Whether $latest is a strictly newer version than $current. */
    private static function isNewer(string $current, string $latest): bool
    {
        return $latest !== '' && ($current === '' || version_compare($current, $latest, '<'));
    }
}
