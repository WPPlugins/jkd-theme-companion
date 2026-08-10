<?php

declare(strict_types=1);

namespace JkdToolkit\Support;

/**
 * Reader for WordPress's native update transients (`update_themes` /
 * `update_plugins`).
 *
 * This is the ONE place that knows their shape, because it is the ONE thing every
 * update surface must agree on: the transient is what `Theme_Upgrader` /
 * `Plugin_Upgrader` actually act on. A badge derived from anywhere else can
 * promise an update the upgrader then fails to find - so every "is there an
 * update, and which version" question in the framework resolves through here.
 *
 * PUC injects its own state into these transients on READ (via the
 * `site_transient_update_*` filter), so this returns the merged view - but only
 * in a request where the checkers were registered (admin / cron / REST / WP-CLI;
 * see UpdateService::registerContributed). It performs no network I/O: it is a
 * DB / object-cache read, safe on any status path.
 */
final class UpdateTransient
{
    /**
     * The `new_version` WordPress will act on for one item, or '' when no update
     * is pending.
     *
     * An entry exists in `response` only when a NEWER version is available, so a
     * non-empty return already means "update available" - there is no version
     * comparison for a caller to get wrong.
     *
     * @param 'update_themes'|'update_plugins' $transient
     * @param string $key Theme stylesheet, or plugin file relative to WP_PLUGIN_DIR.
     */
    public static function newVersion(string $transient, string $key): string
    {
        if ($key === '' || !function_exists('get_site_transient')) {
            return '';
        }

        $updates  = get_site_transient($transient);
        $response = is_object($updates) && isset($updates->response) && is_array($updates->response)
            ? $updates->response
            : [];

        $entry = $response[$key] ?? null;

        // Theme entries are arrays, plugin entries are stdClass - tolerate both.
        return is_object($entry)
            ? (string) ($entry->new_version ?? '')
            : (is_array($entry) ? (string) ($entry['new_version'] ?? '') : '');
    }
}
