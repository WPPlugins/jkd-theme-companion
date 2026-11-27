<?php

declare(strict_types=1);

namespace JkdToolkit\Demo;

use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Demo\Pack\PackImportService;

/**
 * Everything the importer keeps on a site, removed on uninstall and Reset Data.
 *
 * Imported posts and media stay: undoing them is the rollback, which knows which
 * ones the user has edited since. Runs without the module booted, so it builds
 * what it needs from the config alone.
 */
final class DemoImportUninstall
{
    public static function run(ConfigManager $config): void
    {
        if ((string) $config->get('source_id', '') !== '') {
            $store = new PackImportService($config);
            $job   = $store->jobKey();

            delete_option($store->historyKey());
            delete_option($job);
            delete_option($store->parsedKey());
            delete_option($store->stepLockKey());
            self::deleteLike($job . '_snap_');
            self::deleteLike('_transient_' . PackImportService::PACK_CACHE_PREFIX . $config->get('source_id') . '_');
            self::deleteLike('_transient_timeout_' . PackImportService::PACK_CACHE_PREFIX . $config->get('source_id') . '_');
        }
        delete_transient(PackImportService::LOCK_KEY);

        wp_clear_scheduled_hook(PublicDemoCatalog::IMAGES_HOOK);
        (new PublicDemoCatalog($config))->forget();

        AdHocPack::purge();
    }

    /** Delete every option whose name starts with $prefix. */
    private static function deleteLike(string $prefix): void
    {
        global $wpdb;
        // phpcs:ignore WordPress.DB.DirectDatabaseQuery -- uninstall sweep of rows keyed per post / per pack.
        $wpdb->query($wpdb->prepare(
            "DELETE FROM {$wpdb->options} WHERE option_name LIKE %s",
            $wpdb->esc_like($prefix) . '%'
        ));
    }
}
