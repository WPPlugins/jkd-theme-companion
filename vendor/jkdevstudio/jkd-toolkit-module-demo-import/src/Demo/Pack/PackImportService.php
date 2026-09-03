<?php

declare(strict_types=1);

namespace JkdToolkit\Demo\Pack;

use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Demo\MediaImporter;
use JkdToolkit\Demo\Remap\IdMap;
use JkdToolkit\Demo\Remap\IdRemapper;
use JkdToolkit\Demo\Remap\RemapWarnings;
use JkdToolkit\Modules\Integrations\IntegrationsStorage;
use JkdToolkit\Modules\ThemeOptions\ThemeOptionsStorage;

/**
 * Typed JSON pack importer - consumes the portable packs produced by
 * {@see \JkdToolkit\Demo\Export\ExportService} (content[] / media[] / settings{}).
 *
 * The engine behind the demo gallery's Install modal. Two public surfaces:
 *   - analyze()      - download + inspect a pack, returning the selectable "data
 *                      groups" the modal renders as checkboxes (one per post
 *                      type, plus Media and Site settings).
 *   - processBatch() - the step machine the React modal drives one POST at a
 *                      time: init -> terms -> media -> content -> rewrite ->
 *                      settings -> done. Each call returns the job state (status,
 *                      step, done/total, a one-line `log`).
 *
 *                      The ORDER is load-bearing. Terms come first because a post's
 *                      category, a taxonomy menu item and `default_category` all
 *                      resolve through id_map.terms. MEDIA runs BEFORE content: an
 *                      attachment depends on nothing (its URL is absolute) while
 *                      content refers to attachments, so importing media first
 *                      dissolves the dependency cycle outright - and surfaces a
 *                      quota / mime failure before a single post is written.
 *
 * Job state, the rollback ledger and the import-history option share the same
 * keys as DemoImportService, so `/demo/rollback` and `/demo/progress` work
 * unchanged for pack imports too.
 *
 * Hooks fired (theme integration surface):
 *   - jkd-toolkit/demo_import/before_init    ($slug)
 *   - jkd-toolkit/demo_import/after_terms    ($job)
 *   - jkd-toolkit/demo_import/after_media    ($job)
 *   - jkd-toolkit/demo_import/after_posts    ($job)
 *   - jkd-toolkit/demo_import/after_rewrite  ($job)
 *   - jkd-toolkit/demo_import/after_config   ($job)   (settings step)
 *   - jkd-toolkit/demo_import/complete       ($job)
 *   - jkd-toolkit/demo_import/remap_post_attachments ($newId, $mediaMap, $entry)
 *
 * Filters: .../resolve_pack, .../time_budget, .../max_attachment_bytes
 */
final class PackImportService
{
    private const JOB_KEY_PREFIX     = 'JkdToolkit_import_job_';
    private const HISTORY_KEY_PREFIX = 'JkdToolkit_import_history_';
    private const LOCK_KEY           = 'JkdToolkit_demo_import_lock';
    private const PACK_CACHE_PREFIX  = 'JkdToolkit_pack_cache_';

    /**
     * Lock lifetime. Refreshed on EVERY step, so a long import cannot outlive it -
     * the old 600s set-once-at-init lock simply evaporated part-way through a big
     * media import, letting a second admin start a run over the top of the first.
     */
    private const LOCK_TTL = 900;

    /**
     * Cap on the per-item errors kept on the job. A pack whose every image 404s must
     * not write a multi-megabyte option row on every batch. The COUNT is not capped.
     */
    private const MAX_ERRORS = 100;

    /**
     * Provenance stamp on every attachment we sideload: the URL it came from.
     *
     * Without it, importing a second demo that shares stock photos - or simply
     * re-running the same import - downloads every file again. WordPress then
     * renames the copy (hero.jpg -> hero-1.jpg), which breaks the URL rewrite for
     * BOTH the copy and the original.
     */
    private const SOURCE_URL_META = '_jkd_demo_source_url';

    /** The ONLY pack schema this importer honours. @see isSupportedPack() */
    private const SUPPORTED_SCHEMA = 2;

    /**
     * The block-theme post types. A demo's `header.html` is meant to REPLACE the
     * theme's, so these always overwrite - duplicating one as `header-2` yields a
     * template WordPress never resolves.
     */
    private const TEMPLATE_TYPES = [
        'wp_template', 'wp_template_part', 'wp_global_styles', 'wp_block', 'wp_navigation',
    ];

    /**
     * Types whose slug is not an identity the user would recognise as a "conflict".
     * A menu item's slug is derived noise; an attachment's is its filename.
     */
    private const NO_CONFLICT_TYPES = ['nav_menu_item', 'attachment'];

    /** Full content-type set - the fallback when no registry is injected. */
    private const CATALOG_TYPES = ['demos', 'pages'];

    /** Content-only site options the importer is allowed to apply. Mirrors the
     *  export whitelist - identity / URLs / permalinks are never touched. */
    private const SETTINGS_KEYS = [
        'show_on_front', 'page_on_front', 'page_for_posts',
        'posts_per_page', 'default_category', 'default_comment_status',
        'sticky_posts',
    ];

    private readonly \JkdToolkit\Demo\PreflightService $preflight;

    /**
     * How many of one step's warnings (or errors) reach the log verbatim. A pack
     * that fails on every row would otherwise flood the file, and the rotation
     * would then eat the beginning of the run - the part that says what happened.
     */
    private const TRAIL_ITEM_CAP = 20;

    public function __construct(
        private readonly ConfigManager        $config,
        // Optional; null when the Theme Options module is absent.
        private readonly ?ThemeOptionsStorage $themeOptionsStorage = null,
        private readonly ?IntegrationsStorage $integrationsStorage = null,
        // Active content types (core registers `demos`; add-ons add the rest).
        // Null falls back to the full set for bare unit-test construction.
        private readonly ?\JkdToolkit\Demo\DemoTypeRegistry $typeRegistry = null,
        ?\JkdToolkit\Demo\PreflightService $preflight = null,
        // Optional so unit construction stays a one-liner; supplied in bootstrap.
        private readonly ?\JkdToolkit\Services\LoggerInterface $log = null,
    ) {
        $this->preflight = $preflight ?? new \JkdToolkit\Demo\PreflightService();
    }

    /**
     * Record what an import DID.
     *
     * A demo import writes hundreds of posts, terms and attachments into a
     * customer's site, and when the result is wrong the question is never "did it
     * error" - it usually did not - but "what did it actually do, and in what
     * order". Nothing recorded that, so every support case started by asking the
     * customer to reproduce it. Each step now leaves a line with the counters it
     * moved, and its warnings and errors are written as their own records rather
     * than only living in a job row that the next run overwrites.
     *
     * @param 'info'|'warning'|'error' $level
     * @param array<string, mixed>      $context
     */
    private function trail(string $level, string $message, array $context = []): void
    {
        if ($this->log === null) {
            return;
        }

        $this->log->{$level}('Demo import: ' . $message, $context);
    }

    /**
     * The part of a job worth writing down: what it is importing and how far it
     * has got. Deliberately small - a log line is read by a person.
     *
     * @param  array<string, mixed> $job
     * @return array<string, mixed>
     */
    private function jobContext(array $job): array
    {
        $context = [
            'slug' => (string) ($job['slug'] ?? ''),
            'type' => (string) ($job['type'] ?? ''),
        ];

        if (isset($job['processed'], $job['total'])) {
            $context['progress'] = (int) $job['processed'] . '/' . (int) $job['total'];
        }

        $imported = array_filter(
            is_array($job['imported'] ?? null) ? $job['imported'] : [],
            static fn($count): bool => (int) $count > 0,
        );
        if ($imported !== []) {
            $context['imported'] = $imported;
        }

        return $context;
    }

    /** @return list<string> The active content types. */
    private function catalogTypes(): array
    {
        return $this->typeRegistry?->types() ?? self::CATALOG_TYPES;
    }

    // -------------------------------------------------------------------------
    // analyze - inspect a pack and return the selectable data groups
    // -------------------------------------------------------------------------

    /**
     * Download the pack for ($slug, $type), validate it, and describe the
     * selectable data groups the modal renders. The downloaded pack is cached in
     * a transient so the subsequent `init` step does not re-download it.
     *
     * @return array{
     *   site: array{name:string,url:string},
     *   groups: list<array{id:string,kind:string,post_type?:string,label:string,count:int}>
     * }
     */
    public function analyze(string $slug, string $type): array
    {
        $entry = $this->findEntry($slug, $type);
        if ($entry === null) {
            return ['error' => "Entry not found: {$slug}", 'site' => ['name' => '', 'url' => ''], 'groups' => []];
        }

        $pack = $this->resolvePack($slug, $type, $entry);
        if ($pack === null) {
            return ['error' => 'The pack could not be downloaded or is not a valid toolkit pack.', 'site' => ['name' => '', 'url' => ''], 'groups' => []];
        }

        $this->cachePack($slug, $pack);

        return [
            'site'   => [
                'name' => (string) ($pack['site']['name'] ?? ''),
                'url'  => (string) ($pack['site']['url'] ?? ''),
            ],
            'groups' => $this->describeGroups($pack),
            // Readiness rides along with the groups rather than needing a second
            // round trip: this is the one moment the user is looking at the demo and
            // has not yet committed to writing anything to their site.
            'preflight' => $this->preflight->check($pack),
        ];
    }

    /**
     * The resolved pack for a catalogue entry, or null when it cannot be fetched or
     * is not a schema this importer honours.
     *
     * Public because preflight needs the pack: a demo's requirements live INSIDE it,
     * not in config (the old preflight read `config->get('demos')`, which is always
     * empty now, so it found nothing and gated nothing).
     *
     * @return array<string,mixed>|null
     */
    public function pack(string $slug, string $type): ?array
    {
        $entry = $this->findEntry($slug, $type);
        if ($entry === null) {
            return null;
        }

        $pack = $this->readCachedPack($slug) ?? $this->resolvePack($slug, $type, $entry);
        if ($pack !== null) {
            $this->cachePack($slug, $pack);
        }

        return $pack;
    }

