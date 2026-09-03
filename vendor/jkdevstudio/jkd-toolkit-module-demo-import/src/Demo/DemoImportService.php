<?php

declare(strict_types=1);

namespace JkdToolkit\Demo;

use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Storage\OptionStorage;

/**
 * The demo module's shared, engine-agnostic services: the CATALOGUE, the import
 * SETTINGS, and the JOB (progress, cancel, rollback).
 *
 * It is deliberately NOT an importer any more. The WXR step machine that used to
 * live here - and the XmlParser and WxrExporter that fed it - has been deleted. The
 * only importer is {@see Pack\PackImportService} (typed JSON pack). Keeping a second,
 * unreachable engine around was actively harmful: it was the ONLY place `post_parent`,
 * term hierarchies, comments, authors and menus were handled, which made those
 * features look implemented when the shipping path had lost every one of them.
 *
 * What remains is what both the catalogue UI and the pack importer genuinely share:
 *
 *   - Catalogue: `getCatalog()` / `getDemoList()` - the typed listing the galleries
 *     render. Entries arrive via `jkd-toolkit/demo_import/hub_catalog`.
 *   - Settings: `getSettings()` / `saveSettings()` - import tuning, stored in
 *     `<slug>_settings.demo_import`.
 *   - Job: `getProgress()` / `cancel()` / `rollback()` plus the job/history/lock
 *     option keys. `rollback()` reads ONLY the ledger, so it undoes a pack import
 *     exactly as well as it undid a WXR one - including restoring posts the import
 *     overwrote, from their snapshot.
 *
 * `PackImportService` writes the same job shape and reuses the same keys, which is
 * why `/demo/progress`, `/demo/cancel` and `/demo/rollback` work unchanged.
 *
 * Hooks (theme integration surface, fired by the pack engine):
 *   - jkd-toolkit/demo_import/before_init    ($demoSlug)
 *   - jkd-toolkit/demo_import/after_terms    ($job)
 *   - jkd-toolkit/demo_import/after_media    ($job)
 *   - jkd-toolkit/demo_import/after_posts    ($job)
 *   - jkd-toolkit/demo_import/after_rewrite  ($job)
 *   - jkd-toolkit/demo_import/after_config   ($job)
 *   - jkd-toolkit/demo_import/complete       ($job)
 *   - jkd-toolkit/demo_import/rollback       ($job)
 */
class DemoImportService
{
    private const JOB_KEY_PREFIX     = 'JkdToolkit_import_job_';
    private const HISTORY_KEY_PREFIX = 'JkdToolkit_import_history_';
    private const LOCK_KEY           = 'JkdToolkit_demo_import_lock';
    private const STALE_THRESHOLD    = 120;

    public function __construct(
        private readonly ConfigManager     $config,
        // Active content types. Core registers `demos`; add-ons add the rest.
        // Null falls back to the full set for bare unit-test construction.
        private readonly ?DemoTypeRegistry $typeRegistry = null,
        // Optional so bare unit construction stays a one-liner.
        private readonly ?\JkdToolkit\Services\LoggerInterface $log = null,
    ) {}

    // -------------------------------------------------------------------------
    // Public API
    // -------------------------------------------------------------------------

    /** Full content-type set - the fallback when no registry is injected. */
    private const CATALOG_TYPES = ['demos', 'pages'];

    /** Plugin-carrying types - the fallback when no registry is injected. */
    private const REQUIRED_PLUGIN_TYPES = ['demos', 'pages'];

    /** @return list<string> The active content types. */
    private function catalogTypes(): array
    {
        return $this->typeRegistry?->types() ?? self::CATALOG_TYPES;
    }

