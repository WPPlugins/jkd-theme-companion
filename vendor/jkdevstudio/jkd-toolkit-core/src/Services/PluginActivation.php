<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

/**
 * Activates a plugin without letting it take over the screen.
 *
 * Many plugins answer their own activation with a trip to a setup wizard: some
 * redirect and `exit` straight from the activation hook, which kills a REST
 * request halfway (the SPA gets an admin page where it expected JSON), others
 * leave an `*_activation_redirect` transient that hijacks the next admin page
 * load. Both break a flow that activates plugins on the user's behalf, such as
 * a demo import.
 *
 * The activation hook itself still runs - an installer that creates tables and
 * pages has to - but inside the same frame WordPress's own AJAX activation uses:
 *   - `wp_doing_ajax()` reads true, the signal plugins already check to skip a
 *     redirect they cannot perform;
 *   - `wp_redirect` is a no-op, so a plugin that redirects anyway sends no header;
 *   - any transient with "redirect" in its name, and any option named like an
 *     activation redirect, that the activation CREATED is removed again.
 *
 * No plugin is named: the rule is the convention, not a list that goes stale.
 */
final class PluginActivation
{
    /** Returns null when the plugin is active afterwards, the error message otherwise. */
    public static function activate(string $pluginFile): ?string
    {
        if (!function_exists('activate_plugin') && defined('ABSPATH')) {
            require_once ABSPATH . 'wp-admin/includes/plugin.php';
        }

        if (is_plugin_active($pluginFile)) {
            return null;
        }

        $created = ['transient' => [], 'site_transient' => [], 'option' => []];

        $onTransient = static function (string $name) use (&$created): void {
            if (stripos($name, 'redirect') !== false) {
                $created['transient'][$name] = true;
            }
        };
        $onSiteTransient = static function (string $name) use (&$created): void {
            if (stripos($name, 'redirect') !== false) {
                $created['site_transient'][$name] = true;
            }
        };
        $onOption = static function (string $name) use (&$created): void {
            // Transient rows arrive here too; the transient hooks above own those.
            if (stripos($name, 'activation_redirect') !== false && !str_contains($name, '_transient_')) {
                $created['option'][$name] = true;
            }
        };

        $asAjax     = static fn(): bool => true;
        $noRedirect = static fn(): bool => false;

        add_action('setted_transient', $onTransient, 10, 1);
        add_action('setted_site_transient', $onSiteTransient, 10, 1);
        add_action('added_option', $onOption, 10, 1);
        add_filter('wp_doing_ajax', $asAjax, PHP_INT_MAX);
        add_filter('wp_redirect', $noRedirect, PHP_INT_MAX);

        ob_start();
        try {
            $result = activate_plugin($pluginFile);
        } finally {
            ob_end_clean();
            remove_action('setted_transient', $onTransient, 10);
            remove_action('setted_site_transient', $onSiteTransient, 10);
            remove_action('added_option', $onOption, 10);
            remove_filter('wp_doing_ajax', $asAjax, PHP_INT_MAX);
            remove_filter('wp_redirect', $noRedirect, PHP_INT_MAX);
        }

        foreach (array_keys($created['transient']) as $name) {
            delete_transient($name);
        }
        foreach (array_keys($created['site_transient']) as $name) {
            delete_site_transient($name);
        }
        foreach (array_keys($created['option']) as $name) {
            delete_option($name);
        }

        return is_wp_error($result) ? $result->get_error_message() : null;
    }
}