    /**
     * Build the selectable group descriptors from a parsed pack. Pure - no I/O,
     * no WordPress required beyond an optional post-type label lookup.
     *
     * @param array<string,mixed> $pack
     * @return list<array{id:string,kind:string,post_type?:string,label:string,count:int}>
     */
    public function describeGroups(array $pack): array
    {
        $groups = [];

        // One content group per post type present in the pack.
        $byType = [];
        foreach (($pack['content'] ?? []) as $entry) {
            if (!is_array($entry)) {
                continue;
            }
            $pt = (string) ($entry['post_type'] ?? 'post');
            $byType[$pt] = ($byType[$pt] ?? 0) + 1;
        }
        foreach ($byType as $postType => $count) {
            $groups[] = [
                'id'        => 'content:' . $postType,
                'kind'      => 'content',
                'post_type' => $postType,
                'label'     => $this->postTypeLabel($postType),
                'count'     => $count,
            ];
        }

        $mediaCount = count(array_filter((array) ($pack['media'] ?? []), 'is_array'));
        if ($mediaCount > 0) {
            $groups[] = ['id' => 'media', 'kind' => 'media', 'label' => 'Media', 'count' => $mediaCount];
        }

        $settings = $pack['settings'] ?? [];
        $settingsCount = is_array($settings) ? count($settings) : 0;
        if ($settingsCount > 0) {
            $groups[] = ['id' => 'settings', 'kind' => 'settings', 'label' => 'Site settings', 'count' => $settingsCount];
        }

        // Standalone site-data blocks - each a separately-selectable group.
        $widgets      = $pack['widgets'] ?? [];
        $widgetCount  = is_array($widgets) && is_array($widgets['sidebars_widgets'] ?? null)
            ? count($widgets['sidebars_widgets'])
            : 0;
        if ($widgetCount > 0) {
            $groups[] = ['id' => 'widgets', 'kind' => 'widgets', 'label' => 'Widget Areas', 'count' => $widgetCount];
        }

        // Theme Options is a `pro`-bundle module. In a Lite build it is absent, so
        // the group is not offered at all rather than offered and silently ignored -
        // a checkbox that does nothing is worse than no checkbox.
        $themeOptions = $pack['theme_options'] ?? [];
        $toCount      = is_array($themeOptions) ? count($themeOptions) : 0;
        if ($toCount > 0 && $this->themeOptionsStorage !== null) {
            $groups[] = ['id' => 'theme_options', 'kind' => 'theme_options', 'label' => 'Theme Options', 'count' => $toCount];
        }

        $customizer = $pack['customizer'] ?? [];
        $czCount    = is_array($customizer) ? count($customizer) : 0;
        if ($czCount > 0) {
            $groups[] = ['id' => 'customizer', 'kind' => 'customizer', 'label' => 'Customizer Settings', 'count' => $czCount];
        }

        return $groups;
    }

    // -------------------------------------------------------------------------
    // findConflicts - read-only pre-import collision scan
    // -------------------------------------------------------------------------

    /**
     * Read-only scan run BEFORE the import: which selected content entries collide
     * (same slug + post_type) with a post that already exists. Drives the modal's
     * overwrite / duplicate prompt. An empty list means the import can run straight
     * through. nav_menu_item / attachment entries are ignored (no user-facing slug).
     *
     * @param array<string,mixed> $selection { content?: string[], ... }
     * @return array{conflicts: list<array<string,mixed>>, count: int}
     */
    public function findConflicts(string $slug, string $type, array $selection): array
    {
        $entry = $this->findEntry($slug, $type);
        if ($entry === null) {
            return ['conflicts' => [], 'count' => 0];
        }

        $pack = $this->readCachedPack($slug) ?? $this->resolvePack($slug, $type, $entry);
        if ($pack === null) {
            return ['conflicts' => [], 'count' => 0];
        }
        // Keep the freshly downloaded pack hot so the init step does not re-fetch.
        $this->cachePack($slug, $pack);

        $wantTypes = isset($selection['content']) && is_array($selection['content'])
            ? array_map('strval', $selection['content'])
            : null;

        $conflicts = [];
        foreach ((array) ($pack['content'] ?? []) as $e) {
            if (!is_array($e)) {
                continue;
            }
            $pt    = (string) ($e['post_type'] ?? 'post') ?: 'post';
            $slugV = (string) ($e['slug'] ?? '');
            // Template types always overwrite (a demo's header.html is MEANT to
            // replace the theme's), so prompting about them would be a decision the
            // user cannot meaningfully make.
            if (
                $slugV === ''
                || in_array($pt, self::NO_CONFLICT_TYPES, true)
                || in_array($pt, self::TEMPLATE_TYPES, true)
            ) {
                continue;
            }
            if ($wantTypes !== null && !in_array($pt, $wantTypes, true)) {
                continue;
            }

            $existingId = $this->findExistingPostId($slugV, $pt);
            if ($existingId > 0) {
                $conflicts[] = [
                    'post_type'   => $pt,
                    'label'       => $this->postTypeLabel($pt),
                    'title'       => (string) ($e['title'] ?? $slugV),
                    'slug'        => $slugV,
                    'existing_id' => $existingId,
                ];
            }
        }

        return ['conflicts' => $conflicts, 'count' => count($conflicts)];
    }

    // -------------------------------------------------------------------------
    // processBatch - the step machine
    // -------------------------------------------------------------------------

    /**
     * Process one step of a pack import.
     *
     * @param string               $slug      Catalogue entry slug.
     * @param string               $type      Catalogue type (demos / pages / ...).
     * @param string               $step      init|content|media|rewrite|settings|done.
     * @param array<string,mixed>  $selection On `init`: { content: string[], media: bool, settings: bool }.
     * @return array<string,mixed>
     */
    public function processBatch(string $slug, string $type, string $step, array $selection = []): array
    {
        $this->raiseTimeLimit();

        $job = $this->loadJob();

        if ($step === 'init') {
            if (get_transient(self::LOCK_KEY) !== false) {
                return ['status' => 'failed', 'errors' => ['Another import is already in progress.']];
            }
        } else {
            // A long import outlives a single lock TTL, so the lock is refreshed on
            // every step - and every step checks that the lock still belongs to THIS
            // run. Without the token, a second admin whose `init` slipped through an
            // expired lock would drive the same job row, clobbering id_map and ledger
            // while both loops ran.
            $lock = get_transient(self::LOCK_KEY);
            $token = (string) ($job['run_token'] ?? '');
            if ($lock !== false && $token !== '' && (string) $lock !== $token) {
                return ['status' => 'failed', 'errors' => ['Another import took over. This run was stopped.']];
            }
        }

        if (($job['status'] ?? '') === 'cancelled') {
            delete_transient(self::LOCK_KEY);
            unset($job['parsed']);
            return $job;
        }

        $startedAt = microtime(true);

        $result = match ($step) {
            'init'     => $this->stepInit($slug, $type, $selection, $job),
            'terms'    => $this->stepTerms($job),
            'media'    => $this->stepMedia($job),
            'content'  => $this->stepContent($job),
            'rewrite'  => $this->stepRewrite($job),
            'settings' => $this->stepSettings($job),
            'done'     => $this->stepDone($job),
            default    => throw new \InvalidArgumentException(esc_html("Unknown step: {$step}")),
        };

        $this->trailStep($step, $result, microtime(true) - $startedAt, $job);

        // Keep the lock alive for as long as the run is alive. stepDone / failedJob
        // release it.
        $token = (string) ($result['run_token'] ?? '');
        if ($token !== '' && ($result['status'] ?? '') === 'running') {
            set_transient(self::LOCK_KEY, $token, self::LOCK_TTL);
        }

        unset($result['parsed']);
        return $result;
    }

    /**
     * One line per step, plus a line for anything the step complained about.
     *
     * Warnings and errors are written INDIVIDUALLY rather than as one blob: the
     * job row keeps only the last run's list, and a dropped reference or a failed
     * insert is exactly what someone reads this log to find. The lists are capped
     * so a pack that fails on every row leaves a readable trail instead of
     * flooding the file the rotation then eats.
     *
     * @param array<string, mixed> $result
     * @param array<string, mixed> $before
     */
    private function trailStep(string $step, array $result, float $seconds, array $before): void
    {
        if ($this->log === null) {
            return;
        }

        $context = $this->jobContext($result + ['slug' => $before['slug'] ?? '', 'type' => $before['type'] ?? '']);
        $context['step']    = $step;
        $context['seconds'] = round($seconds, 3);

        $status = (string) ($result['status'] ?? '');
        if ($status === 'failed') {
            $this->trail('error', 'step failed', $context);
        } else {
            $this->trail('info', 'step ' . $step, $context + ['status' => $status]);
        }

        // Only what THIS step added - a step re-logging the whole accumulated list
        // would repeat every earlier problem on every later step.
        $seen = static fn(array $job, string $key): array => is_array($job[$key] ?? null) ? $job[$key] : [];
        foreach (['warnings' => 'warning', 'errors' => 'error'] as $key => $level) {
            $fresh = array_slice($seen($result, $key), count($seen($before, $key)));
            foreach (array_slice($fresh, 0, self::TRAIL_ITEM_CAP) as $entry) {
                $this->trail($level, (string) $entry, ['slug' => $context['slug'], 'step' => $step]);
            }
            $overflow = count($fresh) - self::TRAIL_ITEM_CAP;
            if ($overflow > 0) {
                $this->trail($level, sprintf('%d more %s not logged', $overflow, $key), ['slug' => $context['slug'], 'step' => $step]);
            }
        }
    }

    // -------------------------------------------------------------------------
    // Step: init
    // -------------------------------------------------------------------------

