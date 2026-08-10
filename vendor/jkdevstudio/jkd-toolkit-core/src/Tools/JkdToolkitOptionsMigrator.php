<?php

declare(strict_types=1);

namespace JkdToolkit\Tools;

use JkdToolkit\Storage\OptionStorage;

/**
 * Collapses legacy per-source_id `JkdToolkit_*_<sid>` wp_options rows into the
 * single-option layout introduced in the 1.0 refactor.
 *
 * Base-tier data is consolidated under namespaced buckets inside the
 * theme's single `<slug>_settings` row (wp.org one-option rule). Pro-tier
 * data, which the Companion plugin owns and which is not bound by the
 * wp.org rule, is moved to dedicated `_<slug>_*` options.
 *
 * The migrator is side-effect-safe by design:
 *   - it does NOT delete legacy keys (caller owns cleanup),
 *   - it writes a `<slug>_legacy_backup_<timestamp>` snapshot before any
 *     destination write so a botched run is recoverable.
 *
 * The caller (script wrapper or admin tool) is responsible for discovering
 * legacy options via wpdb and passing them as a flat map. Splitting
 * discovery from transformation keeps this class fully unit-testable
 * without a database connection.
 */
final class JkdToolkitOptionsMigrator
{
    /**
     * Routing table for legacy key prefixes.
     *
     * Each entry is either:
     *   - ['type' => 'base', 'path' => 'dot.path']   - write to OptionStorage
     *   - ['type' => 'pro',  'option' => 'wp_option_name']
     *
     * @var array<string, array{type: string, path?: string, option?: string}>
     */
    private array $routes;

    public function __construct(private readonly string $slug)
    {
        $this->routes = [
            // Base tier - collapsed into <slug>_settings
            'JkdToolkit_theme_options_' => ['type' => 'base', 'path' => 'options'],
            'JkdToolkit_fonts_library_' => ['type' => 'base', 'path' => 'fonts.library'],
            'JkdToolkit_fonts_usage_'   => ['type' => 'base', 'path' => 'fonts.usage'],
            'JkdToolkit_fonts_uploads_' => ['type' => 'base', 'path' => 'fonts.uploads'],
            'JkdToolkit_integrations_'  => ['type' => 'base', 'path' => 'integrations'],

            // Pro tier - separate per-feature options owned by the Companion plugin
            'JkdToolkit_settings_'                       => ['type' => 'pro', 'option' => "_{$slug}_preferences"],
            'JkdToolkit_license_'                        => ['type' => 'pro', 'option' => "_{$slug}_license"],
            'JkdToolkit_health_history_'                 => ['type' => 'pro', 'option' => "_{$slug}_health_history"],
            'JkdToolkit_onboarding_state_'               => ['type' => 'pro', 'option' => "_{$slug}_onboarding_state"],
            'JkdToolkit_onboarding_redirect_attempted_'  => ['type' => 'pro', 'option' => "_{$slug}_onboarding_redirect_attempted"],
        ];
    }

    /**
     * Migrate a flat map of legacy option_name -> value into the new layout.
     *
     * @param  array<string, mixed> $legacyOptions
     * @return array{migrated: array<string, string>, skipped: list<string>, backup: ?string}
     */
    public function migrate(array $legacyOptions): array
    {
        if ($legacyOptions === []) {
            return ['migrated' => [], 'skipped' => [], 'backup' => null];
        }

        // Snapshot before any write - keeps a single recoverable copy of the
        // exact input even if the new keys diverge during the rest of the run.
        $backupKey = $this->slug . '_legacy_backup_' . time();
        update_option($backupKey, $legacyOptions, autoload: 'no');

        $baseStorage = new OptionStorage($this->slug);
        $migrated    = [];
        $skipped     = [];

        foreach ($legacyOptions as $name => $value) {
            $route = $this->matchRoute($name);

            if ($route === null) {
                $skipped[] = $name;
                continue;
            }

            if ($route['type'] === 'base') {
                $baseStorage->set($route['path'], '', $value);
                $migrated[$name] = $route['path'];
            } else {
                update_option($route['option'], $value, autoload: 'no');
                $migrated[$name] = $route['option'];
            }
        }

        return [
            'migrated' => $migrated,
            'skipped'  => $skipped,
            'backup'   => $backupKey,
        ];
    }

    /**
     * Read all legacy `JkdToolkit_*` rows from wp_options via wpdb.
     *
     * @return array<string, mixed>
     */
    public function readLegacyOptions(\wpdb $wpdb): array
    {
        // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- intentional direct query; bulk options migration.
        $rows = $wpdb->get_results(
            "SELECT option_name, option_value FROM {$wpdb->options} "
            . "WHERE option_name LIKE 'JkdToolkit\\_%' ESCAPE '\\\\'",
            ARRAY_A,
        );

        $out = [];
        foreach ($rows ?: [] as $row) {
            $out[$row['option_name']] = maybe_unserialize($row['option_value']);
        }

        return $out;
    }

    /**
     * Map a legacy meta_key to its slug-aware replacement.
     *
     * Three patterns are recognised:
     *   - `_jkdcf_<id>`   -> `_<slug>_<id>`        (post/term meta - leading underscore)
     *   - `jkdcf_<id>`    -> `<slug>_<id>`         (user meta - no leading underscore)
     *   - `JkdToolkit_<key>`  -> `_<slug>_<key>` (post/term) or `<slug>_<key>` (user)
     *     - covers historical License/Onboarding usermeta keys.
     *
     * Returns `null` when the key does not match any known pattern (caller
     * should leave it alone). The mapper is type-aware because the leading-
     * underscore convention differs between user meta and post/term meta.
     */
    public function mapLegacyMetaKey(string $oldKey, string $type): ?string
    {
        $usesLeadingUnderscore = in_array($type, ['post', 'term'], true);
        $newPrefix             = $usesLeadingUnderscore ? '_' . $this->slug . '_' : $this->slug . '_';

        if ($usesLeadingUnderscore && str_starts_with($oldKey, '_jkdcf_')) {
            return $newPrefix . substr($oldKey, strlen('_jkdcf_'));
        }
        if ($type === 'user' && str_starts_with($oldKey, 'jkdcf_')) {
            return $newPrefix . substr($oldKey, strlen('jkdcf_'));
        }
        if (str_starts_with($oldKey, 'JkdToolkit_')) {
            return $newPrefix . substr($oldKey, strlen('JkdToolkit_'));
        }
        return null;
    }

    /**
     * Migrate a flat per-object meta map for testing.
     *
     * Production discovery + UPDATE happens in the wrapper script via wpdb;
     * this method exists so the routing rules can be exercised without
     * touching the database.
     *
     * @param  array<string, mixed> $legacyMeta  meta_key -> value
     * @return array{migrated: array<string, string>, skipped: list<string>}
     */
    public function migrateMetaMap(array $legacyMeta, string $type): array
    {
        $migrated = [];
        $skipped  = [];

        foreach ($legacyMeta as $oldKey => $value) {
            $newKey = $this->mapLegacyMetaKey($oldKey, $type);
            if ($newKey === null) {
                $skipped[] = $oldKey;
                continue;
            }
            $migrated[$oldKey] = $newKey;
        }

        return ['migrated' => $migrated, 'skipped' => $skipped];
    }

    /**
     * @return array{type: string, path?: string, option?: string}|null
     */
    private function matchRoute(string $optionName): ?array
    {
        foreach ($this->routes as $prefix => $route) {
            if (str_starts_with($optionName, $prefix)) {
                return $route;
            }
        }
        return null;
    }
}
