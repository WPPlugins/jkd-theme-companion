<?php

declare(strict_types=1);

namespace JkdToolkit\Support;

/**
 * Refuses to update or replace a theme/plugin whose vendor/ links into the
 * toolkit's own sources (a development install).
 *
 * WordPress moves the old copy to wp-content/upgrade-temp-backup and later
 * deletes it recursively; its delete walks INTO symlinked directories, so a dev
 * copy's `vendor/jkdevstudio/*` links took the toolkit's package sources with it
 * (651 files, 2026-09-30, from an automatic update on a test site).
 *
 * Hooked on `upgrader_source_selection`, which every upgrade path passes before
 * anything is backed up or cleared: automatic updates, Update now, a rollback
 * (install over an existing copy) and WP-CLI.
 */
final class DevLinkGuard
{
    public static function register(): void
    {
        if (function_exists('add_filter')) {
            add_filter('upgrader_source_selection', [self::class, 'check'], 1, 4);
        }
    }

    /**
     * @param string|\WP_Error     $source
     * @param array<string, mixed> $hookExtra
     * @return string|\WP_Error
     */
    public static function check($source, $remoteSource = null, $upgrader = null, $hookExtra = [])
    {
        if (!is_string($source)) {
            return $source;
        }

        $type = isset($hookExtra['plugin']) ? 'plugin' : (isset($hookExtra['theme']) ? 'theme' : (string) ($hookExtra['type'] ?? ''));
        $root = match ($type) {
            'plugin' => defined('WP_PLUGIN_DIR') ? WP_PLUGIN_DIR : '',
            'theme'  => function_exists('get_theme_root') ? get_theme_root() : '',
            default  => '',
        };
        if ($root === '') {
            return $source;
        }

        $destination = rtrim($root, '/\\') . '/' . basename(rtrim($source, '/\\'));
        if (!self::isLinked($destination)) {
            return $source;
        }

        return new \WP_Error(
            'jkd_toolkit_dev_install',
            __('This copy is linked to the toolkit sources for development. Updating it would delete those sources. Switch it to a release install first.', 'jkd-toolkit')
        );
    }

    /** Whether a theme/plugin dir's vendor/jkdevstudio holds any symlink. */
    public static function isLinked(string $dir): bool
    {
        foreach (glob(rtrim($dir, '/\\') . '/vendor/jkdevstudio/*') ?: [] as $entry) {
            if (is_link($entry)) {
                return true;
            }
        }

        return false;
    }
}