    /**
     * Resolve + (re)download the pack, apply the group selection, and scaffold a
     * fresh job. The filtered pack is stored on the job so later steps run off a
     * stable snapshot.
     *
     * @param array<string,mixed> $selection
     * @return array<string,mixed>
     */
    private function stepInit(string $slug, string $type, array $selection, array $previous = []): array
    {
        $entry = $this->findEntry($slug, $type);
        if ($entry === null) {
            return $this->saveJob($this->failedJob($slug, "Entry not found: {$slug}"));
        }

        do_action('jkd-toolkit/demo_import/before_init', $slug);

        $pack = $this->readCachedPack($slug) ?? $this->resolvePack($slug, $type, $entry);
        if ($pack === null) {
            return $this->saveJob($this->failedJob($slug, 'The pack could not be downloaded.'));
        }

        // Normalize the selection. An empty selection means "everything".
        $wantTypes    = isset($selection['content']) && is_array($selection['content'])
            ? array_map('strval', $selection['content'])
            : null;
        $wantMedia    = !array_key_exists('media', $selection) || (bool) $selection['media'];
        $wantSettings = !array_key_exists('settings', $selection) || (bool) $selection['settings'];
        $wantWidgets  = !array_key_exists('widgets', $selection) || (bool) $selection['widgets'];
        $wantThemeOpt = !array_key_exists('theme_options', $selection) || (bool) $selection['theme_options'];
        $wantCustom   = !array_key_exists('customizer', $selection) || (bool) $selection['customizer'];

        $content = array_values(array_filter(
            (array) ($pack['content'] ?? []),
            static fn($e): bool => is_array($e)
                && ($wantTypes === null || in_array((string) ($e['post_type'] ?? 'post'), $wantTypes, true))
        ));
        $media        = $wantMedia ? array_values(array_filter((array) ($pack['media'] ?? []), 'is_array')) : [];
        $settings     = $wantSettings && is_array($pack['settings'] ?? null) ? $pack['settings'] : [];
        $widgets      = $wantWidgets && is_array($pack['widgets'] ?? null) ? $pack['widgets'] : [];
        $themeOptions = $wantThemeOpt && is_array($pack['theme_options'] ?? null) ? $pack['theme_options'] : [];
        $customizer   = $wantCustom && is_array($pack['customizer'] ?? null) ? $pack['customizer'] : [];

        // Conflict-resolution strategy for entries whose slug already exists.
        // 'duplicate' (non-destructive) is the default when the modal did not run
        // a conflict prompt; it only ever triggers for an actual slug collision.
        $strategy = in_array(($selection['strategy'] ?? ''), ['overwrite', 'duplicate'], true)
            ? (string) $selection['strategy']
            : 'duplicate';

        // A previous run that CRASHED (rather than completing or being rolled back)
        // left content in the database that only its ledger knows about. Scaffolding
        // an empty ledger over it - which is what used to happen - turns that content
        // into orphans no rollback can ever reach. So the ledger is always carried
        // forward, and when the same demo is being re-run its id_map comes too, which
        // makes the re-run a genuine resume instead of a second insert pass that
        // produces "-2" duplicates of everything.
        $inherited = $this->inheritFromCrashedRun($previous, $slug);

        $token = $this->newRunToken();
        set_transient(self::LOCK_KEY, $token, self::LOCK_TTL);

        $job = [
            'status'       => 'running',
            'engine'       => 'pack',
            'run_token'    => $token,
            'demo_slug'    => $slug,
            'demo_type'    => $type,
            'strategy'     => $strategy,
            'step'         => 'init',
            'log'          => 'Preparing import...',
            'done'         => 0,
            'total'        => 0,
            'cursor'       => 0,
            'parsed'       => [
                'site'          => $pack['site'] ?? ['name' => '', 'url' => ''],
                // Terms are NOT selectable: content references them, so shipping a
                // post without its category would file it nowhere.
                'terms'         => array_values(array_filter((array) ($pack['terms'] ?? []), 'is_array')),
                'content'       => $content,
                'media'         => $media,
                'settings'      => $settings,
                'widgets'       => $widgets,
                'theme_options' => $themeOptions,
                'customizer'    => $customizer,
                'theme_mods'    => $wantCustom && is_array($pack['theme_mods'] ?? null) ? $pack['theme_mods'] : [],
            ],
            'pending_attachment_parents' => [],
            'id_map'       => $inherited['id_map'],
            'ledger'       => $inherited['ledger'],
            'imported'     => ['posts' => 0, 'terms' => 0, 'media' => 0, 'menus' => 0, 'widgets' => 0, 'comments' => 0, 'rewritten' => 0],
            'errors'       => [],
            'warnings'     => [],
            'failed_media' => [],
            'started_at'   => time(),
            'completed_at' => null,
        ];

        return $this->saveJob($job);
    }

    /**
     * Carry a crashed run's bookkeeping into the new one.
     *
     * @param  array<string,mixed> $previous
     * @return array{id_map:array<string,mixed>,ledger:array<string,mixed>}
     */
    private function inheritFromCrashedRun(array $previous, string $slug): array
    {
        $empty = [
            'id_map' => ['posts' => [], 'attachments' => [], 'terms' => [], 'comments' => [], 'urls' => [], 'users' => []],
            'ledger' => ['posts' => [], 'attachments' => [], 'terms' => [], 'comments' => [], 'options' => [], 'overwritten' => []],
        ];

        $status = (string) ($previous['status'] ?? '');
        if (!in_array($status, ['running', 'interrupted'], true)) {
            return $empty;
        }

        // The ledger is inherited unconditionally: whatever the last run created is
        // still on the site, and rollback is the only thing that can remove it.
        $ledger = array_merge($empty['ledger'], (array) ($previous['ledger'] ?? []));

        // The id_map is only meaningful for the SAME demo - source ids from a
        // different pack mean nothing here.
        $idMap = ((string) ($previous['demo_slug'] ?? '')) === $slug
            ? array_merge($empty['id_map'], (array) ($previous['id_map'] ?? []))
            : $empty['id_map'];

        return ['id_map' => $idMap, 'ledger' => $ledger];
    }

    /** Identifies THIS run, so a step can tell whether it still owns the lock. */
    private function newRunToken(): string
    {
        return function_exists('wp_generate_password')
            ? wp_generate_password(12, false)
            : bin2hex(random_bytes(6));
    }

    // -------------------------------------------------------------------------
    // Step: content
    // -------------------------------------------------------------------------

    /**
     * Insert the selected content entries. Terms are embedded per entry
     * (taxonomy / slug / name) and created on demand. post_parent is resolved in
     * a second pass once every old->new id is mapped. Featured images are
     * deferred to the rewrite step (attachment ids are not mapped yet).
     *
     * @param array<string,mixed> $job
     * @return array<string,mixed>
     */
    private function stepContent(array $job): array
    {
        // Resume-safe batching: process at most batch_size entries per call,
        // advancing a saved cursor. The React loop re-calls `content` until
        // done >= total. An entry whose old id is already mapped is skipped, so a
        // re-run after an interrupted batch never double-imports.
        $prevStep    = (string) ($job['step'] ?? '');
        $job['step'] = 'content';

        $entries      = array_values((array) ($job['parsed']['content'] ?? []));
        $total        = count($entries);
        $job['total'] = $total;
        $job['log']   = 'Importing content...';

        if ($total === 0) {
            $job['done']   = 0;
            $job['cursor'] = 0;
            do_action('jkd-toolkit/demo_import/after_posts', $job);
            return $this->saveJob($job);
        }

        $cursor = ($prevStep === 'content') ? max(0, (int) ($job['cursor'] ?? 0)) : 0;
        $end    = min($total, $cursor + $this->batchSize());

        $strategy = (string) ($job['strategy'] ?? 'duplicate');
        $deadline = $this->deadline();

        $i = $cursor;
        for (; $i < $end; $i++) {
            // Yield BEFORE starting an item, never in the middle of one. A batch that
            // runs into the PHP time limit is killed outright, and everything it
            // wrote since the last saveJob() is then in the database but in no
            // ledger - orphaned content that rollback cannot see.
            if ($i > $cursor && microtime(true) > $deadline) {
                break;
            }

            $entry = $entries[$i];
            $oldId = (int) ($entry['id'] ?? 0);
            $type  = (string) ($entry['post_type'] ?? 'post') ?: 'post';
            $slug  = (string) ($entry['slug'] ?? '');

            // Idempotent resume: this entry already imported in a prior batch.
            if ($oldId > 0 && isset($job['id_map']['posts'][(string) $oldId])) {
                continue;
            }

            // A pre-existing post with the same slug + type is a conflict. The
            // chosen strategy decides what happens: overwrite updates it in place
            // (its id is reused, so every menu / front-page reference keeps
            // resolving), duplicate inserts a fresh copy under a unique "-2" slug
            // (references are repointed to the COPY via id_map in the rewrite
            // step). nav_menu_item / attachment entries carry no meaningful slug,
            // so they never conflict-match and just insert.
            $existingId = ($slug !== '' && !in_array($type, self::NO_CONFLICT_TYPES, true))
                ? $this->findExistingPostId($slug, $type)
                : 0;

            // A demo's `header.html` is MEANT to replace the theme's - duplicating it
            // as `header-2` would produce a template WordPress never resolves. For the
            // block-theme types, overwrite is the only coherent outcome, whatever the
            // user chose for their ordinary content.
            $entryStrategy = in_array($type, self::TEMPLATE_TYPES, true) ? 'overwrite' : $strategy;

            $args = [
                'post_title'     => (string) ($entry['title'] ?? ''),
                'post_name'      => $slug,
                'post_content'   => (string) ($entry['content'] ?? ''),
                'post_excerpt'   => (string) ($entry['excerpt'] ?? ''),
                'post_status'    => (string) ($entry['status'] ?? 'publish') ?: 'publish',
                'post_type'      => $type,
                'menu_order'     => (int) ($entry['menu_order'] ?? 0),
                'post_author'    => $this->resolveAuthor((string) ($entry['author_login'] ?? '')),
                'post_password'  => (string) ($entry['password'] ?? ''),
                'comment_status' => (string) ($entry['comment_status'] ?? '') ?: null,
                'ping_status'    => (string) ($entry['ping_status'] ?? '') ?: null,
                // post_parent is deliberately NOT set here: the parent may not be
                // imported yet. It is resolved in `rewrite`, once every source id is
                // mapped. Setting it now with the SOURCE id would parent the page to
                // whatever post happens to hold that id on the customer's site.
            ];

            $date = (string) ($entry['date'] ?? '');
            if ($date !== '' && $date !== '0000-00-00 00:00:00') {
                $args['post_date']     = $date;
                $args['post_date_gmt'] = (string) ($entry['date_gmt'] ?? '') ?: $date;
            }

            $args = array_filter($args, static fn($v): bool => $v !== null);

            $overwrote = false;
            if ($existingId > 0 && $entryStrategy === 'overwrite') {
                // Overwrite destroys content the user already had. Snapshot it FIRST,
                // or a rollback will delete the demo's posts, report success, and
                // leave their original Home page gone forever - which is worse than
                // having no rollback at all, because it invites them to trust it.
                $this->snapshotOverwrittenPost($job, $existingId);

                $args['ID'] = $existingId;
                $res = wp_update_post(wp_slash($args), true);
                if (is_wp_error($res) || (int) $res === 0) {
                    $job['errors'][] = 'Overwrite failed [' . $slug . ']: '
                        . (is_wp_error($res) ? $res->get_error_message() : 'unknown');
                    continue;
                }
                $newId     = $existingId;
                $overwrote = true;
            } else {
                if ($existingId > 0) {
                    // Duplicate: never collide on the taken slug.
                    $args['post_name'] = $this->makeUniqueSlug($slug, $type);
                }
                $newId = wp_insert_post(wp_slash($args), true);
                if (is_wp_error($newId) || (int) $newId === 0) {
                    $job['errors'][] = 'Insert failed [' . $slug . ']: '
                        . (is_wp_error($newId) ? $newId->get_error_message() : 'unknown');
                    continue;
                }
                $newId = (int) $newId;
                // Only freshly-created posts go in the ledger: a rollback must
                // never delete a user's pre-existing post we overwrote.
                $job['ledger']['posts'][] = $newId;
            }

            $job['imported']['posts']++;
            if ($oldId > 0) {
                $job['id_map']['posts'][(string) $oldId] = $newId;
            }

            // Meta is key => list<string>; featured-image meta is set in rewrite.
            // On overwrite, clear each incoming key first so values aren't doubled.
            //
            // wp_slash() is not optional: add_metadata() calls wp_unslash() on the
            // value internally, so an unslashed write silently EATS one level of
            // backslashes. Any meta holding JSON, an escaped quote, a CSS icon rule
            // (content: "\f101"), a regex or a Windows path comes out corrupted -
            // and a page-builder whose layout meta is now invalid JSON renders blank
            // with no error anywhere.
            foreach ((array) ($entry['meta'] ?? []) as $key => $values) {
                $key = (string) $key;
                if ($key === '' || $key === '_thumbnail_id') {
                    continue;
                }
                if ($overwrote) {
                    delete_post_meta($newId, $key);
                }
                foreach ((array) $values as $value) {
                    add_post_meta($newId, wp_slash($key), wp_slash(maybe_unserialize($value)));
                }
            }

            $this->assignTerms($job, $newId, (array) ($entry['terms'] ?? []));
            $this->importComments($job, $newId, (array) ($entry['comments'] ?? []), $overwrote);

            // Persist the ledger as we go. Deferring this to the end of the batch -
            // which is what used to happen - means a PHP fatal on item 15 of 20
            // leaves 15 posts in the database that appear in NO ledger: rollback
            // cannot see them, and the next run re-inserts them as "-2" duplicates.
            $job['cursor'] = $i + 1;
            $job['done']   = $i + 1;
            $job           = $this->saveJob($job);
        }

        $job['cursor'] = $i;
        $job['done']   = $i;

        // The step is complete only when the cursor actually reached the end - not
        // when the planned batch window did. The loop can yield early on the time
        // budget, and treating that as "done" would silently skip the tail.
        if ($i >= $total) {
            $job['cursor'] = 0;
            do_action('jkd-toolkit/demo_import/after_posts', $job);
        }

        return $this->saveJob($job);
    }

