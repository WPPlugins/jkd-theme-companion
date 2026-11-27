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
 *   - Catalogue: `getCatalog()` - the typed listing the galleries
 *     render. Entries arrive via `jkd-toolkit/demo_import/hub_catalog`.
 *   - Settings: `getSettings()` / `saveSettings()` - import tuning, stored in
 *     `<slug>_settings.demo_import`.
 *   - Job: `getProgress()` / `cancel()` / `rollback()` plus the job/history/lock
 *     option keys. `rollback()` reads ONLY the ledger, so it undoes a pack import
 *     - including restoring posts the import overwrote, from their snapshot.
 *
 * `PackImportService` writes the job and owns its keys; `/demo/progress`,
 * `/demo/cancel` and `/demo/rollback` read the same store through {@see store()}.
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
    private const LOCK_KEY        = Pack\PackImportService::LOCK_KEY;
    private const STALE_THRESHOLD = 120;

    private ?Pack\PackImportService $store = null;

    public function __construct(
        private readonly ConfigManager     $config,
        // Active content types. This module registers `demos`; add-ons add the rest.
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
     * Typed demo catalogue for the SPA galleries - one normalized list per
     * content type. Entries arrive via the `hub_catalog` filter; each is reduced
     * to the display shape and annotated with `imported` from history.
     *
     * @return array<string, list<array<string, mixed>>>
     */
    public function getCatalog(): array
    {
        $history = get_option($this->store()->historyKey(), []);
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
     * Reduce a raw catalogue entry to the base display shape. Returns null for
     * entries with no slug.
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
            'thumbnail'   => (string) ($entry['thumbnail'] ?? ''),
            // Small tile drawn beside the name (Hub's `thumbnail`), not the preview.
            'icon'        => (string) ($entry['icon'] ?? ''),
            'url'         => (string) ($entry['url'] ?? ''),
            // Optional public live-preview URL: when present the gallery card
            // shows a "Live demo" button next to Install. Accepted for every
            // content type.
            'preview_url' => (string) ($entry['preview_url'] ?? ''),
            'imported'    => in_array($slug, $history, true),
            // Hub-served demos have no public pack URL; analyze fetches the signed
            // pack through `resolve_pack`. The card reads this as "installable".
            'requires_download' => !empty($entry['hub']),
            // Whether the demo can be installed in this context: a direct pack url,
            // a Hub-authorized entry (signed download), or a free public entry
            // (fetched fresh, no license). Premium previews without access are
            // false - the card locks them behind Pro.
            'installable' => array_key_exists('installable', $entry)
                ? (bool) $entry['installable']
                : (!empty($entry['url']) || !empty($entry['hub'])),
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
        // pages. required_plugins points at WordPress.org-hosted plugins;
        // required_integrations points at JkdToolkit's own integrations, declared by slug.
        if ($this->typeAcceptsPlugins($type)) {
            $plugins = $entry['required_plugins'] ?? [];
            $normalized['required_plugins'] = is_array($plugins) ? array_values($plugins) : [];

            $integrations = $entry['required_integrations'] ?? [];
            $normalized['required_integrations'] = is_array($integrations) ? array_values($integrations) : [];
        }

        return $normalized;
    }

    /**
     * The catalogue reduced to what a script or an assistant picks from: slug, name,
     * whether it can be installed here, whether it was imported before.
     *
     * @return array<string, list<array{slug:string,name:string,installable:bool,imported:bool}>>
     */
    public function catalogSummary(): array
    {
        return array_map(
            static fn(array $entries): array => array_map(
                static fn(array $e): array => [
                    'slug'        => $e['slug'],
                    'name'        => $e['name'],
                    'installable' => $e['installable'] && !$e['locked'],
                    'imported'    => $e['imported'],
                ],
                $entries,
            ),
            $this->getCatalog(),
        );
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

    /**
     * @return array<string, mixed>
     */
    public function getProgress(): array
    {
        $job      = $this->store()->loadJob(false);
        $status   = (string) ($job['status'] ?? '');
        $stepLive = $this->stepActive();

        // Measured from the last WRITE, not from the start: every step saves the
        // job, so silence for the threshold means the runner really is gone. Keyed
        // on `started_at` this flagged any import that simply took longer than two
        // minutes - which a large pack on a slow host always does. A step that
        // still holds its lock is alive, however long one plugin install takes.
        $lastSeen = (int) ($job['updated_at'] ?? $job['started_at'] ?? 0);

        if ($status === 'running'
            && !$stepLive
            && $lastSeen > 0
            && ($lastSeen + self::STALE_THRESHOLD) < time()
        ) {
            // Interrupted, not failed: the id_map + ledger are preserved so the
            // partial import can be cleanly rolled back. The lock is released so a
            // fresh import (or a rollback) can proceed.
            $job['status']   = 'interrupted';
            $job['errors'][] = sprintf(
                /* translators: %d: seconds without progress. */
                __('Import was interrupted (no progress for %ds). Roll back to undo the partial import.', 'jkd-toolkit'),
                self::STALE_THRESHOLD,
            );
            delete_transient(self::LOCK_KEY);
            $job = $this->store()->saveJob($job);

            // The step that died is the one its request claimed. The job row names
            // the last step that SAVED - a step that dies before its first item
            // saves nothing, so the row still shows the finished step before it.
            $claimed = explode(':', (string) get_option($this->store()->stepLockKey(), ''), 3)[2] ?? '';

            // Nothing else reports a run that died: the request that was driving it
            // is gone, and its last log line reads like any other step.
            $this->log?->error('Demo import: interrupted', [
                'slug'       => (string) ($job['demo_slug'] ?? ''),
                'stage'      => $claimed !== '' ? $claimed : (string) ($job['step'] ?? ''),
                'saved_step' => (string) ($job['step'] ?? ''),
                'progress'   => (int) ($job['done'] ?? 0) . '/' . (int) ($job['total'] ?? 0),
                'report'     => 'demo_import_failed',
            ]);
        } elseif ($status !== 'running' && !$stepLive && get_transient(self::LOCK_KEY) !== false) {
            // A lock with no running job behind it (a request that died between
            // taking the lock and writing the row) refused every new import as
            // "already in progress" until it expired fifteen minutes later.
            delete_transient(self::LOCK_KEY);
        }

        // Hide the heavy `parsed` payload from progress polling - React only
        // needs status / counters. Saves ~MB on every poll.
        unset($job['parsed']);
        // Whether a request is inside a step right now. A long step (one big
        // plugin install) writes nothing for a minute, so silence alone does not
        // mean the run lost its driver - the gallery offers "Continue import" only
        // when nothing holds the step either.
        $job['step_live'] = $this->stepActive();
        return $job;
    }

    /**
     * The last import in the shape a script or an assistant reads: what ran, how
     * far it got, and every item that failed or reference that was dropped - not
     * only their counts, which tell nobody what to fix.
     *
     * Pass the job a step returned to read that instead of the stored row - a
     * process that ran the steps in children holds a stale copy in its option cache.
     *
     * @param  array<string,mixed>|null $job
     * @return array{status:string,demo:string,step:string,done:int,total:int,imported:array<string,int>,errors:list<mixed>,warnings:list<mixed>}
     */
    public function report(?array $job = null): array
    {
        $job ??= $this->getProgress();

        return [
            'status'   => (string) ($job['status'] ?? 'idle'),
            'demo'     => (string) ($job['demo_slug'] ?? ''),
            'step'     => (string) ($job['step'] ?? ''),
            'done'     => (int) ($job['done'] ?? 0),
            'total'    => (int) ($job['total'] ?? 0),
            'imported' => array_map('intval', (array) ($job['imported'] ?? [])),
            'errors'   => array_values((array) ($job['errors'] ?? [])),
            'warnings' => array_values((array) ($job['warnings'] ?? [])),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function cancel(): array
    {
        $job = $this->store()->loadJob(false);

        // Only a run can be stopped. Relabelling a finished import `cancelled`
        // made the gallery report a complete demo as stopped half-way.
        if (!in_array((string) ($job['status'] ?? ''), ['running', 'interrupted'], true)) {
            unset($job['parsed']);
            return $job;
        }

        // Cancelling mid-run leaves a half-imported site, so the log has to say
        // where it stopped - "the demo looks wrong" months later reads very
        // differently once you can see it never finished.
        $this->log?->warning('Demo import: cancelled by the user', [
            'slug'     => (string) ($job['demo_slug'] ?? ''),
            'step'     => (string) ($job['step'] ?? ''),
            'progress' => (int) ($job['done'] ?? 0) . '/' . (int) ($job['total'] ?? 0),
        ]);

        $job['status'] = 'cancelled';
        delete_transient(self::LOCK_KEY);
        $saved = $this->store()->saveJob($job);
        unset($saved['parsed']);
        return $saved;
    }

    /**
     * @return array<string, mixed>
     * @throws \RuntimeException While an import is still running.
     */
    public function rollback(): array
    {
        $job = $this->store()->loadJob(false);

        // Undoing a run that is still writing deletes its posts while the next
        // step adds more - and those land in a ledger the rollback just emptied.
        if ($this->stepActive() || ($job['status'] ?? '') === 'running') {
            throw new \RuntimeException(esc_html__('An import is still running. Stop it first, then roll back.', 'jkd-toolkit'));
        }

        $ledger = is_array($job['ledger'] ?? null) ? $job['ledger'] : [];
        $failed = 0;

        $undone = ['posts' => 0, 'attachments' => 0, 'terms' => 0, 'comments' => 0, 'options' => 0, 'restored' => 0];

        // Posts the import OVERWROTE are the user's own content, so they are never in
        // ledger.posts (deleting them would be the opposite of a rollback). Restoring
        // them from the snapshot is the other half of that promise: without it a
        // rollback removes the demo, reports success, and leaves their original Home
        // page permanently replaced by the demo's version.
        foreach (($ledger['overwritten'] ?? []) as $postId => $snapshot) {
            // Kept in its own row. A job written by an earlier release still holds
            // the snapshot inline - read that too, or its rollback loses the page.
            $snapKey  = Pack\PackImportService::snapshotKey($this->store()->jobKey(), (int) $postId);
            $snapshot = is_array($snapshot) ? $snapshot : get_option($snapKey, null);
            if (!is_array($snapshot) || !is_array($snapshot['post'] ?? null)) {
                continue;
            }

            $restored = $snapshot['post'];
            $restored['ID'] = (int) $postId;

            // The snapshot is this site's own content, already saved once by whoever
            // could. Under kses a site admin's rollback stripped the iframes and SVG a
            // network admin had written into the page it restores.
            $kses = function_exists('kses_remove_filters') && has_filter('content_save_pre', 'wp_filter_post_kses') !== false;
            if ($kses) {
                kses_remove_filters();
            }
            try {
                $updated = wp_update_post(wp_slash($restored), true);
            } finally {
                if ($kses) {
                    kses_init_filters();
                }
            }
            if (is_wp_error($updated)) {
                $failed++;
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

            delete_option($snapKey);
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
            } elseif (get_post((int) $postId) !== null) {
                $failed++;
            }
        }
        foreach (($ledger['attachments'] ?? []) as $attId) {
            if (wp_delete_attachment((int) $attId, true)) {
                $undone['attachments']++;
            } elseif (get_post((int) $attId) !== null) {
                $failed++;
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
        $history = get_option($this->store()->historyKey(), []);
        if (is_array($history) && isset($job['demo_slug'])) {
            $history = array_values(array_diff($history, [$job['demo_slug']]));
            update_option($this->store()->historyKey(), $history, autoload: false);
        }

        $this->log?->info('Demo import: rolled back', [
            'slug'  => (string) ($job['demo_slug'] ?? $job['slug'] ?? ''),
            'undone' => array_filter($undone, static fn($n): bool => (int) $n > 0),
        ]);

        // Something the import created is still on the site and no ledger lists it
        // any more: the one rollback outcome support has to hear about.
        if ($failed > 0) {
            $this->log?->error('Demo import: rollback left items behind', [
                'slug'   => (string) ($job['demo_slug'] ?? ''),
                'failed' => $failed,
                'stage'  => 'rollback',
                'report' => 'demo_import_failed',
            ]);
        }

        delete_transient(self::LOCK_KEY);
        AdHocPack::forget((string) ($job['demo_slug'] ?? ''));
        do_action('jkd-toolkit/demo_import/rollback', $job);
        $saved = $this->store()->saveJob($job);
        unset($saved['parsed']);
        return $saved;
    }

    // -------------------------------------------------------------------------
    // State helpers
    // -------------------------------------------------------------------------

    /**
     * Whether a step request is running right now. PackImportService holds this
     * option for the length of each step and removes it when the step returns; one
     * older than its TTL belongs to a request that died.
     */
    private function stepActive(): bool
    {
        $held = (int) get_option($this->store()->stepLockKey(), 0);

        return $held > 0 && time() - $held < Pack\PackImportService::STEP_LOCK_TTL;
    }

    /** The one job store: the importer's, so both sides cap, cancel and clean up alike. */
    private function store(): Pack\PackImportService
    {
        return $this->store ??= new Pack\PackImportService($this->config);
    }
}