    private function typeAcceptsPlugins(string $type): bool
    {
        return $this->typeRegistry !== null
            ? $this->typeRegistry->acceptsPlugins($type)
            : in_array($type, self::REQUIRED_PLUGIN_TYPES, true);
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function getDemoList(): array
    {
        $demos   = $this->config->get('demos', []);
        $history = get_option($this->historyKey(), []);
        if (!is_array($demos)) return [];
        if (!is_array($history)) $history = [];

        return array_map(static function (array $demo) use ($history): array {
            $demo['imported'] = in_array($demo['slug'] ?? '', $history, true);
            return $demo;
        }, $demos);
    }

    /**
     * Typed demo catalogue for the SPA galleries - one normalized list per
     * content type. Entries arrive via the `hub_catalog` filter; each is reduced
     * to the display shape and annotated with `imported` from history.
     *
     * @return array<string, list<array<string, mixed>>>
     */
    public function getCatalog(): array
    {
        $history = get_option($this->historyKey(), []);
        if (!is_array($history)) {
            $history = [];
        }

        $catalog = [];
        foreach ($this->catalogTypes() as $type) {
            // Entries arrive through the hub_catalog filter (public free +
            // authorized catalogues); empty when neither is wired.
            $entries = apply_filters('jkd-toolkit/demo_import/hub_catalog', [], $type);
            $entries = is_array($entries) ? $entries : [];

            $catalog[$type] = array_values(array_filter(array_map(
                fn($entry): ?array => is_array($entry)
                    ? $this->normalizeCatalogEntry($entry, $type, $history)
                    : null,
                $entries
            )));
        }

        return $catalog;
    }

    /**
     * Reduce a raw config entry to the base display shape. Accepts the canonical
     * field names (`thumbnail`, `url`, `required_plugins`) and the legacy aliases
     * (`preview`, `content_url`, `dependent_plugins`). Returns null for entries
     * with no slug.
     *
     * @param array<string, mixed> $entry
     * @param list<string>         $history
     * @return array<string, mixed>|null
     */
    private function normalizeCatalogEntry(array $entry, string $type, array $history): ?array
    {
        $slug = isset($entry['slug']) ? (string) $entry['slug'] : '';
        if ($slug === '') {
            return null;
        }

        $normalized = [
            'slug'        => $slug,
            'name'        => (string) ($entry['name'] ?? $slug),
            // Optional one-line subtitle shown under the card title.
            'subtitle'    => (string) ($entry['subtitle'] ?? ''),
            'category'    => (string) ($entry['category'] ?? ''),
            'thumbnail'   => (string) ($entry['thumbnail'] ?? $entry['preview'] ?? ''),
            'url'         => (string) ($entry['url'] ?? $entry['content_url'] ?? ''),
            // Optional public live-preview URL: when present the gallery card
            // shows a "Live demo" button next to Install. Accepted for every
            // content type. `preview_link` is a back-compat alias.
            'preview_url' => (string) ($entry['preview_url'] ?? $entry['preview_link'] ?? ''),
            'imported'    => in_array($slug, $history, true),
            // Hub-served demos have no public pack URL; the modal shows a
            // "downloading" state and calls POST /demo/download before analyze.
            'requires_download' => !empty($entry['hub']),
            // Whether the demo can be installed in this context: a direct pack url,
            // a Hub-authorized entry (signed download), or a free public entry
            // (fetched fresh, no license). Premium previews without access are
            // false - the card locks them behind Pro.
            'installable' => array_key_exists('installable', $entry)
                ? (bool) $entry['installable']
                : (!empty($entry['url']) || !empty($entry['content_url']) || !empty($entry['hub'])),
            // Listed, previewable, but not covered by this licence - an Envato
            // key gets the designs that shipped with the marketplace version and
            // not the ones published since. Distinct from `installable`, which
            // answers "is the Pro layer here at all": a locked design needs a
            // different licence, not a missing plugin, and the two must not
            // collapse into one padlock that says the wrong thing.
            'locked'      => !empty($entry['locked']),
            // WHY an entry is not installable, when the source said so:
            // 'pending' (no package file uploaded yet), 'preview' (anonymous
            // catalogue) or 'locked' (this licence does not cover it). The card
            // says a different sentence for each, so the reason has to survive
            // the trip to the SPA.
            'lock_reason' => (string) ($entry['lock_reason'] ?? ''),
        ];

        // required_plugins / required_integrations are meaningful only for demos +
        // pages. required_plugins points at WordPress.org-hosted plugins
        // (dependent_plugins is still accepted as a legacy alias); required_integrations
        // points at JkdToolkit's own integrations, declared by slug.
        if ($this->typeAcceptsPlugins($type)) {
            $plugins = $entry['required_plugins'] ?? $entry['dependent_plugins'] ?? [];
            $normalized['required_plugins'] = is_array($plugins) ? array_values($plugins) : [];

            $integrations = $entry['required_integrations'] ?? [];
            $normalized['required_integrations'] = is_array($integrations) ? array_values($integrations) : [];
        }

        return $normalized;
    }

    /** Import-tuning settings defaults (config) merged with user overrides. */
    private const SETTINGS_DEFAULTS = ['php_time_limit' => 0, 'batch_size' => 20];

    /**
     * Effective import-tuning settings: built-in defaults, overlaid by the
     * theme's `demo_import.settings` config, overlaid by the user's saved
     * overrides (in `<slug>_settings.demo_import`).
     *
     * @return array{php_time_limit:int, batch_size:int}
     */
    public function getSettings(): array
    {
        $configured = $this->config->get('demo_import.settings', []);
        $configured = is_array($configured) ? $configured : [];

        $stored = [];
        $storage = $this->settingsStorage();
        if ($storage !== null) {
            $saved = $storage->get('demo_import', '', []);
            $stored = is_array($saved) ? $saved : [];
        }

        $merged = array_merge(self::SETTINGS_DEFAULTS, $configured, $stored);

        return [
            'php_time_limit' => max(0, (int) ($merged['php_time_limit'] ?? 0)),
            'batch_size'     => max(1, (int) ($merged['batch_size'] ?? 20)),
        ];
    }

    /**
     * Persist user overrides for the import-tuning settings and return the new
     * effective set.
     *
     * @param array<string, mixed> $settings
     * @return array{php_time_limit:int, batch_size:int}
     */
    public function saveSettings(array $settings): array
    {
        $storage = $this->settingsStorage();
        if ($storage !== null) {
            $storage->set('demo_import', '', [
                'php_time_limit' => max(0, (int) ($settings['php_time_limit'] ?? 0)),
                'batch_size'     => max(1, (int) ($settings['batch_size'] ?? 20)),
            ]);
        }

        return $this->getSettings();
    }

    private function settingsStorage(): ?OptionStorage
    {
        $slug = (string) $this->config->get('slug', '');
        return $slug === '' ? null : new OptionStorage($slug);
    }

    /** The single `<slug>_settings` row key (theme options + integrations live here). */
    private function settingsOptionKey(): string
    {
        $slug = (string) $this->config->get('slug', '');
        return $slug === '' ? '' : $slug . '_settings';
    }

    /**
     * @return array<string, mixed>
     */
    public function getProgress(): array
    {
        $job = $this->loadJob();

        // Measured from the last WRITE, not from the start: every step saves the
        // job, so silence for the threshold means the runner really is gone. Keyed
        // on `started_at` this flagged any import that simply took longer than two
        // minutes - which a large pack on a slow host always does.
        $lastSeen = (int) ($job['updated_at'] ?? $job['started_at'] ?? 0);

        if (($job['status'] ?? '') === 'running'
            && $lastSeen > 0
            && ($lastSeen + self::STALE_THRESHOLD) < time()
        ) {
            // Interrupted, not failed: the id_map + ledger are preserved so the
            // partial import can be cleanly rolled back. The lock is released so a
            // fresh import (or a rollback) can proceed.
            $job['status']   = 'interrupted';
            $job['errors'][] = 'Import was interrupted (no progress for ' . self::STALE_THRESHOLD . 's). Roll back to undo the partial import.';
            delete_transient(self::LOCK_KEY);
            $job = $this->saveJob($job);
        }

        // Hide the heavy `parsed` payload from progress polling - React only
        // needs status / counters. Saves ~MB on every poll.
        unset($job['parsed']);
        return $job;
    }

    /**
     * @return array<string, mixed>
     */
    public function cancel(): array
    {
        $job = $this->loadJob();
        // Cancelling mid-run leaves a half-imported site, so the log has to say
        // where it stopped - "the demo looks wrong" months later reads very
        // differently once you can see it never finished.
        $this->log?->warning('Demo import: cancelled by the user', [
            'slug'     => (string) ($job['slug'] ?? ''),
            'step'     => (string) ($job['step'] ?? ''),
            'progress' => (int) ($job['processed'] ?? 0) . '/' . (int) ($job['total'] ?? 0),
        ]);

        $job['status'] = 'cancelled';
        delete_transient(self::LOCK_KEY);
        $saved = $this->saveJob($job);
        unset($saved['parsed']);
        return $saved;
    }

    public function rollback(): array
    {
        $job = $this->loadJob();
        $ledger = is_array($job['ledger'] ?? null) ? $job['ledger'] : [];

        $undone = ['posts' => 0, 'attachments' => 0, 'terms' => 0, 'comments' => 0, 'options' => 0, 'restored' => 0];

        // Posts the import OVERWROTE are the user's own content, so they are never in
        // ledger.posts (deleting them would be the opposite of a rollback). Restoring
        // them from the snapshot is the other half of that promise: without it a
        // rollback removes the demo, reports success, and leaves their original Home
        // page permanently replaced by the demo's version.
        foreach (($ledger['overwritten'] ?? []) as $postId => $snapshot) {
            if (!is_array($snapshot) || !is_array($snapshot['post'] ?? null)) {
                continue;
            }

            $restored = $snapshot['post'];
            $restored['ID'] = (int) $postId;

            if (is_wp_error(wp_update_post(wp_slash($restored), true))) {
                continue;
            }

            // The demo's meta was written over theirs; replace it wholesale with what
            // was there before, rather than merging the two.
            foreach (get_post_meta((int) $postId) as $key => $_values) {
                delete_post_meta((int) $postId, (string) $key);
            }
            foreach ((array) ($snapshot['meta'] ?? []) as $key => $values) {
                foreach ((array) $values as $value) {
                    add_post_meta((int) $postId, wp_slash((string) $key), wp_slash(maybe_unserialize($value)));
                }
            }

            $undone['restored']++;
        }

        foreach (($ledger['comments'] ?? []) as $commentId) {
            if (wp_delete_comment((int) $commentId, true)) {
                $undone['comments']++;
            }
        }
        foreach (($ledger['posts'] ?? []) as $postId) {
            if (wp_delete_post((int) $postId, true)) {
                $undone['posts']++;
            }
        }
        foreach (($ledger['attachments'] ?? []) as $attId) {
            if (wp_delete_attachment((int) $attId, true)) {
                $undone['attachments']++;
            }
        }
        foreach (($ledger['terms'] ?? []) as $entry) {
            // Entries: ['term_id' => int, 'taxonomy' => string]
            if (is_array($entry) && isset($entry['term_id'], $entry['taxonomy'])) {
                if (!is_wp_error(wp_delete_term((int) $entry['term_id'], (string) $entry['taxonomy']))) {
                    $undone['terms']++;
                }
            }
        }
        foreach (($ledger['options'] ?? []) as $key => $previous) {
            if ($previous === null) {
                delete_option((string) $key);
            } else {
                update_option((string) $key, $previous);
            }
            $undone['options']++;
        }

        $job['status']     = 'rolled_back';
        $job['rolled_back_at'] = time();
        $job['undone']     = $undone;
        $job['ledger']     = [
            'posts'       => [],
            'attachments' => [],
            'terms'       => [],
            'comments'    => [],
            'options'     => [],
            'overwritten' => [],
        ];

        // Drop the demo from history if it sits there.
        $history = get_option($this->historyKey(), []);
        if (is_array($history) && isset($job['demo_slug'])) {
            $history = array_values(array_diff($history, [$job['demo_slug']]));
            update_option($this->historyKey(), $history, autoload: false);
        }

        $this->log?->info('Demo import: rolled back', [
            'slug'  => (string) ($job['demo_slug'] ?? $job['slug'] ?? ''),
            'undone' => array_filter($undone, static fn($n): bool => (int) $n > 0),
        ]);

        delete_transient(self::LOCK_KEY);
        do_action('jkd-toolkit/demo_import/rollback', $job);
        $saved = $this->saveJob($job);
        unset($saved['parsed']);
        return $saved;
    }


    // -------------------------------------------------------------------------
    // State helpers
    // -------------------------------------------------------------------------

    private function jobKey(): string
    {
        return self::JOB_KEY_PREFIX . $this->config->get('source_id');
    }

    private function historyKey(): string
    {
        return self::HISTORY_KEY_PREFIX . $this->config->get('source_id');
    }

    /**
     * @return array<string, mixed>
     */
    private function loadJob(): array
    {
        $job = get_option($this->jobKey(), ['status' => 'idle']);
        if (!is_array($job)) $job = ['status' => 'idle'];
        // Defensive defaults for older rows from before the expanded schema.
        $job['id_map']   = $job['id_map']   ?? ['posts' => [], 'attachments' => [], 'terms' => [], 'comments' => []];
        $job['ledger']   = $job['ledger']   ?? ['posts' => [], 'attachments' => [], 'terms' => [], 'comments' => [], 'options' => []];
        $job['imported'] = $job['imported'] ?? ['posts' => 0, 'terms' => 0, 'media' => 0, 'menus' => 0, 'widgets' => 0, 'comments' => 0, 'rewritten' => 0];
        $job['errors']   = $job['errors']   ?? [];
        return $job;
    }

    /**
     * @param  array<string, mixed> $job
     * @return array<string, mixed>
     */
    private function saveJob(array $job): array
    {
        $job['updated_at'] = time();

        update_option($this->jobKey(), $job, autoload: false);
        return $job;
    }

}