    /**
     * The local user to credit, by LOGIN - never by id.
     *
     * A numeric user id is meaningless across sites. On MULTISITE it is worse than
     * meaningless: `wp_users` is network-wide but membership is per-site, so a user
     * who exists on the network but is not a member of THIS site would still be
     * found - and the post would be authored by someone who cannot edit it, whose
     * author archive 404s, and who does not appear on the site's Users screen.
     *
     * Never returns 0 (that renders "unknown author") and never ADDS the user to the
     * site - granting a membership is not an importer's business.
     */
    private function resolveAuthor(string $login): int
    {
        $fallback = function_exists('get_current_user_id') ? (int) get_current_user_id() : 1;

        if ($login === '') {
            return $fallback;
        }

        $user = get_user_by('login', $login);
        if (!$user instanceof \WP_User) {
            return $fallback;
        }

        if (
            function_exists('is_multisite') && is_multisite()
            && !is_user_member_of_blog((int) $user->ID, (int) get_current_blog_id())
        ) {
            return $fallback;
        }

        return (int) $user->ID;
    }

    /**
     * Import a post's comments.
     *
     * `comment_parent` always points at another comment on the SAME post, and the
     * pack orders them by ascending source id - so a parent is always inserted before
     * its child and the map resolves in one pass, with no deferred fixup.
     *
     * @param array<string,mixed>       $job
     * @param list<array<string,mixed>> $comments
     */
    private function importComments(array &$job, int $postId, array $comments, bool $overwrote): void
    {
        if ($comments === []) {
            return;
        }

        // On an overwrite the post already carries the user's own discussion. Adding
        // the demo's on top would interleave two unrelated conversations.
        if ($overwrote) {
            return;
        }

        foreach ($comments as $comment) {
            if (!is_array($comment)) {
                continue;
            }

            $sourceId = (int) ($comment['id'] ?? 0);
            if ($sourceId > 0 && isset($job['id_map']['comments'][(string) $sourceId])) {
                continue;
            }

            $parentSource = (int) ($comment['parent'] ?? 0);
            $parent       = $parentSource > 0
                ? (int) ($job['id_map']['comments'][(string) $parentSource] ?? 0)
                : 0;

            $newId = wp_insert_comment(wp_slash([
                'comment_post_ID'      => $postId,
                'comment_parent'       => $parent,
                'comment_author'       => (string) ($comment['author'] ?? ''),
                'comment_author_email' => (string) ($comment['author_email'] ?? ''),
                'comment_author_url'   => (string) ($comment['author_url'] ?? ''),
                'comment_content'      => (string) ($comment['content'] ?? ''),
                'comment_date'         => (string) ($comment['date'] ?? ''),
                'comment_date_gmt'     => (string) ($comment['date_gmt'] ?? ''),
                'comment_approved'     => (string) ($comment['approved'] ?? '1'),
                'comment_type'         => (string) ($comment['type'] ?? 'comment'),
            ]));

            if (!is_int($newId) || $newId <= 0) {
                continue;
            }

            $job['ledger']['comments'][] = $newId;
            $job['imported']['comments']++;
            if ($sourceId > 0) {
                $job['id_map']['comments'][(string) $sourceId] = $newId;
            }
        }
    }

    /**
     * Create (or reuse) every term the pack ships, filling `id_map.terms`.
     *
     * Runs FIRST, before any content, because a post's taxonomy assignment, a
     * taxonomy menu item and `default_category` all resolve through this map. The map
     * used to be declared and never written - the old format embedded
     * `{taxonomy,slug,name}` labels per post, which carry no source id, no parent, no
     * description and no term meta. So category trees imported flat, descriptions
     * vanished, and every taxonomy reference kept the DEMO site's term id.
     *
     * The pack orders parents before children, so one pass resolves the hierarchy.
     *
     * @param array<string,mixed> $job
     * @return array<string,mixed>
     */
    private function stepTerms(array $job): array
    {
        $job['step'] = 'terms';

        $terms        = array_values((array) ($job['parsed']['terms'] ?? []));
        $job['total'] = count($terms);
        $job['done']  = 0;
        $job['log']   = 'Importing categories and tags...';

        foreach ($terms as $term) {
            $job['done']++;

            if (!is_array($term)) {
                continue;
            }

            $sourceId = (int) ($term['id'] ?? 0);
            $taxonomy = (string) ($term['taxonomy'] ?? '');
            $slug     = (string) ($term['slug'] ?? '');
            $name     = (string) ($term['name'] ?? $slug);

            if ($sourceId <= 0 || $slug === '' || $taxonomy === '') {
                continue;
            }

            // `wp_theme` is the term that scopes an FSE template to a stylesheet, and
            // the pack carries the SOURCE theme's slug. Keeping it would bind every
            // imported template to a theme that is not running here - so they would
            // import successfully and then be completely invisible. Rewrite it to the
            // theme actually installed. (This is also what makes a demo built on the
            // parent theme work on a child theme.)
            if ($taxonomy === 'wp_theme') {
                $slug = get_stylesheet();
                $name = $slug;
            }

            // A taxonomy the target site does not register (a WooCommerce demo on a
            // site without WooCommerce) cannot hold terms. Say so, rather than
            // discarding them in silence.
            if (!taxonomy_exists($taxonomy)) {
                $job['errors'][] = sprintf(
                    'Skipped term "%s": the "%s" taxonomy is not registered on this site.',
                    $slug,
                    $taxonomy
                );
                continue;
            }

            // Idempotent resume.
            if (isset($job['id_map']['terms'][(string) $sourceId])) {
                continue;
            }

            $parentSource = (int) ($term['parent'] ?? 0);
            $parent       = $parentSource > 0
                ? (int) ($job['id_map']['terms'][(string) $parentSource] ?? 0)
                : 0;

            $existing = get_term_by('slug', $slug, $taxonomy);
            if ($existing instanceof \WP_Term) {
                // Reuse the user's existing term rather than creating a duplicate -
                // and do NOT ledger it, or a rollback would delete a category they
                // had before the import.
                $newId = (int) $existing->term_id;
            } else {
                $created = wp_insert_term($name, $taxonomy, [
                    'slug'        => $slug,
                    'parent'      => $parent,
                    'description' => (string) ($term['description'] ?? ''),
                ]);
                if (is_wp_error($created)) {
                    $job['errors'][] = 'Term failed [' . $slug . ']: ' . $created->get_error_message();
                    continue;
                }
                $newId = (int) $created['term_id'];

                $job['ledger']['terms'][] = ['term_id' => $newId, 'taxonomy' => $taxonomy];
                $job['imported']['terms']++;

                foreach ((array) ($term['meta'] ?? []) as $key => $values) {
                    foreach ((array) $values as $value) {
                        add_term_meta($newId, wp_slash((string) $key), wp_slash(maybe_unserialize($value)));
                    }
                }
            }

            $job['id_map']['terms'][(string) $sourceId] = $newId;
        }

        do_action('jkd-toolkit/demo_import/after_terms', $job);

        return $this->saveJob($job);
    }

    /**
     * File a post under the terms the pack lists, resolving SOURCE term ids through
     * id_map. An unmapped term is simply not assigned - never guessed at.
     *
     * @param array<string,mixed> $job
     * @param list<int>           $sourceTermIds
     */
    private function assignTerms(array &$job, int $postId, array $sourceTermIds): void
    {
        if ($sourceTermIds === []) {
            return;
        }

        $byTaxonomy = [];
        foreach ($sourceTermIds as $sourceId) {
            $termId = (int) ($job['id_map']['terms'][(string) (int) $sourceId] ?? 0);
            if ($termId <= 0) {
                continue;
            }

            $term = get_term($termId);
            if ($term instanceof \WP_Term) {
                $byTaxonomy[$term->taxonomy][] = $termId;
            }
        }

        foreach ($byTaxonomy as $taxonomy => $termIds) {
            wp_set_object_terms($postId, array_values(array_unique($termIds)), (string) $taxonomy, false);
        }
    }

