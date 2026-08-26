<?php

declare(strict_types=1);

namespace JkdToolkit\Support;

/**
 * Single source of truth for the free Lite companion plugin.
 *
 * The Lite companion is hosted on the wp.org plugin directory under the fixed
 * slug {@see self::SLUG}. Every surface that detects, links to, or installs it
 * resolves the slug from here.
 *
 * Install is native-by-slug: {@see self::installUrl()} points WordPress's core
 * installer at wp.org's package for the slug.
 */
final class LitePlugin
{
    /** The Lite companion wp.org plugin slug. */
    public const SLUG = 'jkd-theme-companion';

    public const STATE_ACTIVE    = 'active';
    public const STATE_INSTALLED = 'installed';
    public const STATE_MISSING   = 'missing';

    /** Main plugin file as WordPress addresses it: `jkd-theme-companion/jkd-theme-companion.php`. */
    public static function file(): string
    {
        return self::SLUG . '/' . self::SLUG . '.php';
    }

    /** Current Lite state: active | installed (on disk, inactive) | missing. */
    public static function state(): string
    {
        if (function_exists('is_plugin_active') && is_plugin_active(self::file())) {
            return self::STATE_ACTIVE;
        }
        if (defined('WP_PLUGIN_DIR') && file_exists(WP_PLUGIN_DIR . '/' . self::file())) {
            return self::STATE_INSTALLED;
        }
        return self::STATE_MISSING;
    }

    public static function isActive(): bool
    {
        return self::state() === self::STATE_ACTIVE;
    }

    /**
     * Native one-click install URL - WordPress downloads the Lite companion from
     * the wp.org plugin repo by slug and installs it. Requires the
     * `install_plugins` capability; returns '' otherwise. Installs only - the
     * native screen then asks the user to activate. For install + activate in one
     * click use {@see installActivateUrl()}.
     */
    public static function installUrl(): string
    {
        if (function_exists('current_user_can') && !current_user_can('install_plugins')) {
            return '';
        }
        $url = admin_url('update.php?action=install-plugin&plugin=' . self::SLUG);

        return function_exists('wp_nonce_url')
            ? wp_nonce_url($url, 'install-plugin_' . self::SLUG)
            : $url;
    }

    /**
     * One-click install + activate URL - an `admin-post.php` round-trip handled by
     * {@see \JkdToolkit\Services\LiteInstaller} that installs the Lite companion
     * from wp.org by slug and activates it, then returns to the dashboard.
     * Requires the `install_plugins` capability; returns '' otherwise.
     */
    public static function installActivateUrl(): string
    {
        if (function_exists('current_user_can') && !current_user_can('install_plugins')) {
            return '';
        }
        $url = admin_url('admin-post.php?action=jkd_toolkit_lite_install');

        return function_exists('wp_nonce_url')
            ? wp_nonce_url($url, 'jkd_toolkit_lite_install')
            : $url;
    }

    /**
     * Manual fallback for when the one-click round-trip fails: the native
     * plugin-install screen while the companion is missing, the Plugins screen
     * (where it can be activated by hand) once it is on disk.
     */
    public static function fallbackUrl(): string
    {
        if (self::state() === self::STATE_MISSING) {
            return self::installUrl();
        }

        return function_exists('current_user_can') && !current_user_can('activate_plugins')
            ? ''
            : admin_url('plugins.php');
    }
}
