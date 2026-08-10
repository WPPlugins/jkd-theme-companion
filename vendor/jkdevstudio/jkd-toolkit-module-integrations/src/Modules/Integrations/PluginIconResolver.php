<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Integrations;

/**
 * Resolves the official icon URL for a wp.org plugin by its slug, so the
 * Integrations cards can show a "Requires: [logo] Name" row.
 *
 * The lookup hits wp.org's plugins_api (`plugin_information`), which is a remote
 * call, so results are cached in a transient (a WEEK by default). The returned
 * URL points straight at wp.org's own asset CDN (ps.w.org) - exactly what WP core
 * does on the plugin-install screen, so hotlinking it is sanctioned and needs no
 * local copy (only signed, expiring Hub images are cached locally, in the catalog
 * layer). Commercial plugins that are not on wp.org (e.g. WPML) resolve to null -
 * that NEGATIVE result is cached too (as a non-empty sentinel, so a persistent
 * object cache can't collapse it into a miss), so a missing icon never re-hammers
 * the API.
 * The cache naturally refreshes on TTL expiry; bump it sooner by passing a version
 * stamp (the integration or plugin version) which is folded into the cache key.
 */
final class PluginIconResolver
{
    private const TTL          = 604800; // 1 week, in seconds.
    private const CACHE_PREFIX = 'jkd_toolkit_intg_icon_';
    // Non-empty sentinel for the cached "not on wp.org / no icon" negative result.
    // An empty-string sentinel is unreliable: get_transient() cannot tell a stored
    // '' apart from a cache miss (esp. under a persistent object cache), so a null
    // result would re-hit the wp.org API on every request - a 404 storm for
    // off-directory plugins like WPML.
    private const NONE = "\0none";

    /**
     * Return the best icon URL for a wp.org plugin slug, or null when the plugin
     * is not on wp.org (or has no icon). `$stamp` busts the cache when it changes.
     */
    public static function resolve(string $slug, string $stamp = ''): ?string
    {
        $slug = function_exists('sanitize_key') ? sanitize_key($slug) : strtolower($slug);
        if ($slug === '' || !function_exists('get_transient')) {
            return null;
        }

        $key    = self::CACHE_PREFIX . md5($slug . '|' . $stamp);
        $cached = get_transient($key);
        // Cache hit: a non-empty string is either a real icon URL or the NONE
        // sentinel (no wp.org icon). A miss returns false, so we only fetch then.
        if (is_string($cached) && $cached !== '') {
            return $cached === self::NONE ? null : $cached;
        }

        $url = self::fetch($slug);
        set_transient($key, $url ?? self::NONE, self::TTL);

        return $url;
    }

    /**
     * One uncached wp.org lookup. Returns the highest-quality icon URL available.
     */
    private static function fetch(string $slug): ?string
    {
        if (!function_exists('plugins_api')) {
            $inc = ABSPATH . 'wp-admin/includes/plugin-install.php';
            if (!is_readable($inc)) {
                return null;
            }
            require_once $inc;
        }

        $info = plugins_api('plugin_information', [
            'slug'   => $slug,
            'fields' => ['icons' => true, 'sections' => false, 'short_description' => false],
        ]);

        if (function_exists('is_wp_error') && is_wp_error($info)) {
            return null;
        }

        $icons = is_object($info) && isset($info->icons) && is_array($info->icons)
            ? $info->icons
            : [];

        foreach (['svg', '2x', '1x', 'default'] as $size) {
            if (!empty($icons[$size]) && is_string($icons[$size])) {
                return function_exists('esc_url_raw') ? esc_url_raw($icons[$size]) : $icons[$size];
            }
        }

        return null;
    }
}