    // -------------------------------------------------------------------------
    // Step: media
    // -------------------------------------------------------------------------

    /**
     * Sideload each selected media URL, mapping old->new attachment ids for the
     * rewrite step. Per-item failures are logged, never fatal.
     *
     * @param array<string,mixed> $job
     * @return array<string,mixed>
     */
    private function stepMedia(array $job): array
    {
        // Resume-safe batching (mirrors stepContent): batch_size sideloads per
        // call, advancing a cursor; an already-mapped attachment is skipped so a
        // re-run after an interrupted batch never re-downloads it.
        $prevStep    = (string) ($job['step'] ?? '');
        $job['step'] = 'media';

        $media        = array_values((array) ($job['parsed']['media'] ?? []));
        $total        = count($media);
        $job['total'] = $total;
        $job['log']   = 'Importing media...';

        if ($total === 0) {
            $job['done']   = 0;
            $job['cursor'] = 0;
            do_action('jkd-toolkit/demo_import/after_media', $job);
            return $this->saveJob($job);
        }

        $cursor   = ($prevStep === 'media') ? max(0, (int) ($job['cursor'] ?? 0)) : 0;
        $end      = min($total, $cursor + $this->batchSize());
        $deadline = $this->deadline();

        $i = $cursor;
        for (; $i < $end; $i++) {
            // Every item here is a network download, so this is the step most likely
            // to run into the wall. Yield between items, never inside one.
            if ($i > $cursor && microtime(true) > $deadline) {
                break;
            }

            $item  = $media[$i];
            $oldId = (int) ($item['id'] ?? 0);
            $url   = (string) ($item['url'] ?? '');

            // Idempotent resume: this attachment already sideloaded in a prior batch.
            if ($oldId > 0 && isset($job['id_map']['attachments'][(string) $oldId])) {
                continue;
            }
            if ($url === '') {
                continue;
            }

            // A URL that already failed must not be retried on every resume - one
            // dead image would otherwise stall the step forever.
            if (in_array($url, (array) ($job['failed_media'] ?? []), true)) {
                continue;
            }

            // Reuse an attachment a previous run already sideloaded from this exact
            // URL, instead of downloading a second copy (which WordPress would then
            // rename to hero-1.jpg, breaking the URL rewrite for both).
            $newId = $this->findImportedAttachment($url);

            if ($newId === 0) {
                $sideloaded = MediaImporter::sideload($url, $item);
                if (is_wp_error($sideloaded)) {
                    $job['errors'][]       = ['url' => $url, 'message' => $sideloaded->get_error_message()];
                    $job['failed_media'][] = $url;
                    continue;
                }
                $newId = (int) $sideloaded;

                // The provenance stamp that makes the dedupe above possible.
                update_post_meta($newId, self::SOURCE_URL_META, $url);

                $job['ledger']['attachments'][] = $newId;
                $job['imported']['media']++;
            }

            if ($oldId > 0) {
                $job['id_map']['attachments'][(string) $oldId] = $newId;
            }

            // Where the file ACTUALLY landed. WordPress files uploads under the
            // current year/month and renames on a collision, so the target URL is
            // rarely the source URL with a different host - which is precisely why
            // rewriting the host alone 404s every image.
            $localUrl = (string) wp_get_attachment_url($newId);
            if ($localUrl !== '') {
                $job['id_map']['urls'][$url] = $localUrl;

                // Content authored over http:// on an https:// demo (or vice versa)
                // still has to resolve.
                $flipped = str_starts_with($url, 'https://')
                    ? 'http://' . substr($url, 8)
                    : (str_starts_with($url, 'http://') ? 'https://' . substr($url, 7) : '');
                if ($flipped !== '') {
                    $job['id_map']['urls'][$flipped] = $localUrl;
                }
            }

            $alt = (string) ($item['alt'] ?? '');
            if ($alt !== '') {
                update_post_meta($newId, '_wp_attachment_image_alt', wp_slash($alt));
            }

            // "Uploaded to". Media runs BEFORE content, so the parent post does not
            // exist yet - the binding is deferred to the rewrite pass.
            $sourceParent = (int) ($item['parent'] ?? 0);
            if ($sourceParent > 0) {
                $job['pending_attachment_parents'][(string) $newId] = $sourceParent;
            }

            // Persist per item: a download that fatals the request must not orphan
            // the files already on disk outside the ledger.
            $job['cursor'] = $i + 1;
            $job['done']   = $i + 1;
            $job           = $this->saveJob($job);
        }

        $job['cursor'] = $i;
        $job['done']   = $i;

        if ($i >= $total) {
            $job['cursor'] = 0;
            do_action('jkd-toolkit/demo_import/after_media', $job);
        }

        return $this->saveJob($job);
    }

    // -------------------------------------------------------------------------
    // Step: rewrite
    // -------------------------------------------------------------------------

    /**
     * Translate every SOURCE-site id the imported content still refers to.
     *
     * This is where a pack stops being a copy of someone else's site and becomes
     * content that belongs here. Everything it touches - the featured image, the
     * attachment ids embedded in block markup, the menu bindings, the media URLs -
     * arrives holding ids that are already taken on this site by unrelated content.
     * An unmapped reference is DROPPED, never left pointing at the source id: on an
     * empty site a stale id renders nothing (honest), but on a real customer site it
     * silently resolves to a stranger's post.
     *
     * @param array<string,mixed> $job
     * @return array<string,mixed>
     */
    private function stepRewrite(array $job): array
    {
        $prevStep    = (string) ($job['step'] ?? '');
        $job['step'] = 'rewrite';

        $entries  = array_values((array) ($job['parsed']['content'] ?? []));
        $mediaMap = (array) ($job['id_map']['attachments'] ?? []);

        $warnings = new RemapWarnings();
        $map      = IdMap::fromArray((array) ($job['id_map'] ?? []));

        // A last-resort pair for media the pack referenced but did not ship (the user
        // deselected Media, or a file failed): rewrite the uploads BASE so at least
        // the host is right.
        //
        // The uploads base is NOT the home URL with a different prefix. On a
        // subdirectory multisite the site is at https://net.test/site2 while its
        // uploads live at https://net.test/wp-content/uploads/sites/2 - so the old
        // home-URL swap produced a 404 for every hard-coded image on exactly the
        // installs where that is hardest to spot.
        $sourceUploads = rtrim((string) ($job['parsed']['site']['uploads_baseurl'] ?? ''), '/');
        $localUploads  = rtrim((string) (wp_upload_dir()['baseurl'] ?? ''), '/');
        if ($sourceUploads !== '' && $localUploads !== '') {
            $map->setUrl($sourceUploads, $localUploads);
        }

        $sourceHome = rtrim((string) ($job['parsed']['site']['url'] ?? ''), '/');
        $localHome  = rtrim((string) home_url(), '/');
        if ($sourceHome !== '' && $localHome !== '' && $sourceHome !== $localHome) {
            $map->setUrl($sourceHome, $localHome);
        }

        $remapper = new IdRemapper($map, $warnings);

        $total        = count($entries);
        $job['total'] = $total;
        $job['log']   = 'Finalizing links and images...';

        if ($total === 0) {
            $job['done']   = 0;
            $job['cursor'] = 0;
            return $this->saveJob($job);
        }

        // Cursor-batched like content and media. This step does a get_post() plus a
        // wp_update_post() per entry, so on a 400-post demo the un-batched version
        // was a single unbounded request - the import died at 90%.
        $cursor   = ($prevStep === 'rewrite') ? max(0, (int) ($job['cursor'] ?? 0)) : 0;
        $end      = min($total, $cursor + $this->batchSize());
        $deadline = $this->deadline();

        $i = $cursor;
        for (; $i < $end; $i++) {
            if ($i > $cursor && microtime(true) > $deadline) {
                break;
            }

            $entry = $entries[$i];
            $oldId = (int) ($entry['id'] ?? 0);
            $newId = (int) ($job['id_map']['posts'][(string) $oldId] ?? 0);
            if ($newId <= 0) {
                continue;
            }

            $surface = (string) ($entry['post_type'] ?? 'post') . ':' . (string) ($entry['slug'] ?? $oldId);

            // Hierarchy, now that every source id is mapped. An unmapped parent means
            // the parent was not imported, so the page becomes top-level - which is a
            // fine outcome, unlike inheriting a stranger's post as its parent.
            $sourceParent = (int) ($entry['parent'] ?? 0);
            if ($sourceParent > 0) {
                $parent = $remapper->id($sourceParent, IdMap::POSTS, $surface);
                if ($parent !== null && $parent !== $newId) {
                    wp_update_post(['ID' => $newId, 'post_parent' => $parent]);
                }
            }

            // Featured image. An unmapped one is DELETED rather than left behind:
            // on an overwrite the post may already carry the user's own thumbnail,
            // and a demo post showing their unrelated image is worse than one
            // showing none.
            $oldFeatured = (int) ($entry['featured_media'] ?? 0);
            if ($oldFeatured > 0) {
                $target = $remapper->id($oldFeatured, IdMap::ATTACHMENTS, $surface);
                if ($target !== null) {
                    update_post_meta($newId, '_thumbnail_id', $target);
                } else {
                    delete_post_meta($newId, '_thumbnail_id');
                }
            }

            // Remap attachment ids stored INSIDE custom-fields meta (image /
            // gallery / file fields, and image sub-fields in repeaters) so media
            // references survive the import. demo-import is tier-agnostic, so this
            // is a seam: the Pro Custom Fields module remaps its own meta when
            // present; nothing listens (and nothing happens) in a Lite build.
            if ($mediaMap !== []) {
                do_action('jkd-toolkit/demo_import/remap_post_attachments', $newId, $mediaMap, $entry);
            }

            // Repoint menu-item references through id_map so menus that linked to
            // an imported page still resolve - critical when a page was duplicated
            // (its id changed under a "-2" slug) or overwritten.
            if ((string) ($entry['post_type'] ?? '') === 'nav_menu_item') {
                $this->remapMenuItemMeta($job, $newId, $remapper, $surface);
            }

            // Block attributes, `wp-image-N` classes, gallery shortcodes and media
            // URLs inside the body.
            $post = get_post($newId);
            if ($post !== null) {
                $original  = (string) $post->post_content;
                $rewritten = $remapper->content($original, $surface);
                if ($rewritten !== $original) {
                    wp_update_post(['ID' => $newId, 'post_content' => wp_slash($rewritten)]);
                    $job['imported']['rewritten']++;
                }
            }
        }

        $job['cursor'] = $i;
        $job['done']   = $i;

        if ($i >= $total) {
            $this->bindAttachmentParents($job, $remapper);
            $job['cursor'] = 0;
            do_action('jkd-toolkit/demo_import/after_rewrite', $job);
        }

        $job = $this->recordWarnings($job, $warnings);

        return $this->saveJob($job);
    }

