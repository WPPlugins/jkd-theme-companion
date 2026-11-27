<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

/**
 * Clears framework cron events whose owner is no longer installed.
 *
 * A scheduled event outlives the code that scheduled it: the event is a row in
 * the `cron` option, while its custom recurrence and its handler live in a
 * module's PHP. Deactivate the plugin that owns a module and the refreshes it queued
 * stay behind - WP-Cron then tries to reschedule them, cannot resolve the
 * recurrence name, and logs `invalid_schedule` on every pass.
 *
 * Per-module uninstall cleanup does not cover this: it fires only when a plugin
 * is DELETED, and in a multi-consumer install (theme + companion + Pro) any one
 * of them can go away on its own.
 *
 * So core - present whenever any consumer is - reaps them. A prefixed hook that
 * nothing listens to has no owner left this request, and an event no handler
 * can service is dead weight. The reap is not destructive in the other
 * direction either: a returning owner reschedules its own event on admin_init.
 */
final class CronReaper
{
    /** Hook-name prefixes the framework owns. */
    private const PREFIXES = ['JkdToolkit_', 'jkd_toolkit_'];

    /**
     * Reap on `wp_loaded`: every module has attached its handlers by then, and
     * on a WP-Cron request it runs BEFORE the due events are dispatched, so an
     * orphan is gone before WP tries to reschedule it. Front-end requests are
     * skipped - reaping there would only put an option write on the hot path.
     */
    public static function register(): void
    {
        add_action('wp_loaded', [self::class, 'reap']);
    }

    public static function reap(): void
    {
        if (!is_admin() && !wp_doing_cron()) {
            return;
        }

        $cron = _get_cron_array();
        if (!is_array($cron)) {
            return;
        }

        $reaped = [];

        foreach ($cron as $events) {
            foreach (array_keys((array) $events) as $hook) {
                $hook = (string) $hook;

                if (isset($reaped[$hook]) || !self::isOurs($hook) || has_action($hook)) {
                    continue;
                }

                $reaped[$hook] = true;
                wp_clear_scheduled_hook($hook);
            }
        }
    }

    private static function isOurs(string $hook): bool
    {
        foreach (self::PREFIXES as $prefix) {
            if (str_starts_with($hook, $prefix)) {
                return true;
            }
        }

        return false;
    }
}
