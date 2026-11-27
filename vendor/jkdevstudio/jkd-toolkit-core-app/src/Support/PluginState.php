<?php

declare(strict_types=1);

namespace JkdToolkit\Support;

/**
 * Where a plugin stands on this site: active | installed | missing.
 */
final class PluginState
{
    public const ACTIVE    = 'active';
    public const INSTALLED = 'installed';
    public const MISSING   = 'missing';

    public static function of(string $pluginFile): string
    {
        if ($pluginFile === '') {
            return self::MISSING;
        }

        if (!function_exists('get_plugins') && defined('ABSPATH')) {
            require_once ABSPATH . 'wp-admin/includes/plugin.php';
        }

        if (function_exists('is_plugin_active') && is_plugin_active($pluginFile)) {
            return self::ACTIVE;
        }

        $installed = function_exists('get_plugins') ? array_keys(get_plugins()) : [];
        return in_array($pluginFile, $installed, true) ? self::INSTALLED : self::MISSING;
    }
}
