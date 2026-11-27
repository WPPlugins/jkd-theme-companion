<?php

declare(strict_types=1);

namespace JkdToolkit\Support;

/**
 * Detector for a theme's premium Pro Companion plugin.
 *
 * The Pro Companion is a per-theme premium plugin (not on wp.org) whose slug is
 * the theme slug suffixed with `-pro` (e.g. `verba` -> `verba-pro`), with its
 * main file mirroring the slug ({@see self::file()}). This convention lets the
 * build detect a Companion present on disk even while it is inactive.
 *
 * Detection-only: there is no wp.org install path, only an activation affordance
 * ({@see self::activateUrl()}) for a Companion already on disk.
 */
final class ProPlugin
{
    public const STATE_ACTIVE    = 'active';
    public const STATE_INSTALLED = 'installed';
    public const STATE_MISSING   = 'missing';

    /** Main plugin file as WordPress addresses it: `<slug>-pro/<slug>-pro.php`. */
    public static function file(string $slug): string
    {
        $slug = trim($slug);
        return $slug === '' ? '' : "{$slug}-pro/{$slug}-pro.php";
    }

    /** Current state: active | installed (on disk, inactive) | missing. */
    public static function state(string $slug): string
    {
        $file = self::file($slug);
        if ($file === '') {
            return self::STATE_MISSING;
        }
        if (function_exists('is_plugin_active') && is_plugin_active($file)) {
            return self::STATE_ACTIVE;
        }
        if (defined('WP_PLUGIN_DIR') && file_exists(WP_PLUGIN_DIR . '/' . $file)) {
            return self::STATE_INSTALLED;
        }
        return self::STATE_MISSING;
    }

    /** Whether the Companion is present on disk (installed or active). */
    public static function exists(string $slug): bool
    {
        return self::state($slug) !== self::STATE_MISSING;
    }

    /**
     * Native activate URL for an already-installed Companion. Requires the
     * `activate_plugins` capability; returns '' otherwise (no install path - the
     * premium plugin is never on wp.org).
     */
    public static function activateUrl(string $slug): string
    {
        $file = self::file($slug);
        if ($file === '') {
            return '';
        }
        if (function_exists('current_user_can') && !current_user_can('activate_plugins')) {
            return '';
        }
        $url = admin_url('plugins.php?action=activate&plugin=' . rawurlencode($file));

        if (!function_exists('wp_nonce_url')) {
            return $url;
        }

        // wp_nonce_url() runs the URL through esc_url(), which HTML-encodes the
        // `&` separators to `&amp;`. This value is delivered as JSON to the SPA
        // and rendered as a React <a href>, where the entity is NOT decoded - the
        // browser then hands WordPress a `&amp;`-mangled nonce and rejects it
        // ("link expired"). Decode back to a raw URL for JS consumption.
        return html_entity_decode(
            wp_nonce_url($url, 'activate-plugin_' . $file),
            ENT_QUOTES
        );
    }
}