    /**
     * Attach each imported attachment to the post it was uploaded to.
     *
     * Media imports BEFORE content (an attachment depends on nothing, which is what
     * dissolves the dependency cycle), so its parent does not exist yet. This runs
     * once the content pass is complete and every source id is mapped.
     *
     * @param array<string,mixed> $job
     */
    private function bindAttachmentParents(array &$job, IdRemapper $remapper): void
    {
        foreach ((array) ($job['pending_attachment_parents'] ?? []) as $attachmentId => $sourceParent) {
            $parent = $remapper->id((int) $sourceParent, IdMap::POSTS, 'attachment:' . $attachmentId);
            if ($parent !== null) {
                wp_update_post(['ID' => (int) $attachmentId, 'post_parent' => $parent]);
            }
        }

        $job['pending_attachment_parents'] = [];
    }

    // -------------------------------------------------------------------------
    // Step: settings
    // -------------------------------------------------------------------------

    /**
     * Apply the pack's content-only settings, remapping post-id references
     * (front page, posts page, sticky posts) through id_map. Every touched
     * option is snapshotted into the ledger first so a rollback restores it.
     *
     * @param array<string,mixed> $job
     * @return array<string,mixed>
     */
    private function stepSettings(array $job): array
    {
        $job['step']  = 'settings';
        $job['total'] = 1;
        $job['done']  = 0;
        $job['log']   = 'Applying site settings...';

        $settings = (array) ($job['parsed']['settings'] ?? []);

        foreach ($settings as $key => $value) {
            $key = (string) $key;
            if (!in_array($key, self::SETTINGS_KEYS, true)) {
                continue;
            }

            // Every id-bearing option is remapped, and an option whose target was
            // NOT imported is left alone entirely rather than written with the
            // source id. Writing `page_on_front = 12` when post 12 is the customer's
            // private draft makes WordPress serve that draft as their home page -
            // which is exactly what happens if the user deselects the Pages group.
            switch ($key) {
                case 'page_on_front':
                case 'page_for_posts':
                    $target = $this->remapPostId($job, (int) $value);
                    if ($target === null) {
                        continue 2;
                    }
                    $resolved = $target;
                    break;

                case 'default_category':
                    $target = $this->remapTermId($job, (int) $value);
                    if ($target === null) {
                        continue 2;
                    }
                    $resolved = $target;
                    break;

                case 'sticky_posts':
                    $resolved = [];
                    foreach (is_array($value) ? $value : [] as $id) {
                        $target = $this->remapPostId($job, (int) $id);
                        if ($target !== null) {
                            $resolved[] = $target;
                        }
                    }
                    break;

                default:
                    $resolved = $value;
            }

            $this->snapshotOption($job, $key);
            update_option($key, $resolved);
        }

        // `show_on_front = page` with no front page is a blank home page. If the
        // front page was dropped above, do not flip the site into page mode.
        if (
            ($settings['show_on_front'] ?? null) === 'page'
            && $this->remapPostId($job, (int) ($settings['page_on_front'] ?? 0)) === null
        ) {
            $snapshot = $job['ledger']['options']['show_on_front'] ?? null;
            update_option('show_on_front', $snapshot ?? 'posts');
        }

        // Standalone site-data blocks (each applied only when present in the
        // filtered snapshot). Every touched option is snapshotted into the ledger
        // first, so a rollback restores it.
        $this->applyThemeOptions($job, (array) ($job['parsed']['theme_options'] ?? []));
        $this->applyCustomizer($job, (array) ($job['parsed']['customizer'] ?? []));
        $this->applyThemeMods($job, (array) ($job['parsed']['theme_mods'] ?? []));
        $this->applyWidgets($job, (array) ($job['parsed']['widgets'] ?? []));

        $job['done'] = 1;

        do_action('jkd-toolkit/demo_import/after_config', $job);
        return $this->saveJob($job);
    }

    /**
     * Apply the pack's Theme Options - Pro only, and through the sanitizer.
     *
     * Theme Options is a `pro`-bundle module. In a Lite build it is simply not
     * there, so `$themeOptionsStorage` is null and this is a no-op: a Lite import
     * carries content, media and Customizer, and a pack's `theme_options` block is
     * neither offered in the modal nor written here. That nullability IS the tier
     * gate - writing the values behind its back would put unsanitized, unreadable
     * data into a site that has no module to own it.
     *
     * The write goes through `ThemeOptionsStorage::save()` (which sanitizes per
     * control type) rather than a raw `update_option`, and merges RECURSIVELY:
     * options are nested by group, so a shallow array_merge would replace a whole
     * subtree - dropping every sibling key the pack did not mention.
     *
     * @param array<string,mixed> $job
     * @param array<string,mixed> $options
     */
    private function applyThemeOptions(array &$job, array $options): void
    {
        if ($options === [] || $this->themeOptionsStorage === null) {
            return;
        }
        $key = $this->settingsOptionKey();
        if ($key === '') {
            return;
        }
        $this->snapshotOption($job, $key);

        $row     = get_option($key);
        $row     = is_array($row) ? $row : [];
        $current = is_array($row['options'] ?? null) ? $row['options'] : [];

        $this->themeOptionsStorage->save($this->mergeDeep($current, $options));
    }

    /**
     * Apply WordPress's OWN customizer store, `theme_mods_<stylesheet>`.
     *
     * This is where `custom_logo`, `header_image`, `background_color` and
     * `nav_menu_locations` live - none of which used to be exported at all, so an
     * imported site came up with no logo and its menus assigned to no location (the
     * classic "I imported the demo and the header is empty" ticket).
     *
     * `custom_logo` is an ATTACHMENT ID and `nav_menu_locations` is keyed by TERM ID,
     * so both are remapped. The pack ships menu locations as SLUGS precisely because
     * a source term id would resolve to an unrelated term here.
     *
     * @param array<string,mixed> $job
     * @param array<string,mixed> $mods
     */
    private function applyThemeMods(array &$job, array $mods): void
    {
        if ($mods === []) {
            return;
        }

        $key = 'theme_mods_' . get_stylesheet();
        $this->snapshotOption($job, $key);

        $warnings = new RemapWarnings();
        $remapper = new IdRemapper(IdMap::fromArray((array) ($job['id_map'] ?? [])), $warnings);

        // Menu locations: slug -> the nav_menu term we actually created.
        if (is_array($mods['nav_menu_locations'] ?? null)) {
            $locations = [];
            foreach ($mods['nav_menu_locations'] as $location => $menuSlug) {
                $term = get_term_by('slug', (string) $menuSlug, 'nav_menu');
                if ($term instanceof \WP_Term) {
                    $locations[(string) $location] = (int) $term->term_id;
                }
            }
            $mods['nav_menu_locations'] = $locations;
        }

        // Attachment ids. An unmapped one is dropped - a missing logo beats the
        // customer's unrelated image sitting in their header.
        foreach (['custom_logo', 'site_icon'] as $attachmentMod) {
            if (!isset($mods[$attachmentMod])) {
                continue;
            }
            $target = $remapper->id((int) $mods[$attachmentMod], IdMap::ATTACHMENTS, 'theme_mod:' . $attachmentMod);
            if ($target === null) {
                unset($mods[$attachmentMod]);
                continue;
            }
            $mods[$attachmentMod] = $target;
        }

        $current = get_option($key);
        update_option($key, $this->mergeDeep(is_array($current) ? $current : [], $mods));

        $job = $this->recordWarnings($job, $warnings);
    }

    /**
     * Recursive merge: the incoming value wins on a scalar, but a nested map is
     * merged key-by-key instead of replaced wholesale.
     *
     * @param  array<string,mixed> $current
     * @param  array<string,mixed> $incoming
     * @return array<string,mixed>
     */
    private function mergeDeep(array $current, array $incoming): array
    {
        foreach ($incoming as $key => $value) {
            if (is_array($value) && is_array($current[$key] ?? null) && !array_is_list($value)) {
                $current[$key] = $this->mergeDeep($current[$key], $value);
                continue;
            }
            $current[$key] = $value;
        }

        return $current;
    }

    /**
     * Merge the pack's Customizer values into `<slug>_settings.customizer` - the
     * Customizer's own container, independent of Theme Options.
     *
     * @param array<string,mixed> $job
     * @param array<string,mixed> $customizer
     */
    private function applyCustomizer(array &$job, array $customizer): void
    {
        if ($customizer === []) {
            return;
        }
        $key = $this->settingsOptionKey();
        if ($key === '') {
            return;
        }
        $this->snapshotOption($job, $key);

        $row               = get_option($key);
        $row               = is_array($row) ? $row : [];
        $current           = is_array($row['customizer'] ?? null) ? $row['customizer'] : [];
        $row['customizer'] = array_merge($current, $customizer);
        update_option($key, $row);
    }

    /**
     * Import block-widget areas. Instances are renumbered onto free `widget_block`
     * slots (so existing widgets are never clobbered) and the imported sidebars are
     * repointed to the new ids - then the target areas are overwritten with that
     * list. `sidebars_widgets` + `widget_block` are snapshotted for rollback.
     *
     * @param array<string,mixed> $job
     * @param array<string,mixed> $widgets
     */
    private function applyWidgets(array &$job, array $widgets): void
    {
        $sidebars  = $widgets['sidebars_widgets'] ?? null;
        $instances = $widgets['widget_block'] ?? null;
        if (!is_array($sidebars) || $sidebars === []) {
            return;
        }

        $this->snapshotOption($job, 'sidebars_widgets');
        $this->snapshotOption($job, 'widget_block');

        $blocks = get_option('widget_block');
        $blocks = is_array($blocks) ? $blocks : ['_multiwidget' => 1];

        // Next free instance number, so imported widgets never collide.
        $next = 1;
        foreach (array_keys($blocks) as $k) {
            if (is_numeric($k)) {
                $next = max($next, (int) $k + 1);
            }
        }

        $numberMap = [];
        foreach ((array) $instances as $oldNumber => $instance) {
            if ((!is_int($oldNumber) && !ctype_digit((string) $oldNumber)) || !is_array($instance)) {
                continue;
            }
            $blocks[$next]                       = $instance;
            $numberMap[(string) (int) $oldNumber] = $next;
            $next++;
        }
        $blocks['_multiwidget'] = 1;

        $sidebarsOption = get_option('sidebars_widgets');
        $sidebarsOption = is_array($sidebarsOption) ? $sidebarsOption : [];

        foreach ($sidebars as $sidebarId => $blockIds) {
            if (!is_array($blockIds)) {
                continue;
            }
            $remapped = [];
            foreach ($blockIds as $blockId) {
                $blockId = (string) $blockId;
                if (!str_starts_with($blockId, 'block-')) {
                    continue;
                }
                $oldNumber = (string) (int) substr($blockId, 6);
                if (isset($numberMap[$oldNumber])) {
                    $remapped[] = 'block-' . $numberMap[$oldNumber];
                }
            }
            if ($remapped !== []) {
                $sidebarsOption[(string) $sidebarId] = $remapped;
            }
        }

        update_option('widget_block', $blocks);
        update_option('sidebars_widgets', $sidebarsOption);

        $job['imported']['widgets'] = (int) ($job['imported']['widgets'] ?? 0) + count($sidebars);
    }

    private function settingsOptionKey(): string
    {
        $slug = (string) $this->config->get('slug', '');
        return $slug === '' ? '' : $slug . '_settings';
    }

    /**
     * Effective per-call batch size: theme `demo_import.settings.batch_size`
     * config overlaid by the user's saved override (`<slug>_settings.demo_import`),
     * clamped to >= 1. Drives the resume-safe step batching above.
     */
    /**
     * A one-line, honest summary of what did not make it.
     */
    private function issueSummary(int $errorCount, int $warningCount): string
    {
        $parts = [];
        if ($errorCount > 0) {
            /* translators: %d: number of items that failed to import. */
            $parts[] = sprintf(_n('%d item failed', '%d items failed', $errorCount, 'jkd-toolkit'), $errorCount);
        }
        if ($warningCount > 0) {
            /* translators: %d: number of references (images, links) that could not be resolved. */
            $label   = _n(
                '%d link or image could not be added',
                '%d links or images could not be added',
                $warningCount,
                'jkd-toolkit'
            );
            $parts[] = sprintf($label, $warningCount);
        }

        return sprintf(
            /* translators: %s: a list like "3 items failed, 12 references could not be resolved". */
            __('Import finished with issues: %s.', 'jkd-toolkit'),
            implode(', ', $parts)
        );
    }

    /**
     * The wall-clock moment this request must stop starting new items.
     *
     * A fixed item count is the wrong unit: 20 posts is nothing, 20 media downloads
     * over a slow link is a minute. Yielding on TIME means the request returns
     * cleanly and the React loop calls us again, instead of being killed by the PHP
     * time limit mid-item - which is what orphans content outside the ledger.
     *
     * Deliberately well under the default `max_execution_time` of 30s.
     */
    private function deadline(): float
    {
        $budget = (float) apply_filters('jkd-toolkit/demo_import/time_budget', 20.0);

        return microtime(true) + max(1.0, $budget);
    }

    /**
     * Honour the `php_time_limit` setting.
     *
     * It has been a first-class knob in the Settings UI all along while
     * `set_time_limit()` was called precisely nowhere - the setting did nothing.
     */
    private function raiseTimeLimit(): void
    {
        $configured = $this->config->get('demo_import.settings', []);
        $limit      = is_array($configured) ? (int) ($configured['php_time_limit'] ?? 0) : 0;

        $key = $this->settingsOptionKey();
        if ($key !== '') {
            $row = get_option($key);
            if (is_array($row) && isset($row['demo_import']['php_time_limit'])) {
                $limit = (int) $row['demo_import']['php_time_limit'];
            }
        }

        if ($limit <= 0) {
            return;
        }

        // Hosts commonly disable it; calling a disabled function is a warning, not a
        // fatal, but there is no reason to trip it.
        $disabled = array_map('trim', explode(',', (string) ini_get('disable_functions')));
        if (in_array('set_time_limit', $disabled, true)) {
            return;
        }

        set_time_limit($limit);
    }

    /**
     * Preserve the post an overwrite is about to destroy.
     *
     * The overwritten post is deliberately NOT in `ledger.posts` (rollback must never
     * delete content the user already had), but without a snapshot rollback also
     * cannot RESTORE it - so it would delete the demo, report success, and leave
     * their original Home page permanently replaced by the demo's. A rollback that
     * lies is worse than no rollback.
     *
     * @param array<string,mixed> $job
     */
    private function snapshotOverwrittenPost(array &$job, int $postId): void
    {
        $job['ledger']['overwritten'] = (array) ($job['ledger']['overwritten'] ?? []);

        // Write-once: a second overwrite pass must not snapshot the DEMO's version.
        if (isset($job['ledger']['overwritten'][(string) $postId])) {
            return;
        }

        $post = get_post($postId);
        if ($post === null) {
            return;
        }

        $job['ledger']['overwritten'][(string) $postId] = [
            'post' => [
                'post_title'   => (string) $post->post_title,
                'post_name'    => (string) $post->post_name,
                'post_content' => (string) $post->post_content,
                'post_excerpt' => (string) $post->post_excerpt,
                'post_status'  => (string) $post->post_status,
                'post_type'    => (string) $post->post_type,
                'menu_order'   => (int) $post->menu_order,
                'post_parent'  => (int) $post->post_parent,
            ],
            'meta' => get_post_meta($postId),
        ];
    }

    private function batchSize(): int
    {
        $configured = $this->config->get('demo_import.settings', []);
        $size = is_array($configured) ? (int) ($configured['batch_size'] ?? 20) : 20;

        $key = $this->settingsOptionKey();
        if ($key !== '') {
            $row = get_option($key);
            if (is_array($row) && is_array($row['demo_import'] ?? null) && isset($row['demo_import']['batch_size'])) {
                $size = (int) $row['demo_import']['batch_size'];
            }
        }

        return max(1, $size);
    }

    // -------------------------------------------------------------------------
    // Step: done
    // -------------------------------------------------------------------------

    /**
     * @param array<string,mixed> $job
     * @return array<string,mixed>
     */
    private function stepDone(array $job): array
    {
        // Tell the truth. Per-item failures (a 404 image, a blocked mime, a dropped
        // reference) used to accumulate on the job and be read by nobody, while this
        // step reported a flat green "Import complete." - so a demo that lost 30 of
        // its 200 images looked like a clean success, and the user found out later.
        $errorCount   = count((array) ($job['errors'] ?? []));
        $warningCount = (int) ($job['warning_count'] ?? 0);
        $hasIssues    = $errorCount > 0 || $warningCount > 0;

        $job['status']       = $hasIssues ? 'complete_with_warnings' : 'complete';
        $job['completed_at'] = time();
        $job['step']         = 'done';
        $job['log']          = $hasIssues
            ? $this->issueSummary($errorCount, $warningCount)
            : 'Import complete.';
        unset($job['parsed']);

        $slug = (string) ($job['demo_slug'] ?? '');
        if ($slug !== '') {
            $history = get_option($this->historyKey(), []);
            if (!is_array($history)) {
                $history = [];
            }
            if (!in_array($slug, $history, true)) {
                $history[] = $slug;
            }
            update_option($this->historyKey(), $history, autoload: false);
        }

        delete_transient(self::LOCK_KEY);
        $this->forgetCachedPack($slug);

        $saved = $this->saveJob($job);
        do_action('jkd-toolkit/demo_import/complete', $saved);
        return $saved;
    }

    // -------------------------------------------------------------------------
    // Pack download + cache
    // -------------------------------------------------------------------------

    /**
     * Download and JSON-decode a pack. Returns null on any network / decode
     * failure or when the document is not a JkdToolkit pack envelope.
     *
     * @return array<string,mixed>|null
     */
    private function downloadPack(string $url): ?array
    {
        if ($url === '') {
            return null;
        }

        $response = wp_remote_get($url, ['timeout' => 30]);
        if (is_wp_error($response)) {
            return null;
        }
        $body = (string) wp_remote_retrieve_body($response);
        $data = json_decode($body, true);

        return is_array($data) && $this->isSupportedPack($data) ? $data : null;
    }

    /**
     * A pack this importer can actually honour.
     *
     * Schema 2 is a hard break: `content[].terms` became term IDS into a top-level
     * `terms[]` block, and without those ids `id_map.terms` cannot be filled at all -
     * so a v1 pack would import with taxonomy menu items and `default_category`
     * pointing at the SOURCE site's term ids. Refusing it loudly is the only honest
     * option; silently half-importing is not.
     *
     * @param array<string,mixed> $data
     */
    private function isSupportedPack(array $data): bool
    {
        return ($data['generator'] ?? '') === 'jkd-toolkit'
            && (int) ($data['schema'] ?? 0) === self::SUPPORTED_SCHEMA;
    }

    /**
     * Resolve the pack for an entry. A Hub demo has no public `url`; a handler
     * answers `jkd-toolkit/demo_import/resolve_pack` with the path to a locally
     * cached copy. Entries with a public `url` fall through to downloadPack().
     *
     * @param array<string,mixed> $entry
     * @return array<string,mixed>|null
     */
    private function resolvePack(string $slug, string $type, array $entry): ?array
    {
        $local = apply_filters('jkd-toolkit/demo_import/resolve_pack', null, $slug, $type, $entry);
        if (is_string($local) && $local !== '' && is_readable($local)) {
            $data = json_decode((string) file_get_contents($local), true);
            return is_array($data) && $this->isSupportedPack($data) ? $data : null;
        }

        return $this->downloadPack((string) ($entry['url'] ?? ''));
    }

    private function packCacheKey(string $slug): string
    {
        return self::PACK_CACHE_PREFIX . $this->config->get('source_id') . '_' . md5($slug);
    }

    /** @param array<string,mixed> $pack */
    private function cachePack(string $slug, array $pack): void
    {
        set_transient($this->packCacheKey($slug), $pack, 15 * MINUTE_IN_SECONDS);
    }

    /** @return array<string,mixed>|null */
    private function readCachedPack(string $slug): ?array
    {
        $cached = get_transient($this->packCacheKey($slug));
        return is_array($cached) ? $cached : null;
    }

    private function forgetCachedPack(string $slug): void
    {
        delete_transient($this->packCacheKey($slug));
    }

    // -------------------------------------------------------------------------
    // Catalogue lookup
    // -------------------------------------------------------------------------

    /**
     * Find a catalogue entry by slug across (or within) a content type.
     *
     * @return array<string,mixed>|null
     */
    private function findEntry(string $slug, string $type): ?array
    {
        $catalogTypes = $this->catalogTypes();
        $types = in_array($type, $catalogTypes, true) ? [$type] : $catalogTypes;

        foreach ($types as $t) {
            // Entries arrive through the hub_catalog filter.
            $entries = apply_filters('jkd-toolkit/demo_import/hub_catalog', [], $t);
            if (!is_array($entries)) {
                $entries = [];
            }
            foreach ($entries as $entry) {
                if (is_array($entry) && (string) ($entry['slug'] ?? '') === $slug) {
                    // Honour the same url alias the catalogue normalizer accepts.
                    $entry['url'] = (string) ($entry['url'] ?? $entry['content_url'] ?? '');
                    return $entry;
                }
            }
        }

        return null;
    }

    private function postTypeLabel(string $postType): string
    {
        if (function_exists('get_post_type_object')) {
            $object = get_post_type_object($postType);
            if (is_object($object) && isset($object->labels->name) && is_string($object->labels->name)) {
                return $object->labels->name;
            }
        }
        return ucfirst(str_replace(['_', '-'], ' ', $postType));
    }

    // -------------------------------------------------------------------------
    // Shared job/ledger helpers (compatible with DemoImportService rollback)
    // -------------------------------------------------------------------------

    /**
     * Translate a source post id, or null when it was not imported.
     *
     * Returning the SOURCE id when there is no mapping - which this used to do -
     * is never safe. On a customer's site post 12 is their private draft, and
     * writing it into `page_on_front` makes WordPress serve that draft as the
     * site's home page. An unmapped id is dropped; the caller decides what to do
     * with the absence.
     *
     * @param array<string,mixed> $job
     */
    private function remapPostId(array $job, int $oldId): ?int
    {
        if ($oldId <= 0) {
            return null;
        }

        $mapped = $job['id_map']['posts'][(string) $oldId] ?? null;

        return $mapped === null ? null : (int) $mapped;
    }

    /**
     * Translate a source term id, or null when it was not imported.
     *
     * @param array<string,mixed> $job
     */
    private function remapTermId(array $job, int $oldId): ?int
    {
        if ($oldId <= 0) {
            return null;
        }

        $mapped = $job['id_map']['terms'][(string) $oldId] ?? null;

        return $mapped === null ? null : (int) $mapped;
    }

    /**
     * Fold this step's dropped references into the job so the run can report them.
     *
     * @param  array<string,mixed> $job
     * @return array<string,mixed>
     */
    private function recordWarnings(array $job, RemapWarnings $warnings): array
    {
        if (!$warnings->any()) {
            return $job;
        }

        $job['warnings']         = array_merge((array) ($job['warnings'] ?? []), $warnings->all());
        $job['warning_count']    = (int) ($job['warning_count'] ?? 0) + $warnings->count();

        return $job;
    }

    /**
     * An attachment a previous run already sideloaded from this exact URL, or 0.
     *
     * @see self::SOURCE_URL_META
     */
    private function findImportedAttachment(string $url): int
    {
        $ids = get_posts([
            'post_type'        => 'attachment',
            'post_status'      => 'inherit',
            'numberposts'      => 1,
            'fields'           => 'ids',
            'meta_key'         => self::SOURCE_URL_META,
            'meta_value'       => $url,
            // phpcs:ignore WordPressVIPMinimum.Performance.WPQueryParams.SuppressFilters_suppress_filters -- raw export/import, filters must not mutate content.
            'suppress_filters' => true,
            'no_found_rows'    => true,
        ]);

        return is_array($ids) && $ids !== [] ? (int) $ids[0] : 0;
    }

    /**
     * Find an existing post id matching a slug within a post type (any editable
     * status, never trash). 0 when none - the "no conflict" signal.
     */
    private function findExistingPostId(string $slug, string $postType): int
    {
        $ids = get_posts([
            'name'             => $slug,
            'post_type'        => $postType,
            'post_status'      => ['publish', 'draft', 'pending', 'private', 'future'],
            'numberposts'      => 1,
            'fields'           => 'ids',
            // phpcs:ignore WordPressVIPMinimum.Performance.WPQueryParams.SuppressFilters_suppress_filters -- raw export/import, filters must not mutate content.
            'suppress_filters' => true,
            'no_found_rows'    => true,
        ]);

        return is_array($ids) && $ids !== [] ? (int) $ids[0] : 0;
    }

    /**
     * Derive a free slug for a duplicated entry: <slug>-2, -3, ... until unused.
     */
    private function makeUniqueSlug(string $slug, string $postType): string
    {
        $n         = 2;
        $candidate = $slug . '-2';
        while ($this->findExistingPostId($candidate, $postType) > 0) {
            $n++;
            $candidate = $slug . '-' . $n;
        }

        return $candidate;
    }

    /**
     * Rewire a nav_menu_item's stored references, so a menu that linked to an
     * imported page/category (or to a parent menu item) follows the new id.
     *
     * A menu item binds to EITHER a post or a term, and `_menu_item_type` says
     * which. Only the `post_type` branch used to be handled, so a category link
     * kept the demo site's term id and quietly pointed at whatever taxonomy term
     * happened to hold it - usually "Uncategorized", sometimes nothing.
     *
     * An item whose target was not imported is DELETED. There is no safe
     * degradation for an object-bound menu item without its object: leaving it
     * would link the customer's menu to a stranger's post.
     *
     * @param array<string,mixed> $job
     */
    private function remapMenuItemMeta(array $job, int $menuItemId, IdRemapper $remapper, string $surface): void
    {
        $type      = (string) get_post_meta($menuItemId, '_menu_item_type', true);
        $namespace = match ($type) {
            'post_type' => IdMap::POSTS,
            'taxonomy'  => IdMap::TERMS,
            default     => null, // `custom` carries a raw URL - nothing to remap.
        };

        if ($namespace !== null) {
            $objectId = (int) get_post_meta($menuItemId, '_menu_item_object_id', true);
            $target   = $remapper->id($objectId, $namespace, $surface);

            if ($target === null) {
                wp_delete_post($menuItemId, true);
                return;
            }

            update_post_meta($menuItemId, '_menu_item_object_id', $target);
        }

        // A parent that was not imported means this item is now top-level, which is
        // a fine outcome - unlike inheriting a stranger's menu item as its parent.
        $parent = (int) get_post_meta($menuItemId, '_menu_item_menu_item_parent', true);
        if ($parent > 0) {
            $target = $remapper->id($parent, IdMap::POSTS, $surface);
            update_post_meta($menuItemId, '_menu_item_menu_item_parent', $target ?? 0);
        }
    }

    /** @param array<string,mixed> $job */
    private function snapshotOption(array &$job, string $key): void
    {
        if (!array_key_exists($key, $job['ledger']['options'])) {
            $job['ledger']['options'][$key] = get_option($key, null);
        }
    }

    private function jobKey(): string
    {
        return self::JOB_KEY_PREFIX . $this->config->get('source_id');
    }

    private function historyKey(): string
    {
        return self::HISTORY_KEY_PREFIX . $this->config->get('source_id');
    }

    /** @return array<string,mixed> */
    private function loadJob(): array
    {
        $job = get_option($this->jobKey(), ['status' => 'idle']);
        if (!is_array($job)) {
            $job = ['status' => 'idle'];
        }
        // Merge PER KEY, not per block: a job written before `urls` / `overwritten`
        // existed still carries a `ledger`, so a whole-block `??` would leave the new
        // sub-keys undefined.
        $job['id_map'] = array_merge(
            ['posts' => [], 'attachments' => [], 'terms' => [], 'comments' => [], 'urls' => [], 'users' => []],
            is_array($job['id_map'] ?? null) ? $job['id_map'] : [],
        );
        $job['ledger'] = array_merge(
            ['posts' => [], 'attachments' => [], 'terms' => [], 'comments' => [], 'options' => [], 'overwritten' => []],
            is_array($job['ledger'] ?? null) ? $job['ledger'] : [],
        );
        $job['imported'] = array_merge(
            ['posts' => 0, 'terms' => 0, 'media' => 0, 'menus' => 0, 'widgets' => 0, 'comments' => 0, 'rewritten' => 0],
            is_array($job['imported'] ?? null) ? $job['imported'] : [],
        );
        $job['errors']       = is_array($job['errors'] ?? null) ? $job['errors'] : [];
        $job['warnings']     = is_array($job['warnings'] ?? null) ? $job['warnings'] : [];
        $job['failed_media'] = is_array($job['failed_media'] ?? null) ? $job['failed_media'] : [];

        return $job;
    }

    /**
     * @param array<string,mixed> $job
     * @return array<string,mixed>
     */
    private function saveJob(array $job): array
    {
        // Bound the row here rather than at every append site: the job is now written
        // once per ITEM, so an unbounded error list would be re-serialized hundreds of
        // times. The true count survives so the summary can still be honest.
        $errors = (array) ($job['errors'] ?? []);
        if (count($errors) > self::MAX_ERRORS) {
            $job['error_overflow'] = count($errors) - self::MAX_ERRORS;
            $job['errors']         = array_slice($errors, 0, self::MAX_ERRORS);
        }

        // Every write is a heartbeat. The stale check compares against THIS, not
        // against `started_at`: a legitimately long import (a big pack on a slow
        // host) makes progress the whole time, and judging it by when it started
        // declared it interrupted while it was still working.
        $job['updated_at'] = time();

        update_option($this->jobKey(), $job, autoload: false);
        return $job;
    }

    /** @return array<string,mixed> */
    private function failedJob(string $slug, string $error): array
    {
        delete_transient(self::LOCK_KEY);

        return [
            'status'       => 'failed',
            'engine'       => 'pack',
            'demo_slug'    => $slug,
            'step'         => 'init',
            'log'          => $error,
            'done'         => 0,
            'total'        => 0,
            'id_map'       => ['posts' => [], 'attachments' => [], 'terms' => [], 'comments' => []],
            'ledger'       => ['posts' => [], 'attachments' => [], 'terms' => [], 'comments' => [], 'options' => []],
            'imported'     => ['posts' => 0, 'terms' => 0, 'media' => 0, 'menus' => 0, 'widgets' => 0, 'comments' => 0, 'rewritten' => 0],
            'errors'       => [$error],
            'started_at'   => time(),
            'completed_at' => null,
        ];
    }
}
