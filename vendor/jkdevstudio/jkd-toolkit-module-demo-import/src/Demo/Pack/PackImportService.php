<?php

declare(strict_types=1);

namespace JkdToolkit\Demo\Pack;

use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Demo\MediaImporter;
use JkdToolkit\Demo\Remap\IdMap;
use JkdToolkit\Demo\Remap\IdRemapper;
use JkdToolkit\Demo\Remap\RemapWarnings;
use JkdToolkit\Modules\Integrations\IntegrationsStorage;
use JkdToolkit\Controls\Sanitizers\WriteReport;
use JkdToolkit\Modules\ThemeOptions\ThemeOptionsStorage;
use JkdToolkit\Services\NativeFontLibrary;

/**
 * Typed JSON pack importer - consumes the portable packs produced by
 * {@see \JkdToolkit\Demo\Export\ExportService} (content[] / media[] / settings{}).
 *
 * The engine behind the demo gallery's Install modal. Two public surfaces:
 *   - analyze()      - download + inspect a pack, returning the selectable "data
 *                      groups" the modal renders as checkboxes (one per post
 *                      type, plus Media, Site settings, Widget Areas, Theme
 *                      Options, Customizer and Fonts when the pack has them).
 *   - processBatch() - the step machine the React modal drives one POST at a
 *                      time: init -> requirements -> terms -> media -> content ->
 *                      rewrite -> settings -> done. Each call returns the job state (status,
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
 * Job state, the rollback ledger and the import-history option live here;
 * DemoImportService reads and writes them through {@see loadJob()} / {@see saveJob()}
 * for `/demo/progress`, `/demo/cancel` and `/demo/rollback`.
 *
 * Hooks fired (theme integration surface):
 *   - jkd-toolkit/demo_import/before_init    ($slug)
 *   - jkd-toolkit/demo_import/after_terms    ($job)
 *   - jkd-toolkit/demo_import/after_media    ($job)
 *   - jkd-toolkit/demo_import/after_posts    ($job)
 *   - jkd-toolkit/demo_import/after_rewrite  ($job)
 *   - jkd-toolkit/demo_import/after_config   ($job)   (settings step)
 *   - jkd-toolkit/demo_import/complete       ($job)
 *   - jkd-toolkit/demo_import/remap_meta ($objectType, $objectId, $maps, $entry)
 *     where $objectType is 'post' | 'term' and $maps carries the attachments /
 *     posts / terms id maps
 *
 * Filters: .../hub_catalog, .../resolve_pack, .../time_budget, .../batch_size,
 * .../ensure_integration, .../id_options, .../id_meta_keys, .../id_list_keys,
 * .../block_refs, .../remap_values, .../owned_meta_keys, .../install_fonts
 * (.../max_attachment_bytes is read by MediaImporter)
 */
final class PackImportService
{
    /** Resolved once per request: every imported post is filed under it. */
    private ?int $ownerId = null;

    /** Why the last resolvePack() returned null, in the user's terms. */
    private string $packError = '';

    private const JOB_KEY_PREFIX     = 'JkdToolkit_import_job_';
    private const HISTORY_KEY_PREFIX = 'JkdToolkit_import_history_';
    public const LOCK_KEY            = 'JkdToolkit_demo_import_lock';
    public const PACK_CACHE_PREFIX   = 'JkdToolkit_pack_cache_';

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

    /**
     * The block-theme post types core scopes to ONE theme through the `wp_theme` term. A demo's
     * `header.html` is meant to REPLACE the theme's, so these always overwrite -
     * duplicating one as `header-2` yields a template WordPress never resolves.
     * Patterns and block menus are referenced by id, so they follow the user's
     * strategy: forcing them would replace a customer's own pattern of the same name.
     */
    public const THEME_TYPES = ['wp_template', 'wp_template_part', 'wp_global_styles'];

    /**
     * Types whose slug is not an identity the user would recognise as a "conflict".
     * A menu item's slug is derived noise; an attachment's is its filename.
     */
    private const NO_CONFLICT_TYPES = ['nav_menu_item', 'attachment'];

    /** Full content-type set - the fallback when no registry is injected. */
    private const CATALOG_TYPES = ['demos', 'pages'];

    /**
     * A run that ended in one of these may have left content behind that only its
     * ledger knows about, so the next `init` carries the ledger forward. A Stop
     * (`cancelled`) and a mid-run failure leave exactly what a crash leaves.
     */
    private const INHERIT_STATUSES = ['running', 'interrupted', 'cancelled', 'failed'];

    /** The steps that run on the pack `init` stored. */
    private const STEPS_AFTER_INIT = ['requirements', 'terms', 'media', 'content', 'rewrite', 'settings', 'done'];

    /** Content-only site options the importer is allowed to apply. Mirrors the
     *  export whitelist - identity / URLs / permalinks are never touched. */
    private const SETTINGS_KEYS = [
        'show_on_front', 'page_on_front', 'page_for_posts',
        'posts_per_page', 'default_category', 'default_comment_status',
        'sticky_posts', 'wp_page_for_privacy_policy',
    ];

    /**
     * Options whose value is an id into the pack, as `option name => id namespace`.
     *
     * Only WordPress's own: the toolkit ships no third-party option names here. A
     * theme or plugin that stores such a pointer declares it through
     * `jkd-toolkit/demo_import/id_options`, and the export reads the SAME filter,
     * so the pair is declared once and both sides agree.
     */
    private const ID_OPTIONS = [
        // WordPress's own: the site icon, and the block themes' site logo.
        'site_icon' => IdMap::ATTACHMENTS,
        'site_logo' => IdMap::ATTACHMENTS,
    ];

    /**
     * Classic widget keys that hold an id, as `id_base => [key => id namespace]`.
     * WordPress's own widgets only; a theme or plugin widget declares its keys
     * through `jkd-toolkit/demo_import/widget_refs`.
     */
    public const WIDGET_REFS = [
        'media_image'   => ['attachment_id' => IdMap::ATTACHMENTS],
        'media_audio'   => ['attachment_id' => IdMap::ATTACHMENTS],
        'media_video'   => ['attachment_id' => IdMap::ATTACHMENTS],
        'media_gallery' => ['ids' => IdMap::ATTACHMENTS],
        'nav_menu'      => ['nav_menu' => IdMap::TERMS],
    ];

    /** A widget id, `<id_base>-<number>`. The id_base names an option, so it stays plain. */
    public const WIDGET_ID = '/^([a-z0-9_-]{1,100})-(\d+)$/i';

    /** Widget instance keys that hold markup: a block widget, Text, Custom HTML. */
    private const WIDGET_MARKUP_KEYS = ['content', 'text'];

    private readonly \JkdToolkit\Demo\PreflightService $preflight;

    /**
     * How many of one step's warnings (or errors) reach the log verbatim. A pack
     * that fails on every row would otherwise flood the file, and the rotation
     * would then eat the beginning of the run - the part that says what happened.
     */
    private const TRAIL_ITEM_CAP = 20;

    /** Consecutive media failures with the same cause that stop the media step. */
    private const MEDIA_FAIL_STREAK = 5;

    public function __construct(
        private readonly ConfigManager        $config,
        // Optional; null when the Theme Options module is absent.
        private readonly ?ThemeOptionsStorage $themeOptionsStorage = null,
        private readonly ?IntegrationsStorage $integrationsStorage = null,
        // Active content types (this module registers `demos`; add-ons add the rest).
        // Null falls back to the full set for bare unit-test construction.
        private readonly ?\JkdToolkit\Demo\DemoTypeRegistry $typeRegistry = null,
        ?\JkdToolkit\Demo\PreflightService $preflight = null,
        // Optional so unit construction stays a one-liner; supplied in bootstrap.
        private readonly ?\JkdToolkit\Services\LoggerInterface $log = null,
        // Null in a build without the plugin installer: requirements are then
        // reported, never installed.
        private readonly ?\JkdToolkit\Demo\RequirementInstaller $requirements = null,
        // Null when the Customizer module is absent: the pack's customizer block
        // then has no module to own it and is not written.
        private readonly ?\JkdToolkit\Services\CustomizerService $customizer = null,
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
            'slug' => (string) ($job['demo_slug'] ?? ''),
            'type' => (string) ($job['demo_type'] ?? ''),
        ];

        if (isset($job['done'], $job['total'])) {
            $context['progress'] = (int) $job['done'] . '/' . (int) $job['total'];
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

    /**
     * One log line for a warning or error entry.
     *
     * Both lists carry arrays as well as strings - a media failure is
     * `{url, message}` and a dropped reference is `{surface, namespace,
     * source_id}` - so casting the entry to a string emitted "Array" and a PHP
     * notice, losing the only detail worth logging.
     */
    private function trailText(mixed $entry): string
    {
        if (is_string($entry)) {
            return $entry;
        }

        if (!is_array($entry)) {
            return (string) wp_json_encode($entry);
        }

        if (isset($entry['message'])) {
            return isset($entry['url'])
                ? (string) $entry['url'] . ': ' . (string) $entry['message']
                : (string) $entry['message'];
        }

        if (isset($entry['surface'], $entry['namespace'])) {
            return sprintf(
                'Dropped %s reference %s on %s',
                (string) $entry['namespace'],
                (string) ($entry['source_id'] ?? '?'),
                (string) $entry['surface'],
            );
        }

        return (string) wp_json_encode($entry);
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
     *   error?: string,
     *   site: array{name:string,url:string},
     *   groups: list<array{id:string,kind:string,post_type?:string,label:string,count:int}>,
     *   preflight?: array<string,mixed>
     * }
     */
    public function analyze(string $slug, string $type): array
    {
        $entry = $this->findEntry($slug, $type);
        if ($entry === null) {
            return ['error' => __('This demo is no longer available. Reload the page and try again.', 'jkd-toolkit'), 'site' => ['name' => '', 'url' => ''], 'groups' => []];
        }

        $pack = $this->resolvePack($slug, $type, $entry);
        if ($pack === null) {
            return ['error' => $this->packFailure(), 'site' => ['name' => '', 'url' => ''], 'groups' => []];
        }
        $pack = $this->scopePack($pack, $type);

        $this->cachePack($slug, $type, $pack);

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
     * not in config.
     *
     * @return array<string,mixed>|null
     */
    public function pack(string $slug, string $type): ?array
    {
        $entry = $this->findEntry($slug, $type);
        if ($entry === null) {
            return null;
        }

        $pack = $this->readCachedPack($slug, $type) ?? $this->resolvePack($slug, $type, $entry);
        if ($pack !== null) {
            $pack = $this->scopePack($pack, $type);
            $this->cachePack($slug, $type, $pack);
        }

        return $pack;
    }

    /**
     * A page pack is for cherry-picking: it brings the page's own content and media
     * into a site that keeps everything else it has. So nothing global rides along,
     * whatever the file carries - no site settings, widgets, Theme Options,
     * Customizer, theme mods or fonts, no menus or templates, and no required
     * plugins or integrations. What the page needs and the site lacks stays missing.
     *
     * @param  array<string,mixed> $pack
     * @return array<string,mixed>
     */
    private function scopePack(array $pack, string $type): array
    {
        if ($type !== 'pages' && ($pack['type'] ?? '') !== 'page') {
            return $pack;
        }

        // Synced patterns stay: the page's own blocks render them. Menus are the site's.
        $global = array_merge(['nav_menu_item', 'wp_navigation'], self::THEME_TYPES);

        $pack['content'] = array_values(array_filter(
            (array) ($pack['content'] ?? []),
            static fn($e): bool => is_array($e) && !in_array((string) ($e['post_type'] ?? 'post'), $global, true),
        ));
        foreach (['settings', 'widgets', 'theme_options', 'customizer', 'theme_mods', 'fonts'] as $block) {
            $pack[$block] = [];
        }
        $pack['required_plugins']      = [];
        $pack['required_integrations'] = [];

        return $pack;
    }

    /**
     * The post types a selection asks for, or null for everything. The Menus group
     * is sent as `nav_menu_item` and stands for block navigation too.
     *
     * @param  array<string,mixed> $selection
     * @return list<string>|null
     */
    private function wantedTypes(array $selection): ?array
    {
        if (!isset($selection['content']) || !is_array($selection['content'])) {
            return null;
        }
        $types = array_map('strval', $selection['content']);
        if (in_array('nav_menu_item', $types, true)) {
            $types[] = 'wp_navigation';
        }

        return $types;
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
        $groups     = [];
        $packLabels = $this->packPostTypeLabels($pack);

        // One content group per post type present in the pack.
        $byType = [];
        foreach (($pack['content'] ?? []) as $entry) {
            if (!is_array($entry)) {
                continue;
            }
            $pt = (string) ($entry['post_type'] ?? 'post');
            $byType[$pt] = ($byType[$pt] ?? 0) + 1;
        }
        // Menu items and block navigation are one thing to the user - a menu - and
        // neither works without the other, so they are one group.
        if (isset($byType['wp_navigation'])) {
            $byType['nav_menu_item'] = ($byType['nav_menu_item'] ?? 0) + $byType['wp_navigation'];
            unset($byType['wp_navigation']);
        }
        foreach ($byType as $postType => $count) {
            $groups[] = [
                'id'        => 'content:' . $postType,
                'kind'      => 'content',
                'post_type' => $postType,
                'label'     => $postType === 'nav_menu_item' ? __('Menus', 'jkd-toolkit') : $this->postTypeLabel($postType, $packLabels),
                'count'     => $count,
            ];
        }

        $mediaCount = count(array_filter((array) ($pack['media'] ?? []), 'is_array'));
        if ($mediaCount > 0) {
            $groups[] = ['id' => 'media', 'kind' => 'media', 'label' => __('Media', 'jkd-toolkit'), 'count' => $mediaCount];
        }

        $settings = $pack['settings'] ?? [];
        $settingsCount = is_array($settings) ? count($settings) : 0;
        if ($settingsCount > 0) {
            $groups[] = ['id' => 'settings', 'kind' => 'settings', 'label' => __('Site settings', 'jkd-toolkit'), 'count' => $settingsCount];
        }

        // Standalone site-data blocks - each a separately-selectable group.
        $widgets      = $pack['widgets'] ?? [];
        $widgetCount  = is_array($widgets) && is_array($widgets['sidebars_widgets'] ?? null)
            ? count($widgets['sidebars_widgets'])
            : 0;
        if ($widgetCount > 0) {
            $groups[] = ['id' => 'widgets', 'kind' => 'widgets', 'label' => __('Widget Areas', 'jkd-toolkit'), 'count' => $widgetCount];
        }

        // Theme Options is a `pro`-bundle module. In a Lite build it is absent, so
        // the group is not offered at all rather than offered and silently ignored -
        // a checkbox that does nothing is worse than no checkbox.
        $themeOptions = $pack['theme_options'] ?? [];
        $toCount      = is_array($themeOptions) ? count($themeOptions) : 0;
        if ($toCount > 0 && $this->themeOptionsStorage !== null) {
            $groups[] = ['id' => 'theme_options', 'kind' => 'theme_options', 'label' => __('Theme Options', 'jkd-toolkit'), 'count' => $toCount];
        }

        $customizer = $pack['customizer'] ?? [];
        $czCount    = is_array($customizer) ? count($customizer) : 0;
        if ($czCount > 0) {
            $groups[] = ['id' => 'customizer', 'kind' => 'customizer', 'label' => __('Customizer Settings', 'jkd-toolkit'), 'count' => $czCount];
        }

        // The font library the typography values name. Deselecting it leaves the
        // demo's fonts pointing at families this site does not have.
        $fonts      = $pack['fonts'] ?? [];
        $fontCount  = is_array($fonts) ? count((array) ($fonts['library'] ?? [])) + count((array) ($fonts['native'] ?? [])) : 0;
        if ($fontCount > 0) {
            $groups[] = ['id' => 'fonts', 'kind' => 'fonts', 'label' => __('Fonts', 'jkd-toolkit'), 'count' => $fontCount];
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

        $pack = $this->readCachedPack($slug, $type) ?? $this->resolvePack($slug, $type, $entry);
        if ($pack === null) {
            return ['conflicts' => [], 'count' => 0];
        }
        $pack = $this->scopePack($pack, $type);
        // Keep the freshly downloaded pack hot so the init step does not re-fetch.
        $this->cachePack($slug, $type, $pack);

        $packLabels = $this->packPostTypeLabels($pack);

        $wantTypes = $this->wantedTypes($selection);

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
                || in_array($pt, self::THEME_TYPES, true)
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
                    'label'       => $this->postTypeLabel($pt, $packLabels),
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
     * The `init` selection for a set of group ids, as `analyze()` reports them.
     *
     * @param  list<array<string,mixed>> $groups
     * @param  list<string>              $wanted
     * @return array<string,mixed>
     */
    public static function selection(array $groups, array $wanted): array
    {
        $content = [];
        foreach ($groups as $group) {
            if (($group['kind'] ?? '') === 'content'
                && in_array((string) $group['id'], $wanted, true)
                && isset($group['post_type'])
            ) {
                $content[] = (string) $group['post_type'];
            }
        }

        $selection = ['content' => $content];
        foreach (['media', 'settings', 'widgets', 'theme_options', 'customizer', 'fonts'] as $block) {
            $selection[$block] = in_array($block, $wanted, true);
        }

        return $selection;
    }

    /** The machine's steps, in the order they run. */
    public const STEPS = ['init', 'requirements', 'terms', 'media', 'content', 'rewrite', 'settings', 'done'];

    /**
     * The step the running import needs next, or null when no import is running.
     * A step reports `done < total` until its cursor reaches the end, so it is
     * asked for again until then; a finished step hands over to the next one.
     */
    public function nextStep(): ?string
    {
        $job = $this->loadJob();
        if (($job['status'] ?? '') !== 'running') {
            return null;
        }

        $step  = (string) ($job['step'] ?? 'init');
        $index = array_search($step, self::STEPS, true);
        if ($index === false) {
            return null;
        }
        if ((int) ($job['done'] ?? 0) < (int) ($job['total'] ?? 0)) {
            return $step;
        }

        return self::STEPS[$index + 1] ?? null;
    }

    /**
     * Process one step of a pack import.
     *
     * @param string               $slug      Catalogue entry slug.
     * @param string               $type      Catalogue type (demos / pages / ...).
     * @param string               $step      init|requirements|terms|media|content|rewrite|settings|done.
     * @param array<string,mixed>  $selection On `init`: { content: string[], media, settings, widgets,
     *                                       theme_options, customizer, fonts, requirements: bool,
     *                                       strategy, skip_integrations, clear_widgets, thumbnails }.
     * @return array<string,mixed>
     */
    public function processBatch(string $slug, string $type, string $step, array $selection = []): array
    {
        // One step at a time per site. The SPA resends a step whose response it
        // lost, and a slow step is still running when the resend arrives: two
        // requests then walked the same cursor, each saving the job over the other,
        // and the loser's posts and files landed in no ledger. The second request
        // is told to wait instead.
        $claim = $this->claimStep($step);
        if ($claim === null) {
            return [
                'status' => 'busy',
                'step'   => $step,
                'log'    => __('The previous step is still running...', 'jkd-toolkit'),
                'done'   => 0,
                'total'  => 0,
            ];
        }

        try {
            return $this->runStep($slug, $type, $step, $selection);
        } finally {
            // Only our own claim: a request that outlived the TTL must not delete
            // the lock a later request took over.
            wp_cache_delete($this->stepLockKey(), 'options');
            if ((string) get_option($this->stepLockKey(), '') === $claim) {
                delete_option($this->stepLockKey());
            }
        }
    }

    /** How long a step lock is honoured before a new request may take it over. */
    public const STEP_LOCK_TTL = 300;

    public function stepLockKey(): string
    {
        return $this->jobKey() . '_step_lock';
    }

    /**
     * Take the per-step lock and return the claim, or null while another request holds it. A lock
     * older than {@see STEP_LOCK_TTL} belongs to a request that died without its
     * `finally` (a fatal, a killed worker) and is taken over.
     */
    private function claimStep(string $step): ?string
    {
        $key   = $this->stepLockKey();
        // "<time>:<random>:<step>" - the time ages the lock, the random part tells
        // this request's claim apart from one that replaced it, and the step is
        // what a request that died leaves behind: the job row still names the
        // step before it, which had finished.
        $claim = time() . ':' . wp_generate_password(8, false) . ':' . sanitize_key($step);
        if (add_option($key, $claim, '', false)) {
            return $claim;
        }

        wp_cache_delete($key, 'options');
        $held = (int) get_option($key, 0);
        if ($held > 0 && time() - $held < self::STEP_LOCK_TTL) {
            return null;
        }

        // shortcut: add_option() checks then inserts, and a takeover is a plain
        // write, so two requests landing in the same instant can both pass. The
        // lock only has to stop a resend arriving seconds later; INSERT IGNORE via
        // $wpdb closes it if it ever has to be strict.
        update_option($key, $claim, false);
        return $claim;
    }

    /**
     * @param array<string,mixed> $selection
     * @return array<string,mixed>
     */
    private function runStep(string $slug, string $type, string $step, array $selection): array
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

        // A cancelled run answers its own remaining steps. `init` starts a NEW run:
        // answered with the old row, every import after a Stop read "stopped".
        if ($step !== 'init' && ($job['status'] ?? '') === 'cancelled') {
            delete_transient(self::LOCK_KEY);
            unset($job['parsed']);
            return $job;
        }

        // Every later step reads the pack `init` stored. Without it (its write
        // failed, or the run was marked interrupted, which drops it) each step
        // imported nothing and `done` reported "Import complete."
        if (in_array($step, self::STEPS_AFTER_INIT, true) && (($job['status'] ?? '') !== 'running' || !isset($job['parsed']))) {
            delete_transient(self::LOCK_KEY);
            return ['status' => 'failed', 'errors' => ['This import stopped and lost its place. Start it again.']];
        }

        $startedAt = microtime(true);

        try {
            $result = $this->withCatalogueHtml($job, $step, fn(): array => match ($step) {
                'init'         => $this->stepInit($slug, $type, $selection, $job),
                'requirements' => $this->stepRequirements($job),
                'terms'        => $this->stepTerms($job),
                'media'    => $this->stepMedia($job),
                'content'  => $this->stepContent($job),
                'rewrite'  => $this->stepRewrite($job),
                'settings' => $this->stepSettings($job),
                'done'     => $this->stepDone($job),
                default    => throw new \InvalidArgumentException(esc_html("Unknown step: {$step}")),
            });
        } catch (ImportCancelled $e) {
            // Stop import landed while this step ran; saveJob() kept the cancel.
            delete_transient(self::LOCK_KEY);
            $result = $this->loadJob();
        }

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
     * Run a step with WordPress's HTML filter (kses) lifted for a pack from the
     * theme's own catalogue. A user without `unfiltered_html` (a site Administrator
     * on multisite) otherwise has SVG, iframes, `<style>` and parts of the Styles
     * JSON stripped from every post the import writes, and the run still ends green.
     * A file or URL pack keeps the filter: lifting it there would let a site admin
     * plant a script that runs in the network admin's browser.
     *
     * @param array<string,mixed>        $job
     * @param callable(): array<string,mixed> $run
     * @return array<string,mixed>
     */
    private function withCatalogueHtml(array $job, string $step, callable $run): array
    {
        $lift = $step !== 'init' && !empty($job['trusted']) && self::ksesActive();
        if ($lift) {
            kses_remove_filters();
        }
        try {
            return $run();
        } finally {
            if ($lift) {
                kses_init_filters();
            }
        }
    }

    /** True when WordPress filters the HTML this request saves (the user lacks `unfiltered_html`). */
    private static function ksesActive(): bool
    {
        return function_exists('kses_remove_filters') && has_filter('content_save_pre', 'wp_filter_post_kses') !== false;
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

        $context = $this->jobContext($result + ['demo_slug' => $before['demo_slug'] ?? '', 'demo_type' => $before['demo_type'] ?? '']);
        $context['step']    = $step;
        $context['seconds'] = round($seconds, 3);
        if ($step === 'init') {
            // What the rest of the log cannot tell: whether the user's posts were
            // overwritten or copied, and how big the run is.
            $context['strategy'] = (string) ($result['strategy'] ?? '');
            $context['pack']     = [
                'content' => count((array) ($result['parsed']['content'] ?? [])),
                'media'   => count((array) ($result['parsed']['media'] ?? [])),
            ];
        }

        $status = (string) ($result['status'] ?? '');
        if ($status === 'failed') {
            $errors = is_array($result['errors'] ?? null) ? $result['errors'] : [];
            $last   = $errors !== [] ? $this->trailText(end($errors)) : (string) ($result['error'] ?? $result['log'] ?? '');
            $this->trail('error', 'step failed', $context + ['error' => mb_substr($last, 0, 500), 'stage' => $step, 'report' => 'demo_import_failed']);
        } else {
            $this->trail('info', 'step ' . $step, $context + ['status' => $status]);
        }

        // Only what THIS step added - a step re-logging the whole accumulated list
        // would repeat every earlier problem on every later step.
        $seen = static fn(array $job, string $key): array => is_array($job[$key] ?? null) ? $job[$key] : [];
        foreach (['warnings' => 'warning', 'errors' => 'error'] as $key => $level) {
            $fresh = array_slice($seen($result, $key), count($seen($before, $key)));
            foreach (array_slice($fresh, 0, self::TRAIL_ITEM_CAP) as $entry) {
                $this->trail($level, $this->trailText($entry), ['slug' => $context['slug'], 'step' => $step]);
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
            return $this->refuseInit($previous, $slug, __('This demo is no longer available. Reload the page and try again.', 'jkd-toolkit'));
        }

        do_action('jkd-toolkit/demo_import/before_init', $slug);

        $pack = $this->readCachedPack($slug, $type) ?? $this->resolvePack($slug, $type, $entry);
        if ($pack === null) {
            return $this->refuseInit($previous, $slug, $this->packFailure());
        }
        $pack = $this->scopePack($pack, $type);

        // Normalize the selection. An empty selection means "everything".
        $wantTypes    = $this->wantedTypes($selection);
        $wantMedia    = !array_key_exists('media', $selection) || (bool) $selection['media'];
        $wantSettings = !array_key_exists('settings', $selection) || (bool) $selection['settings'];
        $wantWidgets  = !array_key_exists('widgets', $selection) || (bool) $selection['widgets'];
        $wantThemeOpt = !array_key_exists('theme_options', $selection) || (bool) $selection['theme_options'];
        $wantCustom   = !array_key_exists('customizer', $selection) || (bool) $selection['customizer'];
        $wantFonts    = !array_key_exists('fonts', $selection) || (bool) $selection['fonts'];
        $wantRequired = !array_key_exists('requirements', $selection) || (bool) $selection['requirements'];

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
        $fonts        = $wantFonts && is_array($pack['fonts'] ?? null) ? $pack['fonts'] : [];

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
            // A catalogue pack is the theme author's own content; a file or URL is not.
            'trusted'      => empty($entry['adhoc']),
            'strategy'     => $strategy,
            // Kept verbatim so /demo/progress can hand it back: the progress
            // checklist is built from the selection, and only the tab that
            // started the run holds it in memory. Without this a second tab
            // watching the run drew the generic list instead.
            'selection'    => $selection,
            // Empty every widget area before the demo's own are applied. Opt-in: on a
            // site that is already built, those widgets are the owner's.
            'clear_widgets' => $type !== 'pages' && (bool) ($selection['clear_widgets'] ?? false),
            // Build the theme's cropped image sizes as each attachment lands. On by
            // default (that is what WordPress does); off imports markedly faster on a
            // theme that registers many sizes, at the cost of full-size images on the
            // front end until something regenerates them.
            'thumbnails'   => !array_key_exists('thumbnails', $selection) || (bool) $selection['thumbnails'],
            'step'         => 'init',
            'log'          => __('Preparing import...', 'jkd-toolkit'),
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
                'fonts'         => $fonts,
                'theme_mods'    => $wantCustom && is_array($pack['theme_mods'] ?? null) ? $pack['theme_mods'] : [],
                'required_plugins'      => $wantRequired ? array_values((array) ($pack['required_plugins'] ?? [])) : [],
                // The importer may turn down integrations the pack declares: a demo
                // built with ten of them should not force all ten on a site that
                // wants three. A skipped one is neither installed nor turned on;
                // content of a post type only it registers is then skipped too.
                'required_integrations' => $wantRequired ? array_values(array_filter(
                    (array) ($pack['required_integrations'] ?? []),
                    fn($e): bool => !in_array(
                        sanitize_key(is_array($e) ? (string) ($e['slug'] ?? '') : (string) $e),
                        array_merge(
                            array_map('sanitize_key', array_map('strval', (array) ($selection['skip_integrations'] ?? []))),
                            // Ones this site cannot get are skipped, never failed.
                            $this->preflight->unavailableIntegrations($pack),
                        ),
                        true
                    )
                )) : [],
            ],
            'pending_attachment_parents' => [],
            'id_map'       => $inherited['id_map'],
            'ledger'       => $inherited['ledger'],
            'imported'     => ['plugins' => 0, 'posts' => 0, 'terms' => 0, 'media' => 0, 'menus' => 0, 'widgets' => 0, 'comments' => 0, 'rewritten' => 0],
            // One row per declared requirement and what became of it, so the
            // success screen can name what the user still has to install.
            'requirements' => [],
            'errors'       => [],
            'warnings'     => [],
            'failed_media' => [],
            'started_at'   => time(),
            'completed_at' => null,
        ];

        return $this->saveJob($job);
    }

    /**
     * Answer an `init` that could not start, without losing the last run.
     *
     * The previous row may be a run that never finished - its ledger is the only
     * record of what it wrote. Saving the refusal over it (what used to happen when
     * a download failed) made that content unreachable to rollback, and the next
     * `init` had nothing left to inherit. So the refusal is only stored when there
     * is nothing to keep.
     *
     * @param  array<string,mixed> $previous
     * @return array<string,mixed>
     */
    private function refuseInit(array $previous, string $slug, string $error): array
    {
        $failed = $this->failedJob($slug, $error);
        if (in_array((string) ($previous['status'] ?? ''), self::INHERIT_STATUSES, true)) {
            return $failed;
        }

        return $this->saveJob($failed);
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
            'id_map' => ['posts' => [], 'attachments' => [], 'terms' => [], 'comments' => [], 'urls' => []],
            'ledger' => ['posts' => [], 'attachments' => [], 'terms' => [], 'comments' => [], 'options' => [], 'overwritten' => []],
        ];

        $status = (string) ($previous['status'] ?? '');
        if (!in_array($status, self::INHERIT_STATUSES, true)) {
            // That run can no longer be rolled back, so its snapshots go with it.
            foreach (array_keys((array) ($previous['ledger']['overwritten'] ?? [])) as $postId) {
                delete_option(self::snapshotKey($this->jobKey(), (int) $postId));
            }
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
    // Step: requirements
    // -------------------------------------------------------------------------

    /**
     * Install and activate what the pack declares it needs, BEFORE anything is
     * written: a taxonomy or post type belongs to a plugin that has to be active
     * when the terms and posts arrive, and each later step is a new request that
     * loads what this one activated.
     *
     * Plugins from wordpress.org and integrations are brought up automatically -
     * an integration through the Integrations module, which knows whether it comes
     * from the Hub, from wordpress.org or ships with the theme. A premium plugin,
     * or anything this user may not install, is recorded as an error naming it,
     * and the import carries on: an unmet requirement is the user's call.
     *
     * At most ONE plugin is activated per request. A plugin activated mid-request
     * is loaded after `init`, with half its components missing, and the NEXT
     * activation in that request can fatal inside it - observed with Elementor
     * followed by WooCommerce. The following request loads it the normal way.
     *
     * @param array<string,mixed> $job
     * @return array<string,mixed>
     */
    private function stepRequirements(array $job): array
    {
        $prevStep    = (string) ($job['step'] ?? '');
        $job['step'] = 'requirements';
        $job['log']  = __('Installing required plugins...', 'jkd-toolkit');

        $items = $this->requirementItems($job);

        // A pending integration (its dependency came up this request) is retried on
        // the next call. Each retry counts as a unit of work, so `done` keeps moving
        // and the callers' stall guard does not mistake a retry for a stuck cursor.
        $pending      = $prevStep === 'requirements' ? (int) ($job['requirements_pending'] ?? 0) : 0;
        $total        = count($items);
        $job['total'] = $total + $pending;
        $cursor       = $prevStep === 'requirements' ? max(0, (int) ($job['cursor'] ?? 0)) : 0;
        $deadline     = $this->deadline();

        // WP-CLI runs as the site owner; a browser request carries a user whose
        // capabilities decide. On a multisite network only a Super Admin installs.
        $cli         = defined('WP_CLI') && WP_CLI;
        $mayInstall  = $cli || current_user_can('install_plugins');
        $mayActivate = $cli || current_user_can('activate_plugins');

        $worked = false;
        $i      = $cursor;
        for (; $i < $total; $i++) {
            if ($i > $cursor && ($worked || microtime(true) > $deadline)) {
                break;
            }

            $entry = $items[$i];
            $slug  = $entry['slug'];
            $name  = $entry['name'];
            /* translators: %s: plugin or integration name. */
            $job['log'] = sprintf(__('Setting up %s...', 'jkd-toolkit'), $name);

            $result = $entry['kind'] === 'plugin'
                ? $this->ensurePlugin($slug, $entry['source'], $mayInstall, $mayActivate)
                : $this->ensureIntegration($slug, $mayInstall, $mayActivate);

            // A dependency that keeps "coming up" without ever being active would
            // retry forever; after a few rounds the integration is reported instead.
            // Counted per item: a shared counter failed every later integration
            // once earlier ones had used up the budget.
            $itemPending = ($job['requirements_pending_slug'] ?? '') === $entry['kind'] . ':' . $slug
                ? (int) ($job['requirements_pending_item'] ?? 0)
                : 0;
            if ($result['status'] === 'pending' && $itemPending >= 3) {
                $result = ['status' => 'failed', 'error' => __('A plugin it depends on did not stay active.', 'jkd-toolkit')];
            }

            if ($result['status'] === 'pending') {
                $job['requirements_pending']      = ++$pending;
                $job['requirements_pending_slug'] = $entry['kind'] . ':' . $slug;
                $job['requirements_pending_item'] = $itemPending + 1;
                $job['total']                = $total + $pending;
                $job['done']                 = $i + $pending;
                $job['cursor']               = $i;
                return $this->saveJob($job);
            }
            $worked = $result['status'] !== 'active';

            $job['requirements'][] = [
                'kind'   => $entry['kind'],
                'slug'   => $slug,
                'name'   => $name,
                'status' => $result['status'],
                'error'  => $result['error'],
            ];

            if ($result['status'] === 'activated') {
                $job['imported']['plugins']++;
            } elseif ($result['status'] === 'failed') {
                $job['errors'][] = $name . ': ' . (string) $result['error'];
            }

            // Saved per item: an install can take long enough that the next one is
            // killed by the time limit, and a resumed run must not install twice.
            $job['cursor'] = $i + 1;
            $job['done']   = $i + 1 + $pending;
            $job           = $this->saveJob($job);
        }

        $job['done'] = $i + $pending;
        if ($i >= $total) {
            $job['cursor'] = 0;
        }

        return $this->saveJob($job);
    }

    /**
     * The requirement list in install order: the pack's plugins, then each
     * integration preceded by the plugins IT requires. Bringing those up as their
     * own items means an integration never activates in the same request as its
     * dependency. A dependency off wordpress.org is listed as an external plugin, so
     * the user is told its name instead of a generic integration failure.
     *
     * @param  array<string,mixed> $job
     * @return list<array{kind:string,slug:string,name:string,source:string}>
     */
    private function requirementItems(array $job): array
    {
        $items = [];
        $seen  = [];
        $add   = static function (string $kind, mixed $entry, string $source = '') use (&$items, &$seen): void {
            $slug = sanitize_key(is_array($entry) ? (string) ($entry['slug'] ?? '') : (string) $entry);
            if ($slug === '' || isset($seen[$kind . ':' . $slug])) {
                return;
            }
            $seen[$kind . ':' . $slug] = true;
            $items[] = [
                'kind'   => $kind,
                'slug'   => $slug,
                'name'   => is_array($entry) && !empty($entry['name']) ? (string) $entry['name'] : $slug,
                'source' => $source !== '' ? $source : (is_array($entry) ? (string) ($entry['source'] ?? '') : ''),
            ];
        };

        foreach ((array) ($job['parsed']['required_plugins'] ?? []) as $entry) {
            $add('plugin', $entry);
        }
        foreach ((array) ($job['parsed']['required_integrations'] ?? []) as $entry) {
            foreach (is_array($entry) ? (array) ($entry['requires'] ?? []) : [] as $dep) {
                if (is_array($dep)) {
                    $add('plugin', $dep, ($dep['wporg'] ?? true) === false ? 'external' : 'wordpress.org');
                }
            }
            $add('integration', $entry);
        }

        return $items;
    }

    /**
     * @return array{status:'active'|'activated'|'failed', error:?string}
     */
    private function ensurePlugin(string $slug, string $source, bool $mayInstall, bool $mayActivate): array
    {
        if ($this->requirements === null || !$this->requirements->isAvailable()) {
            return ['status' => 'failed', 'error' => __('Plugins cannot be installed from here. Install it yourself.', 'jkd-toolkit')];
        }

        $file = $this->requirements->pluginFile($slug);
        if ($file !== null && is_plugin_active($file)) {
            return ['status' => 'active', 'error' => null];
        }
        if (!$mayActivate) {
            return ['status' => 'failed', 'error' => __('You are not allowed to activate plugins on this site.', 'jkd-toolkit')];
        }
        if ($file === null && $source === 'external') {
            return ['status' => 'failed', 'error' => __('It is not on wordpress.org. Install it yourself.', 'jkd-toolkit')];
        }
        if ($file === null && !$mayInstall) {
            return ['status' => 'failed', 'error' => __('Ask a network administrator to install it.', 'jkd-toolkit')];
        }

        $result = $this->requirements->activate($slug);

        return $result['status'] === 'active'
            ? ['status' => 'activated', 'error' => null]
            : ['status' => 'failed', 'error' => (string) ($result['error'] ?? __('It could not be activated.', 'jkd-toolkit'))];
    }

    /**
     * @return array{status:'active'|'activated'|'pending'|'failed', error:?string}
     */
    private function ensureIntegration(string $slug, bool $mayInstall, bool $mayActivate): array
    {
        if (!$mayActivate) {
            return ['status' => 'failed', 'error' => __('You are not allowed to activate plugins on this site.', 'jkd-toolkit')];
        }

        $result = apply_filters('jkd-toolkit/demo_import/ensure_integration', null, $slug, $mayInstall);
        if (!is_array($result)) {
            return ['status' => 'failed', 'error' => __('Integrations are not available on this site.', 'jkd-toolkit')];
        }

        return match ($result['status'] ?? '') {
            'active'    => ['status' => 'active', 'error' => null],
            'activated' => ['status' => 'activated', 'error' => null],
            'pending' => ['status' => 'pending', 'error' => null],
            default   => ['status' => 'failed', 'error' => (string) ($result['error'] ?? __('It could not be set up.', 'jkd-toolkit'))],
        };
    }

    // -------------------------------------------------------------------------
    // Step: content
    // -------------------------------------------------------------------------

    /**
     * Insert the selected content entries and file them under their terms through
     * id_map.terms (the terms step ran first). post_parent and the featured image
     * are set in the rewrite step, once every source post id is mapped.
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
        $job['log']   = __('Importing content...', 'jkd-toolkit');

        // Said where it happens: the filter only runs where this request has a user
        // without `unfiltered_html` (the CLI's batch processes run with none).
        if ($total > 0 && empty($job['trusted']) && empty($job['kses_noted']) && self::ksesActive()) {
            $job['errors'][]   = __('Your account on this site cannot add embeds, SVG images or inline styles, so the import left out any this file had. A network admin can import it in full.', 'jkd-toolkit');
            $job['kses_noted'] = true;
        }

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
            // Core names a theme's Styles post after the theme; the pack carries the
            // SOURCE theme's name, like the `wp_theme` term.
            if ($type === 'wp_global_styles' && function_exists('get_stylesheet')) {
                $slug = 'wp-global-styles-' . urlencode(get_stylesheet());
            }

            // Idempotent resume: this entry already imported in a prior batch.
            if ($oldId > 0 && isset($job['id_map']['posts'][(string) $oldId])) {
                continue;
            }

            // A post of a type nothing registers is inserted as a row no screen
            // shows and no URL serves - imported in name only. Skip it and say so
            // ONCE per type: the usual cause is a required plugin that did not
            // install, and the fix is the same for every one of its posts.
            if (function_exists('post_type_exists') && !post_type_exists($type)) {
                if (!isset($job['unregistered_types'][$type])) {
                    $job['errors'][] = sprintf(
                        /* translators: %s: content type name. */
                        __('Skipped the "%s" content because the plugin that adds it is not active. Activate that plugin, then import again.', 'jkd-toolkit'),
                        $type,
                    );
                }
                $job['unregistered_types'][$type] = (int) ($job['unregistered_types'][$type] ?? 0) + 1;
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
            $entryStrategy = in_array($type, self::THEME_TYPES, true) ? 'overwrite' : $strategy;

            $args = [
                'post_title'     => (string) ($entry['title'] ?? ''),
                'post_name'      => $slug,
                'post_content'   => (string) ($entry['content'] ?? ''),
                'post_excerpt'   => (string) ($entry['excerpt'] ?? ''),
                'post_status'    => (string) ($entry['status'] ?? 'publish') ?: 'publish',
                'post_type'      => $type,
                'menu_order'     => (int) ($entry['menu_order'] ?? 0),
                'post_author'    => $this->siteOwnerId(),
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
                if (!$this->snapshotOverwrittenPost($job, $existingId)) {
                    /* translators: %s: post slug. */
                    $job['errors'][] = sprintf(__('Kept your version of [%s]: a backup of it could not be saved, so it was not replaced.', 'jkd-toolkit'), $slug);
                    continue;
                }
                // Persisted BEFORE the post is touched. Held only in memory, the
                // snapshot died with a request killed between this update and the
                // per-item save below - and the user's page was gone for good.
                $job = $this->saveJob($job);

                $args['ID'] = $existingId;

                // wp_update_post() merges the EXISTING post's own fields into the
                // update, and for a page that includes `page_template` read from its
                // `_wp_page_template` meta. When that value names a template the
                // ACTIVE theme does not have - left behind by whatever theme was
                // running before - wp_insert_post refuses the WHOLE update with
                // "Invalid page template", and the demo's version of that page is
                // silently skipped. The demo's own template rides in the entry meta
                // and is written in the meta pass below, so the inherited one is
                // dropped here rather than allowed to veto the import.
                $args['page_template'] = 'default';
                $res = wp_update_post(wp_slash($args), true);
                if (is_wp_error($res) || (int) $res === 0) {
                    $job['errors'][] = sprintf(
                        /* translators: 1: post slug, 2: the reason. */
                        __('Overwrite failed [%1$s]: %2$s', 'jkd-toolkit'),
                        $slug,
                        is_wp_error($res) ? $res->get_error_message() : __('unknown', 'jkd-toolkit'),
                    );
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
                    $job['errors'][] = sprintf(
                        /* translators: 1: post slug, 2: the reason. */
                        __('Insert failed [%1$s]: %2$s', 'jkd-toolkit'),
                        $slug,
                        is_wp_error($newId) ? $newId->get_error_message() : __('unknown', 'jkd-toolkit'),
                    );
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
                    add_post_meta($newId, wp_slash($key), wp_slash(self::unserializeSafely($value)));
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
     * The owner every imported post is filed under.
     *
     * A demo ships bylines like "James Parker", and the obvious reading is to
     * recreate them - but that means minting accounts on a customer's site to
     * carry a name, and accounts are exactly the thing nobody wants to inherit
     * from a demo: they show up in the users table, in author archives, in
     * password-reset flows. An existing login that HAPPENS to match one of the
     * demo's is not the same person either.
     *
     * So every post goes to the site's own administrator. The name shown on the
     * front end is the customer's own, which is what they would set anyway.
     */
    private function siteOwnerId(): int
    {
        if ($this->ownerId !== null) {
            return $this->ownerId;
        }

        $current = function_exists('get_current_user_id') ? (int) get_current_user_id() : 0;
        if ($current > 0 && function_exists('user_can') && user_can($current, 'edit_theme_options')) {
            return $this->ownerId = $current;
        }

        // No current user (WP-CLI) or one without the capability: the oldest
        // administrator is the site owner in every install that has one.
        $admins = function_exists('get_users')
            ? get_users(['role' => 'administrator', 'number' => 1, 'orderby' => 'ID', 'order' => 'ASC', 'fields' => 'ID'])
            : [];

        return $this->ownerId = $admins !== [] ? (int) $admins[0] : max(1, $current);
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
        $job['log']   = __('Importing categories and tags...', 'jkd-toolkit');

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
                    /* translators: 1: term slug, 2: taxonomy name. */
                    __('Skipped term "%1$s": the "%2$s" taxonomy is not registered on this site.', 'jkd-toolkit'),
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

            // A menu is not a category. Reusing the site's same-slug menu appended
            // the demo's items to the ones already in it - import a demo twice and
            // every link shows up twice. The demo's menu gets a term of its own;
            // the site's menu is left as it was, and the locations follow the demo.
            if ($existing instanceof \WP_Term && $taxonomy === 'nav_menu') {
                [$name, $slug] = $this->freeMenuName($name, $slug);
                $existing      = false;
            }

            if ($existing instanceof \WP_Term) {
                // Reuse the user's existing term rather than creating a duplicate -
                // and do NOT ledger it, or a rollback would delete a category they
                // had before the import.
                $newId = (int) $existing->term_id;
            } else {
                // wp_insert_term() unslashes the name and description.
                $created = wp_insert_term(wp_slash($name), $taxonomy, [
                    'slug'        => $slug,
                    'parent'      => $parent,
                    'description' => wp_slash((string) ($term['description'] ?? '')),
                ]);
                if (is_wp_error($created)) {
                    /* translators: 1: term slug, 2: the reason. */
                    $job['errors'][] = sprintf(__('Term failed [%1$s]: %2$s', 'jkd-toolkit'), $slug, $created->get_error_message());
                    continue;
                }
                $newId = (int) $created['term_id'];

                $job['ledger']['terms'][] = ['term_id' => $newId, 'taxonomy' => $taxonomy];
                $job['imported']['terms']++;

                foreach ((array) ($term['meta'] ?? []) as $key => $values) {
                    foreach ((array) $values as $value) {
                        add_term_meta($newId, wp_slash((string) $key), wp_slash(self::unserializeSafely($value)));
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
        $job['log']   = __('Importing media...', 'jkd-toolkit');

        if ($total === 0) {
            $job['done']   = 0;
            $job['cursor'] = 0;
            do_action('jkd-toolkit/demo_import/after_media', $job);
            return $this->saveJob($job);
        }

        // Skipping the sub-sizes is WordPress's own switch: an empty size list makes
        // wp_generate_attachment_metadata() write the file's dimensions and nothing
        // else. The original still lands, so the site is correct, just uncropped.
        $skipSizes = !((bool) ($job['thumbnails'] ?? true));
        if ($skipSizes) {
            add_filter('intermediate_image_sizes_advanced', '__return_empty_array');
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
                    $message               = $sideloaded->get_error_message();
                    $job['errors'][]       = ['url' => $url, 'message' => $message];
                    $job['failed_media'][] = $url;

                    // The same failure over and over is the server, not the files
                    // (no disk space, the demo host down, outbound requests
                    // blocked). Carrying on would fail every remaining image one
                    // timeout at a time and then call the import a success.
                    $kind   = self::issueKind($message);
                    $streak = (array) ($job['media_streak'] ?? []);
                    $count  = ($streak['kind'] ?? null) === $kind ? (int) ($streak['count'] ?? 0) + 1 : 1;
                    $job['media_streak'] = ['kind' => $kind, 'count' => $count];

                    if ($count >= self::MEDIA_FAIL_STREAK) {
                        if ($skipSizes) {
                            remove_filter('intermediate_image_sizes_advanced', '__return_empty_array');
                        }
                        $job['cursor']   = $i + 1;
                        $job['done']     = $i + 1;
                        $job['status']   = 'failed';
                        $job['log']      = sprintf(
                            /* translators: %s: the download error. */
                            __('Images stopped importing: %s Anything already imported is kept. Fix the cause, then start the import again to continue.', 'jkd-toolkit'),
                            rtrim($message, '.') . '.',
                        );
                        $job['errors'][] = $job['log'];
                        delete_transient(self::LOCK_KEY);
                        return $this->saveJob($job);
                    }
                    continue;
                }
                $newId = (int) $sideloaded;

                // The provenance stamp that makes the dedupe above possible.
                update_post_meta($newId, self::SOURCE_URL_META, wp_slash($url));

                $job['ledger']['attachments'][] = $newId;
                $job['imported']['media']++;
            }

            unset($job['media_streak']);

            if ($oldId > 0) {
                $job['id_map']['attachments'][(string) $oldId] = $newId;
            }

            // Where the file ACTUALLY landed. WordPress files uploads under the
            // current year/month and renames on a collision, so the target URL is
            // rarely the source URL with a different host - which is precisely why
            // rewriting the host alone 404s every image.
            // (http and https forms of the URL resolve alike: the remap matches by host.)
            $localUrl = (string) wp_get_attachment_url($newId);
            if ($localUrl !== '') {
                $job['id_map']['urls'][$url] = $localUrl;
                $this->mapImageSizes($job, $url, $item, $newId, $localUrl);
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

        if ($skipSizes) {
            remove_filter('intermediate_image_sizes_advanced', '__return_empty_array');
        }

        $job['cursor'] = $i;
        $job['done']   = $i;

        if ($i >= $total) {
            $job['cursor'] = 0;
            do_action('jkd-toolkit/demo_import/after_media', $job);
        }

        return $this->saveJob($job);
    }

    /**
     * Pair every generated size of the source image with the same size here.
     *
     * Content links sizes (`hero-1024x683.jpg`) and the pre-scaling original
     * (`hero.jpg` behind `hero-scaled.jpg`). The target names its own: after a
     * scaled upload `hero-scaled-1024x683.jpg`, after a rename `hero-1-300x200.jpg`.
     * Only the size NAME is stable, so that is what pairs them; a size this site does
     * not generate falls back to the full image.
     *
     * @param array<string,mixed> $job
     * @param array<string,mixed> $item
     */
    private function mapImageSizes(array &$job, string $sourceUrl, array $item, int $newId, string $localUrl): void
    {
        $sizes    = is_array($item['sizes'] ?? null) ? $item['sizes'] : [];
        $original = (string) ($item['original'] ?? '');
        if ($sizes === [] && $original === '') {
            return;
        }

        $sourceDir = substr($sourceUrl, 0, (int) strrpos($sourceUrl, '/') + 1);
        $localDir  = substr($localUrl, 0, (int) strrpos($localUrl, '/') + 1);
        $meta      = wp_get_attachment_metadata($newId);
        $local     = is_array($meta['sizes'] ?? null) ? $meta['sizes'] : [];

        foreach ($sizes as $name => $file) {
            $target = !empty($local[$name]['file']) ? $localDir . $local[$name]['file'] : $localUrl;
            $job['id_map']['urls'][$sourceDir . $file] = $target;
        }

        if ($original !== '') {
            $originalUrl = function_exists('wp_get_original_image_url') ? (string) wp_get_original_image_url($newId) : '';
            $job['id_map']['urls'][$sourceDir . $original] = $originalUrl !== '' ? $originalUrl : $localUrl;
        }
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

        $entries = array_values((array) ($job['parsed']['content'] ?? []));

        $warnings = new RemapWarnings();
        $remapper = $this->remapper($job, $warnings);

        $total        = count($entries);
        $job['total'] = $total;
        $job['log']   = __('Finalizing links and images...', 'jkd-toolkit');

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

            // Rewriting is not idempotent - a second pass would translate ids that are
            // already target ids - so a resumed run skips what an earlier one finished.
            if (isset($job['rewritten_posts'][(string) $newId])) {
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

            // Remap the ids stored INSIDE custom-fields meta - attachment ids in
            // image / gallery / file fields (and their repeater sub-fields), post
            // ids in post pickers - so those references survive the import.
            // demo-import is tier-agnostic, so this is a seam: the Pro Custom
            // Fields module remaps its own meta when present; nothing listens (and
            // nothing happens) in a Lite build.
            do_action('jkd-toolkit/demo_import/remap_meta', 'post', $newId, $this->remapMaps($job), $entry);

            // Repoint menu-item references through id_map so menus that linked to
            // an imported page still resolve - critical when a page was duplicated
            // (its id changed under a "-2" slug) or overwritten.
            if ((string) ($entry['post_type'] ?? '') === 'nav_menu_item') {
                $this->remapMenuItemMeta($job, $newId, $remapper, $surface);
            }

            // Page builders keep the whole layout in META, not in post_content:
            // one meta value holding a document with the source site's attachment
            // ids and absolute upload URLs inside. Rewriting only the body left
            // every builder page pointing at the demo site - images that 404, ids
            // that belong to someone else's media.
            //
            // Both walks read only the keys the PACK carried: on an overwrite the post
            // keeps the site's own meta, whose ids are already this site's.
            $packKeys = array_map('strval', array_keys((array) ($entry['meta'] ?? [])));
            $this->rewriteDocumentMeta($job, $newId, $remapper, $surface, $packKeys);

            // Plain meta whose value IS an id - a primary-category pointer, a
            // social-image id. Declared by key, never guessed.
            $this->rewriteIdMeta($job, $newId, $remapper, $surface, $packKeys);

            // Block attributes, `wp-image-N` classes, gallery shortcodes and media
            // URLs inside the body.
            $post = get_post($newId);
            if ($post !== null) {
                $original  = (string) $post->post_content;
                $rewritten = $remapper->content($original, $surface);
                $excerpt   = $remapper->remapUrls((string) $post->post_excerpt);
                if ($rewritten !== $original || $excerpt !== (string) $post->post_excerpt) {
                    wp_update_post(['ID' => $newId, 'post_content' => wp_slash($rewritten), 'post_excerpt' => wp_slash($excerpt)]);
                    $job['imported']['rewritten']++;
                }
            }

            $job['rewritten_posts'][(string) $newId] = 1;
            $job['cursor'] = $i + 1;
            $job['done']   = $i + 1;
            $job           = $this->saveJob($job);
        }

        $job['cursor'] = $i;
        $job['done']   = $i;

        if ($i >= $total) {
            $this->bindAttachmentParents($job, $remapper);
            $this->remapTermMeta($job, $remapper);
            $this->remapComments($job, $remapper);
            $job['cursor'] = 0;
            do_action('jkd-toolkit/demo_import/after_rewrite', $job);
        }

        $job = $this->recordWarnings($job, $warnings);

        return $this->saveJob($job);
    }

    /**
     * The remapper every pass uses: the job's id map, the two URL prefixes a pack
     * can be moved by, and the block references modules declare.
     *
     * The uploads base is NOT the home URL with a different prefix. On a
     * subdirectory multisite the site is at https://net.test/site2 while its uploads
     * live at https://net.test/wp-content/uploads/sites/2 - so the old home-URL swap
     * produced a 404 for every hard-coded image on exactly the installs where that
     * is hardest to spot. It is also the last resort for media the pack referenced
     * but did not ship.
     *
     * @param array<string,mixed> $job
     */
    private function remapper(array $job, RemapWarnings $warnings): IdRemapper
    {
        $map = IdMap::fromArray((array) ($job['id_map'] ?? []));

        $sourceUploads = rtrim((string) ($job['parsed']['site']['uploads_baseurl'] ?? ''), '/');
        $localUploads  = rtrim((string) (wp_upload_dir()['baseurl'] ?? ''), '/');
        if ($sourceUploads !== '' && $localUploads !== '') {
            $map->setPrefix($sourceUploads, $localUploads);
        }

        $sourceHome = rtrim((string) ($job['parsed']['site']['url'] ?? ''), '/');
        $localHome  = rtrim((string) home_url(), '/');
        if ($sourceHome !== '' && $localHome !== '') {
            $map->setPrefix($sourceHome, $localHome);
        }

        // Blocks the toolkit does not know itself - a theme's or a plugin's - declare
        // their id-bearing attributes here, in the IdRemapper::BLOCK_REFS shape.
        $refs = apply_filters('jkd-toolkit/demo_import/block_refs', []);

        return new IdRemapper($map, $warnings, is_array($refs) ? $refs : [], (string) get_stylesheet());
    }

    /**
     * Every string inside a value through the URL remap - the stores that hold URLs
     * as plain strings (Theme Options, Customizer, theme mods).
     */
    private function remapUrlsDeep(mixed $value, IdRemapper $remapper): mixed
    {
        if (is_string($value)) {
            return $remapper->remapUrls($value);
        }
        if (is_array($value)) {
            foreach ($value as $key => $item) {
                $value[$key] = $this->remapUrlsDeep($item, $remapper);
            }
        }

        return $value;
    }

    /**
     * `maybe_unserialize()` builds any object a serialized string names. A pack is a
     * downloaded file, so its meta is decoded into arrays and scalars only.
     */
    public static function unserializeSafely(mixed $value): mixed
    {
        if (!is_string($value) || !is_serialized($value)) {
            return $value;
        }

        $decoded = @unserialize(trim($value), ['allowed_classes' => false]);

        return $decoded === false && trim($value) !== 'b:0;' ? $value : $decoded;
    }

    /**
     * Meta keys whose value is a BARE id, as `key regex => id namespace`.
     *
     * EMPTY by design: a bare number carries no evidence
     * of what it points at, so only the code that WROTE it can say. A theme or
     * plugin declares its own through `jkd-toolkit/demo_import/id_meta_keys`;
     * everything structural (a media node, a named id list, a Custom Field) is
     * handled without any such declaration.
     */
    private const ID_META_KEYS = [];

    /**
     * Repoint the ids held in plain post meta.
     *
     * Only DECLARED keys: a numeric meta value is otherwise indistinguishable
     * from a setting, and rewriting "3 columns" into post 3 is the failure this
     * avoids. An unmapped id is DELETED rather than left pointing at whatever
     * holds it here.
     *
     * @param array<string,mixed> $job
     * @param list<string>        $packKeys the meta keys the pack entry carried
     */
    private function rewriteIdMeta(array &$job, int $postId, IdRemapper $remapper, string $surface, array $packKeys): void
    {
        $declared = (array) apply_filters('jkd-toolkit/demo_import/id_meta_keys', self::ID_META_KEYS);
        if ($declared === []) {
            return;
        }

        $owned = $this->ownedMetaKeys('post');
        foreach (get_post_meta($postId) as $key => $values) {
            if (!in_array((string) $key, $packKeys, true) || isset($owned[(string) $key])) {
                continue;
            }
            $namespace = null;
            foreach ($declared as $pattern => $ns) {
                if (preg_match((string) $pattern, (string) $key) === 1) {
                    $namespace = (string) $ns;
                    break;
                }
            }
            if ($namespace === null) {
                continue;
            }

            $raw = is_array($values) ? ($values[0] ?? '') : $values;

            // A comma-separated id list (a product gallery, a set of related posts).
            if (is_string($raw) && preg_match('/^\d+(,\d+)+$/', $raw) === 1) {
                $ids = [];
                foreach (explode(',', $raw) as $id) {
                    $target = $remapper->id((int) $id, $namespace, $surface);
                    if ($target !== null) {
                        $ids[] = $target;
                    }
                }
                update_post_meta($postId, (string) $key, implode(',', $ids));
                continue;
            }

            if (!is_numeric($raw)) {
                continue;
            }

            $target = $remapper->id((int) $raw, $namespace, $surface);
            if ($target === null) {
                delete_post_meta($postId, (string) $key);
                continue;
            }
            if ($target !== (int) $raw) {
                update_post_meta($postId, (string) $key, $target);
            }
        }
    }

    /**
     * Repoint the references inside DOCUMENT meta - any meta value that is a
     * structure rather than a scalar.
     *
     * No key list, and no plugin named: a page builder keeps its whole layout in
     * one meta value (a JSON string, or a serialized array), and which key that
     * is differs per builder. What does NOT differ is the shape inside, so the
     * walk is structural and deliberately narrow:
     *
     *   - a node carrying BOTH an `id` and a `url` is a media reference - that is
     *     how every builder stores an attachment, and it is what keeps a numeric
     *     setting (`"id": 3` on a column, a `size` of 600) out of the media map;
     *   - a key NAMED as an id list (`*_post_ids`, `*_term_ids`) is one;
     *   - every string is passed through the URL map, a longest-first replace.
     *
     * An id the import did not bring is LEFT ALONE here, unlike the content pass
     * that drops it: this walk infers what a node means, and a wrong drop would
     * silently empty a setting nobody could get back.
     *
     * A key another module remapped through `remap_meta` (a Custom Field) gets its
     * URLs translated and nothing else: its ids are already this site's, and a
     * second pass would look them up as SOURCE ids.
     *
     * @param array<string,mixed> $job
     * @param list<string>        $packKeys the meta keys the pack entry carried
     */
    private function rewriteDocumentMeta(array &$job, int $postId, IdRemapper $remapper, string $surface, array $packKeys): void
    {
        $owned = $this->ownedMetaKeys('post');
        foreach (get_post_meta($postId) as $key => $values) {
            // The provenance stamp is the SOURCE url on purpose: it is what dedupes a
            // re-run's media.
            if ($key === self::SOURCE_URL_META || !in_array((string) $key, $packKeys, true)) {
                continue;
            }
            $urlsOnly = isset($owned[(string) $key]);

            $rows    = [];
            $changed = false;
            // EVERY row: a multi-value key rewritten from its first row alone would
            // come back with that one value in all of them.
            foreach ((array) $values as $raw) {
                $new     = $this->rewriteMetaValue((string) $raw, $remapper, $surface, $urlsOnly);
                $changed = $changed || $new !== null;
                $rows[]  = $new ?? self::unserializeSafely($raw);
            }
            if (!$changed) {
                continue;
            }

            delete_post_meta($postId, wp_slash((string) $key));
            foreach ($rows as $row) {
                add_post_meta($postId, wp_slash((string) $key), wp_slash($row));
            }

            $job['imported']['rewritten']++;
        }
    }

    /**
     * One meta value with its ids and URLs translated, or null when nothing in it
     * changed. A document (JSON or serialized) is walked structurally; a plain
     * string - a Custom Fields link, an SEO image URL - goes through the URL remap.
     */
    private function rewriteMetaValue(string $raw, IdRemapper $remapper, string $surface, bool $urlsOnly = false): mixed
    {
        if ($raw === '') {
            return null;
        }

        if ($this->looksStructured($raw)) {
            // JSON keeps its own shape on the way back; a serialized array is handed
            // back as an ARRAY, which add_post_meta re-serializes.
            $json    = json_decode($raw, true);
            $decoded = is_array($json) ? $json : self::unserializeSafely($raw);
            if (is_array($decoded)) {
                $rewritten = $urlsOnly
                    ? (array) $this->remapUrlsDeep($decoded, $remapper)
                    : $this->rewriteDocumentNode($decoded, $remapper, $surface);
                if ($rewritten === $decoded) {
                    return null;
                }
                if (!is_array($json)) {
                    return $rewritten;
                }
                $encoded = wp_json_encode($rewritten);

                return $encoded === false ? null : $encoded;
            }
        }

        $remapped = $remapper->remapUrls($raw);

        return $remapped === $raw ? null : $remapped;
    }

    /** Cheap pre-check: only a JSON or serialized structure is worth decoding. */
    private function looksStructured(string $raw): bool
    {
        $first = $raw[0];

        return $first === '[' || $first === '{' || str_starts_with($raw, 'a:') || str_starts_with($raw, 'O:');
    }

    /**
     * Keys inside a document whose value is a LIST of ids, and the namespace
     * each belongs to. The NAME is the signal - a key called `..._post_ids` says
     * what it holds, while a bare numeric list could be anything - so the match
     * is on an explicit suffix, never on the shape of the value. These suffixes
     * name no plugin; `jkd-toolkit/demo_import/id_list_keys` adds any others.
     */
    public const ID_LIST_KEYS = [
        '/(^|_)term_ids$/'    => IdMap::TERMS,
        '/(^|_)posts?_ids$/'  => IdMap::POSTS,
        '/(^|_)exclude_ids$/' => IdMap::POSTS,
        '/(^|_)template_id$/' => IdMap::POSTS,
    ];

    /**
     * @param  array<mixed> $node
     * @return array<mixed>
     */
    private function rewriteDocumentNode(array $node, IdRemapper $remapper, string $surface): array
    {
        // `{id, url}` is media only when the url points into the source site's files:
        // a repeater row `{id: 3, url: "https://twitter.com/..."}` is a social link.
        $isMedia = isset($node['id'], $node['url']) && is_string($node['url']) && (int) $node['id'] > 0
            && $remapper->pointsIntoSource($node['url']);
        $idKeys  = apply_filters('jkd-toolkit/demo_import/id_list_keys', self::ID_LIST_KEYS);

        foreach ($node as $key => $value) {
            $namespace = $this->builderIdNamespace((string) $key, (array) $idKeys);
            if ($namespace !== null && ($value === [] || is_array($value) || is_scalar($value))) {
                $node[$key] = $this->remapIdList($value, $namespace, $remapper, $surface);
                continue;
            }

            if (is_array($value)) {
                $node[$key] = $this->rewriteDocumentNode($value, $remapper, $surface);
                continue;
            }

            if (is_string($value)) {
                $node[$key] = $this->rewriteDynamicTags($remapper->remapUrls($value), $remapper, $surface);
            }
        }

        if ($isMedia) {
            // Mapped ids follow; an unmapped one is left as it was. This node was
            // INFERRED to be media, and a document is full of numbers - emptying
            // one on a guess is worse than leaving a reference that was already
            // dead in the source.
            $target = $remapper->id((int) $node['id'], IdMap::ATTACHMENTS, $surface);
            if ($target !== null) {
                $node['id'] = $target;
                // The id is what the builder picked; the url beside it is only a
                // copy, and it can be stale in the source (a page copied from
                // another subsite keeps that site's upload path). A prefix swap of
                // such a path lands on a file that never existed, so the url is
                // read back from the imported attachment instead.
                // shortcut: always the full-size url; a builder that stores a sized
                // url here gets the original, which still renders.
                $url = wp_get_attachment_url($target);
                if (is_string($url) && $url !== '') {
                    $node['url'] = $url;
                }
            }
        }

        return $node;
    }

    /**
     * A builder's dynamic tag keeps its settings as URL-encoded JSON inside a string
     * (`settings="%7B%22id%22%3A12%7D"`), out of reach of the structural walk. Decode
     * it, walk it, and encode it back.
     */
    private function rewriteDynamicTags(string $value, IdRemapper $remapper, string $surface): string
    {
        if (!str_contains($value, 'settings="%7B')) {
            return $value;
        }

        $result = preg_replace_callback(
            '/settings="(%7B[^"]*)"/',
            function (array $m) use ($remapper, $surface): string {
                $settings = json_decode(rawurldecode($m[1]), true);
                if (!is_array($settings)) {
                    return $m[0];
                }
                $encoded = wp_json_encode($this->rewriteDocumentNode($settings, $remapper, $surface));

                return is_string($encoded) ? 'settings="' . rawurlencode($encoded) . '"' : $m[0];
            },
            $value,
        );

        return is_string($result) ? $result : $value;
    }

    /**
     * The id namespace a builder setting key names, or null when it names none.
     *
     * @param array<string,string> $idKeys
     */
    private function builderIdNamespace(string $key, array $idKeys): ?string
    {
        foreach ($idKeys as $pattern => $namespace) {
            if (preg_match((string) $pattern, $key) === 1) {
                return (string) $namespace;
            }
        }

        return null;
    }

    /**
     * Translate a list (or a single) source id, DROPPING what the import did not
     * bring. A handpicked list that keeps the source ids queries nothing - the
     * widget renders "no posts" - and on a populated site those ids resolve to
     * the customer's own content, which is worse.
     */
    private function remapIdList(mixed $value, string $namespace, IdRemapper $remapper, string $surface): mixed
    {
        $single = !is_array($value);
        $out    = [];

        foreach ((array) $value as $id) {
            if (!is_numeric($id)) {
                continue;
            }
            $target = $remapper->id((int) $id, $namespace, $surface);
            if ($target !== null) {
                // Builders store these as strings as often as integers; keep the
                // stored shape so the control still recognises its own value.
                $out[] = is_string($id) ? (string) $target : $target;
            }
        }

        if ($single) {
            return $out === [] ? '' : $out[0];
        }

        return $out;
    }

    /**
     * The maps a meta remapper needs, in one shape.
     *
     * @param  array<string,mixed> $job
     * @return array{attachments: array<string,int>, posts: array<string,int>, terms: array<string,int>}
     */
    private function remapMaps(array $job): array
    {
        return [
            'attachments' => (array) ($job['id_map']['attachments'] ?? []),
            'posts'       => (array) ($job['id_map']['posts'] ?? []),
            'terms'       => (array) ($job['id_map']['terms'] ?? []),
        ];
    }

    /**
     * Terms carry custom fields too - a category's cover image, its featured post.
     *
     * Terms are imported FIRST (content references them), which is long before any
     * attachment exists, so their meta is written holding the SOURCE site's ids and
     * can only be corrected here. Missing this is why every category on an imported
     * site showed an empty image box.
     *
     * Runs once, after the content pass: the term count is small (tens), unlike the
     * content pass this batches over.
     *
     * @param array<string,mixed> $job
     */
    private function remapTermMeta(array &$job, IdRemapper $remapper): void
    {
        $maps = $this->remapMaps($job);

        foreach ((array) ($job['parsed']['terms'] ?? []) as $term) {
            if (!is_array($term)) {
                continue;
            }

            $newId = (int) ($job['id_map']['terms'][(string) ($term['id'] ?? 0)] ?? 0);
            // Only terms this import created: a reused term belongs to the site, and
            // its meta and description are the site's own.
            if ($newId <= 0 || !$this->ledgered($job, 'terms', $newId)) {
                continue;
            }

            if (($term['meta'] ?? []) !== []) {
                do_action('jkd-toolkit/demo_import/remap_meta', 'term', $newId, $maps, $term);

                $owned = $this->ownedMetaKeys('term');
                foreach (array_keys((array) $term['meta']) as $key) {
                    $rows    = [];
                    $changed = false;
                    foreach ((array) get_term_meta($newId, (string) $key) as $value) {
                        $new     = is_string($value) ? $this->rewriteMetaValue($value, $remapper, 'term:' . $newId, isset($owned[(string) $key])) : null;
                        $changed = $changed || $new !== null;
                        $rows[]  = $new ?? $value;
                    }
                    if ($changed) {
                        delete_term_meta($newId, wp_slash((string) $key));
                        foreach ($rows as $row) {
                            add_term_meta($newId, wp_slash((string) $key), wp_slash($row));
                        }
                    }
                }
            }

            $description = (string) ($term['description'] ?? '');
            $remapped    = $remapper->remapUrls($description);
            if ($remapped !== $description) {
                wp_update_term($newId, (string) ($term['taxonomy'] ?? ''), ['description' => wp_slash($remapped)]);
            }
        }
    }

    /**
     * Meta keys a `remap_meta` listener translates itself, as a set.
     *
     * @return array<string,true>
     */
    private function ownedMetaKeys(string $objectType): array
    {
        $keys = (array) apply_filters('jkd-toolkit/demo_import/owned_meta_keys', [], $objectType);

        return array_fill_keys(array_map('strval', $keys), true);
    }

    /**
     * Whether this import created the object - the ledger lists terms as
     * `{term_id, taxonomy}` and everything else by id.
     *
     * @param array<string,mixed> $job
     */
    private function ledgered(array $job, string $bucket, int $id): bool
    {
        foreach ((array) ($job['ledger'][$bucket] ?? []) as $entry) {
            if ((int) (is_array($entry) ? ($entry['term_id'] ?? 0) : $entry) === $id) {
                return true;
            }
        }

        return false;
    }

    /**
     * The imported comments' own links: their body, and the commenter's site when
     * it was the demo site. Comments arrive in the content pass, before the URL
     * prefixes exist, so they are corrected here.
     *
     * @param array<string,mixed> $job
     */
    private function remapComments(array &$job, IdRemapper $remapper): void
    {
        foreach ((array) ($job['ledger']['comments'] ?? []) as $commentId) {
            $comment = get_comment((int) $commentId);
            if (!$comment instanceof \WP_Comment) {
                continue;
            }

            $content = $remapper->remapUrls((string) $comment->comment_content);
            $author  = $remapper->remapUrls((string) $comment->comment_author_url);
            if ($content !== (string) $comment->comment_content || $author !== (string) $comment->comment_author_url) {
                wp_update_comment(wp_slash([
                    'comment_ID'         => (int) $commentId,
                    'comment_content'    => $content,
                    'comment_author_url' => $author,
                ]));
            }
        }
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
        $job['log']   = __('Applying site settings...', 'jkd-toolkit');

        $settings = (array) ($job['parsed']['settings'] ?? []);

        $idOptions = (array) apply_filters('jkd-toolkit/demo_import/id_options', self::ID_OPTIONS);

        foreach ($settings as $key => $value) {
            $key = (string) $key;

            // A declared id-bearing option: remapped, and SKIPPED when its target
            // was not imported - writing the source id would point the site at
            // whatever holds it here.
            if (isset($idOptions[$key])) {
                $target = match ((string) $idOptions[$key]) {
                    IdMap::TERMS       => $this->remapTermId($job, (int) $value),
                    IdMap::ATTACHMENTS => $this->remapAttachmentId($job, (int) $value),
                    default            => $this->remapPostId($job, (int) $value),
                };
                if ($target !== null) {
                    $this->snapshotOption($job, $key);
                    update_option($key, $target);
                }
                continue;
            }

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
                case 'wp_page_for_privacy_policy':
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
        // Fonts first: a family that could only go into WordPress's own Font Library
        // changes the picker values written next.
        $this->installFonts($job, (array) ($job['parsed']['fonts'] ?? []));
        $this->installNativeLibrary($job, (array) ($job['parsed']['fonts']['native'] ?? []));
        $this->applyThemeOptions($job, (array) ($job['parsed']['theme_options'] ?? []));
        $this->applyCustomizer($job, (array) ($job['parsed']['customizer'] ?? []));
        $this->applyThemeMods($job, (array) ($job['parsed']['theme_mods'] ?? []));
        if (!empty($job['clear_widgets'])) {
            $this->clearWidgetAreas($job);
        }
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
     * The write goes through `ThemeOptionsStorage::write()` (which sanitizes per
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

        $options = $this->remapSettingValues($job, $options, 'theme_options');

        // A programmatic write: a demo value for a read-only control is applied too.
        $this->themeOptionsStorage->write($this->mergeDeep($current, $options), WriteReport::MODE_COERCE);
    }

    /**
     * A settings store's values with the demo's ids and URLs translated.
     *
     * Which value is an attachment or a post is known only to the module that
     * declared the control, so the ids go through `jkd-toolkit/demo_import/remap_values`
     * ($values, $store, IdRemapper) - Theme Options and the Customizer answer it
     * from their control types. The URLs need no declaration: every string is
     * passed through the URL remap afterwards.
     *
     * @param array<string,mixed> $job
     * @param array<string,mixed> $values
     * @return array<string,mixed>
     */
    private function remapSettingValues(array &$job, array $values, string $store): array
    {
        $warnings = new RemapWarnings();
        $remapper = $this->remapper($job, $warnings);

        $remapped = apply_filters('jkd-toolkit/demo_import/remap_values', $values, $store, $remapper);
        $values   = (array) $this->remapUrlsDeep(is_array($remapped) ? $remapped : $values, $remapper);
        $values   = (array) $this->pointAtNativeFonts($job, $values);

        $job = $this->recordWarnings($job, $warnings);

        return $values;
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
        $remapper = $this->remapper($job, $warnings);

        // "Additional CSS" travels as text (the export drops the source post id): the
        // theme's own custom_css post is written through WordPress, which sets the mod.
        $css = $mods['custom_css'] ?? null;
        unset($mods['custom_css'], $mods['custom_css_post_id']);
        if (is_string($css) && $css !== '' && function_exists('wp_update_custom_css_post')) {
            $before = (int) get_theme_mod('custom_css_post_id', 0);
            $post   = wp_update_custom_css_post($remapper->remapUrls($css));
            if ($post instanceof \WP_Post && (int) $post->ID !== $before) {
                $job['ledger']['posts'][] = (int) $post->ID;
            }
        }

        // The header image keeps its attachment id inside `header_image_data`.
        if (is_array($mods['header_image_data'] ?? null) || is_object($mods['header_image_data'] ?? null)) {
            $data = (array) $mods['header_image_data'];
            if (isset($data['attachment_id'])) {
                $target = $remapper->id((int) $data['attachment_id'], IdMap::ATTACHMENTS, 'theme_mod:header_image_data');
                if ($target === null) {
                    unset($mods['header_image_data'], $mods['header_image']);
                } else {
                    $data['attachment_id']      = $target;
                    $mods['header_image_data'] = (object) $data;
                }
            }
        }

        // Menu locations: the pack names each menu by its SOURCE slug. The term that
        // slug became here is found through id_map - the demo's menu may have been
        // given a new slug because the site already had one by that name.
        if (is_array($mods['nav_menu_locations'] ?? null)) {
            $menuBySlug = [];
            foreach ((array) ($job['parsed']['terms'] ?? []) as $term) {
                if (is_array($term) && ($term['taxonomy'] ?? '') === 'nav_menu') {
                    $target = (int) ($job['id_map']['terms'][(string) (int) ($term['id'] ?? 0)] ?? 0);
                    if ($target > 0) {
                        $menuBySlug[(string) ($term['slug'] ?? '')] = $target;
                    }
                }
            }

            $locations = [];
            foreach ($mods['nav_menu_locations'] as $location => $menuSlug) {
                $termId = $menuBySlug[(string) $menuSlug] ?? 0;
                if ($termId <= 0) {
                    $term   = get_term_by('slug', (string) $menuSlug, 'nav_menu');
                    $termId = $term instanceof \WP_Term ? (int) $term->term_id : 0;
                }
                if ($termId > 0) {
                    $locations[(string) $location] = $termId;
                }
            }
            $mods['nav_menu_locations'] = $locations;
        }

        // Attachment ids. An unmapped one is dropped - a missing logo beats the
        // customer's unrelated image sitting in their header.
        foreach (['custom_logo'] as $attachmentMod) {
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

        // `header_image`, `background_image`, and any URL a theme keeps in a mod.
        $mods = (array) $this->remapUrlsDeep($mods, $remapper);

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
     * Customizer's own container, independent of Theme Options - through the
     * Customizer's sanitizer. A field the pack names but this theme does not
     * declare is skipped, and a value the field cannot hold is replaced.
     *
     * @param array<string,mixed> $job
     * @param array<string,mixed> $customizer
     */
    private function applyCustomizer(array &$job, array $customizer): void
    {
        if ($customizer === [] || $this->customizer === null) {
            return;
        }
        $key = $this->settingsOptionKey();
        if ($key === '') {
            return;
        }
        $this->snapshotOption($job, $key);

        $customizer = $this->remapSettingValues($job, $customizer, 'customizer');

        $this->customizer->write($customizer, WriteReport::MODE_COERCE);
    }

    /**
     * Install the pack's fonts: into the toolkit Fonts Library, and only there, when
     * it can take them; into WordPress's own Font Library otherwise.
     *
     * The Fonts Library answers `jkd-toolkit/demo_import/install_fonts` ($installed,
     * $fonts) with `slug => true` for every family it now holds - Google families
     * from its catalogue, uploaded families by downloading their files. A family it
     * could not take (no Fonts Library, a family its catalogue does not know) goes
     * to the native library, and every picker that names it is switched to the
     * `wordpress` source, which is what loads it there. Existing families are kept:
     * the customer's own fonts are not the import's to remove.
     *
     * @param array<string,mixed> $job
     * @param array<string,mixed> $fonts
     */
    private function installFonts(array &$job, array $fonts): void
    {
        $library = is_array($fonts['library'] ?? null) ? $fonts['library'] : [];
        if ($library === []) {
            return;
        }

        $key = $this->settingsOptionKey();
        if ($key !== '') {
            $this->snapshotOption($job, $key);
        }

        $installed = apply_filters('jkd-toolkit/demo_import/install_fonts', [], $fonts);
        $installed = is_array($installed) ? $installed : [];
        $native    = class_exists(NativeFontLibrary::class) ? new NativeFontLibrary() : null;

        foreach ($library as $slug => $entry) {
            $family = is_array($entry) ? trim((string) ($entry['family'] ?? '')) : '';
            if ($family === '' || !empty($installed[(string) $slug])) {
                continue;
            }

            $files = is_array($fonts['files'][(string) $slug] ?? null) ? $fonts['files'][(string) $slug] : [];
            $ok    = $native !== null && match ((string) ($entry['source'] ?? '')) {
                'google' => $native->installGoogle($family, (array) ($entry['variants'] ?? []), (array) ($entry['subsets'] ?? [])),
                'system' => false,
                default  => $files !== [] && $native->installFaces($family, $files),
            };

            if ($ok) {
                $job['native_fonts'][strtolower($family)] = true;
            } elseif (($entry['source'] ?? '') !== 'system') {
                /* translators: %s: font family name. */
                $job['errors'][] = sprintf(__('Could not install the "%s" font. Pick another font where the demo uses it.', 'jkd-toolkit'), $family);
            }
        }

        if (!empty($job['native_fonts'])) {
            $this->pointContentAtNativeFonts($job);
        }
    }

    /**
     * The demo's own WordPress Font Library (shipped with its Styles). Straight into
     * the native library, never the toolkit's: Styles load these families by file
     * URL, and `installFaces()` keeps each file's name so those URLs resolve here.
     *
     * @param array<string,mixed> $job
     * @param array<string,mixed> $native slug => {family, faces}
     */
    private function installNativeLibrary(array &$job, array $native): void
    {
        if ($native === [] || !class_exists(NativeFontLibrary::class)) {
            return;
        }

        $library = new NativeFontLibrary();
        foreach ($native as $entry) {
            $family = is_array($entry) ? trim((string) ($entry['family'] ?? '')) : '';
            $faces  = is_array($entry) ? (array) ($entry['faces'] ?? []) : [];
            if ($family !== '' && $faces !== [] && !$library->installFaces($family, $faces)) {
                /* translators: %s: font family name. */
                $job['errors'][] = sprintf(__('Could not install the "%s" font. Pick another font where the demo uses it.', 'jkd-toolkit'), $family);
            }
        }
    }

    /**
     * Switch every picker value naming a family that went to WordPress's own Font
     * Library to the `wordpress` source. A value is found by its `family` key, in an
     * array or in a JSON string (how Custom Fields stores one).
     *
     * @param array<string,mixed> $job
     */
    private function pointAtNativeFonts(array $job, mixed $value, int $depth = 0): mixed
    {
        $native = (array) ($job['native_fonts'] ?? []);
        if ($native === [] || $depth > 32) {
            return $value;
        }

        if (is_string($value)) {
            if (!str_contains($value, '"family"')) {
                return $value;
            }
            $decoded = json_decode($value, true);
            if (!is_array($decoded)) {
                return $value;
            }
            $rewritten = $this->pointAtNativeFonts($job, $decoded, $depth + 1);

            return $rewritten === $decoded ? $value : (string) wp_json_encode($rewritten);
        }
        if (!is_array($value)) {
            return $value;
        }

        if (is_string($value['family'] ?? null) && isset($native[strtolower(trim($value['family']))]) && array_key_exists('source', $value)) {
            $value['source'] = 'wordpress';
        }
        foreach ($value as $k => $inner) {
            if (is_array($inner) || is_string($inner)) {
                $value[$k] = $this->pointAtNativeFonts($job, $inner, $depth + 1);
            }
        }

        return $value;
    }

    /**
     * The same switch for font pickers in the meta of the posts this import wrote.
     *
     * @param array<string,mixed> $job
     */
    private function pointContentAtNativeFonts(array $job): void
    {
        foreach (array_unique(array_map('intval', (array) ($job['id_map']['posts'] ?? []))) as $postId) {
            foreach ((array) get_post_meta($postId) as $key => $rows) {
                $raw = is_array($rows) ? ($rows[0] ?? null) : $rows;
                if (!is_string($raw) || count((array) $rows) !== 1) {
                    continue;
                }
                $new = $this->pointAtNativeFonts($job, $raw);
                if ($new !== $raw) {
                    update_post_meta($postId, (string) $key, wp_slash($new));
                }
            }
        }
    }

    /**
     * Move every widget out of every area into Inactive Widgets.
     *
     * A new WordPress install puts Search, Recent Posts, Archives and friends into
     * the first areas. A demo that leaves an area empty by design - or one this
     * theme registers but the demo never exported - then shows those widgets
     * instead. Nothing is deleted, so the owner can drag them back.
     *
     * @param array<string,mixed> $job
     */
    private function clearWidgetAreas(array &$job): void
    {
        $sidebars = get_option('sidebars_widgets');
        if (!is_array($sidebars)) {
            return;
        }

        $this->snapshotOption($job, 'sidebars_widgets');

        $inactive = is_array($sidebars['wp_inactive_widgets'] ?? null) ? $sidebars['wp_inactive_widgets'] : [];
        foreach ($sidebars as $area => $widgets) {
            if ($area === 'wp_inactive_widgets' || !is_array($widgets)) {
                continue;
            }
            array_push($inactive, ...array_map('strval', $widgets));
            $sidebars[$area] = [];
        }
        $sidebars['wp_inactive_widgets'] = array_values(array_unique($inactive));

        update_option('sidebars_widgets', $sidebars);
    }

    /**
     * Import widget areas, block and classic alike. Each instance is renumbered
     * onto a free slot in its type's option (`widget_<id_base>`, so existing
     * widgets are never clobbered) and the imported sidebars are repointed to the
     * new ids - then the target areas are overwritten with that list, and what they
     * held moves to Inactive Widgets. `sidebars_widgets` and every touched
     * `widget_<id_base>` are snapshotted for rollback.
     *
     * @param array<string,mixed> $job
     * @param array<string,mixed> $widgets
     */
    private function applyWidgets(array &$job, array $widgets): void
    {
        $sidebars = $widgets['sidebars_widgets'] ?? null;
        if (!is_array($sidebars) || $sidebars === []) {
            return;
        }

        $this->snapshotOption($job, 'sidebars_widgets');

        $warnings = new RemapWarnings();
        $remapper = $this->remapper($job, $warnings);
        $refs     = (array) apply_filters('jkd-toolkit/demo_import/widget_refs', self::WIDGET_REFS);

        $options = [];
        $next    = [];
        $newId   = [];
        foreach ($sidebars as $blockIds) {
            foreach ((array) $blockIds as $widgetId) {
                $widgetId = (string) $widgetId;
                if (isset($newId[$widgetId]) || !preg_match(self::WIDGET_ID, $widgetId, $m)) {
                    continue;
                }
                [, $base, $oldNumber] = $m;
                $stored   = $widgets['widget_' . $base] ?? null;
                $instance = is_array($stored) ? ($stored[$oldNumber] ?? null) : null;
                if (!is_array($instance)) {
                    continue;
                }

                $option = 'widget_' . $base;
                if (!isset($options[$option])) {
                    $this->snapshotOption($job, $option);
                    $current          = get_option($option);
                    $options[$option] = is_array($current) ? $current : [];
                    // Next free instance number, so imported widgets never collide.
                    $next[$option] = 2;
                    foreach (array_keys($options[$option]) as $k) {
                        if (is_numeric($k)) {
                            $next[$option] = max($next[$option], (int) $k + 1);
                        }
                    }
                }

                $number                     = $next[$option]++;
                $options[$option][$number]  = $this->remapWidget($instance, (array) ($refs[$base] ?? []), $remapper, 'widget:' . $widgetId);
                $newId[$widgetId]           = $base . '-' . $number;
            }
        }

        $sidebarsOption = get_option('sidebars_widgets');
        $sidebarsOption = is_array($sidebarsOption) ? $sidebarsOption : [];

        $inactive = is_array($sidebarsOption['wp_inactive_widgets'] ?? null) ? $sidebarsOption['wp_inactive_widgets'] : [];

        foreach ($sidebars as $sidebarId => $blockIds) {
            if (!is_array($blockIds)) {
                continue;
            }
            $remapped = [];
            foreach ($blockIds as $widgetId) {
                if (isset($newId[(string) $widgetId])) {
                    $remapped[] = $newId[(string) $widgetId];
                }
            }
            // The demo's area replaces the site's, empty ones included - a fresh
            // install fills the first areas with WordPress's default widgets. What
            // was there moves to Inactive Widgets rather than being deleted.
            foreach ((array) ($sidebarsOption[(string) $sidebarId] ?? []) as $previous) {
                $inactive[] = (string) $previous;
            }
            $sidebarsOption[(string) $sidebarId] = $remapped;
        }
        $sidebarsOption['wp_inactive_widgets'] = array_values(array_unique($inactive));

        foreach ($options as $option => $instances) {
            $instances['_multiwidget'] = 1;
            update_option($option, $instances);
        }
        update_option('sidebars_widgets', $sidebarsOption);

        $job['imported']['widgets'] = (int) ($job['imported']['widgets'] ?? 0) + count($sidebars);
        $job                        = $this->recordWarnings($job, $warnings);
    }

    /**
     * One widget instance onto this site's ids. Markup keys (a block widget, Text,
     * Custom HTML) go through the content remap; keys declared in `$refs` hold ids
     * of a known namespace; every other string gets the URL remap.
     *
     * @param array<string,mixed>  $instance
     * @param array<string,string> $refs     key => IdMap namespace
     * @return array<string,mixed>
     */
    private function remapWidget(array $instance, array $refs, IdRemapper $remapper, string $surface): array
    {
        foreach ($instance as $key => $value) {
            if (is_string($value) && in_array($key, self::WIDGET_MARKUP_KEYS, true)) {
                $instance[$key] = $remapper->content($value, $surface);
            } elseif (isset($refs[$key]) && !empty($value)) {
                // A gallery keeps a list, or a comma string; a single picker an id.
                $list   = is_array($value) ? $value : (is_string($value) && str_contains($value, ',') ? explode(',', $value) : null);
                $mapped = [];
                foreach ($list ?? [$value] as $id) {
                    $target = is_numeric($id) ? $remapper->id((int) $id, (string) $refs[$key], $surface) : null;
                    if ($target !== null) {
                        $mapped[] = $target;
                    }
                }
                $instance[$key] = match (true) {
                    is_array($value)  => $mapped,
                    $list !== null    => implode(',', $mapped),
                    default           => $mapped[0] ?? 0,
                };
            } else {
                $instance[$key] = $this->remapUrlsDeep($value, $remapper);
            }
        }

        return $instance;
    }

    private function settingsOptionKey(): string
    {
        $slug = (string) $this->config->get('slug', '');
        return $slug === '' ? '' : $slug . '_settings';
    }

    /**
     * A one-line, honest summary of what did not make it, in the customer's terms.
     *
     * Two kinds, told apart because they are not equally bad. An error is an item
     * that did not arrive (an image that 404'd, a blocked file type). A warning is a
     * reference the import DROPPED on purpose: a widget or block pointed at a post
     * the demo does not include, and keeping the id would point it at an unrelated
     * post on this site. The page just shows one item fewer - reading it as "could
     * not be added" scared people over nothing.
     *
     * @param list<mixed> $errors The job's errors, grouped into the top causes.
     */
    private function issueSummary(int $errorCount, int $warningCount, array $errors = []): string
    {
        $parts = [];
        if ($errorCount > 0) {
            /* translators: %d: number of images or posts that did not import. */
            $parts[] = sprintf(_n('%d item could not be imported', '%d items could not be imported', $errorCount, 'jkd-toolkit'), $errorCount);
        }
        if ($warningCount > 0) {
            /* translators: %d: number of links to posts the demo does not include. */
            $parts[] = sprintf(_n('%d link to a post outside this demo was left out', '%d links to posts outside this demo were left out', $warningCount, 'jkd-toolkit'), $warningCount);
        }

        $sentence = ucfirst(implode(__(', and ', 'jkd-toolkit'), $parts)) . '.';

        if ($errorCount === 0) {
            return $sentence . ' ' . __('Everything else is in place.', 'jkd-toolkit');
        }

        $causes = $this->topCauses($errors);
        if ($causes === '') {
            return $sentence;
        }

        /* translators: %s: the most frequent errors with their counts. */
        return $sentence . ' ' . sprintf(__('Most common: %s', 'jkd-toolkit'), $causes);
    }

    /**
     * The three most frequent errors, each with how often it happened.
     *
     * "40 items could not be imported" says nothing about WHY; the list, capped at
     * 100 rows in the job, is read by nobody. Grouping by message (URLs and numbers
     * folded out, so 40 timeouts read as one cause) turns it into the one line a
     * customer can act on or paste into a support ticket.
     *
     * @param list<mixed> $errors
     */
    private function topCauses(array $errors): string
    {
        $groups = [];
        foreach ($errors as $error) {
            $message = is_array($error) ? (string) ($error['message'] ?? '') : (is_string($error) ? $error : '');
            if ($message === '') {
                continue;
            }
            $kind = self::issueKind($message);
            $groups[$kind] ??= ['message' => $message, 'count' => 0];
            $groups[$kind]['count']++;
        }

        usort($groups, static fn(array $a, array $b): int => $b['count'] <=> $a['count']);

        return implode('; ', array_map(
            static fn(array $g): string => rtrim(mb_substr($g['message'], 0, 160), '.') . ' (' . $g['count'] . ')',
            array_slice($groups, 0, 3),
        ));
    }

    /**
     * What an error message says once the URL and the numbers are taken out, so
     * the same failure on different files compares equal.
     */
    private static function issueKind(string $message): string
    {
        return trim((string) preg_replace(['#https?://\S+#', '/\d+/'], ['', '#'], $message));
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
        $limit = $this->importSettings()['php_time_limit'];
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
     * Returns false when the backup could not be stored, so the post must not be
     * replaced.
     *
     * @param array<string,mixed> $job
     */
    private function snapshotOverwrittenPost(array &$job, int $postId): bool
    {
        $job['ledger']['overwritten'] = (array) ($job['ledger']['overwritten'] ?? []);

        // Write-once: a second overwrite pass must not snapshot the DEMO's version.
        if (isset($job['ledger']['overwritten'][(string) $postId])) {
            return true;
        }

        $post = get_post($postId);
        if ($post === null) {
            return true;
        }

        // The snapshot gets its own row, written once; the ledger keeps only the
        // marker. Inside the job row - rewritten twice per overwritten post - a
        // full overwrite of a builder demo re-serialized megabytes per post.
        $key = self::snapshotKey($this->jobKey(), $postId);
        delete_option($key);
        $stored = add_option($key, [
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
        ], '', false);
        if (!$stored) {
            return false;
        }
        $job['ledger']['overwritten'][(string) $postId] = true;

        return true;
    }

    /** Where the pre-overwrite copy of one post is kept until a rollback or the next run. */
    public static function snapshotKey(string $jobKey, int $postId): string
    {
        return $jobKey . '_snap_' . $postId;
    }

    /**
     * Effective per-call batch size: theme `demo_import.settings.batch_size`
     * config overlaid by the user's saved override (`<slug>_settings.demo_import`),
     * then the `jkd-toolkit/demo_import/batch_size` filter, clamped to >= 1.
     */
    private function batchSize(): int
    {
        $size = $this->importSettings()['batch_size'];

        return max(1, (int) apply_filters('jkd-toolkit/demo_import/batch_size', $size));
    }

    /**
     * The Settings tab's import tuning, read the one way the tab itself reads it.
     *
     * @return array{php_time_limit:int, batch_size:int}
     */
    private function importSettings(): array
    {
        return $this->importSettings ??= (new \JkdToolkit\Demo\DemoImportService($this->config))->getSettings();
    }

    /** @var array{php_time_limit:int, batch_size:int}|null */
    private ?array $importSettings = null;

    /** The run whose parsed pack is already stored, so it is written once, not per item. */
    private string $parsedFor = '';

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
            ? $this->issueSummary($errorCount, $warningCount, (array) ($job['errors'] ?? []))
            : __('Import complete.', 'jkd-toolkit');
        // Only dropped references: the demo is complete as far as anyone can see.
        $job['issues_minor'] = $hasIssues && $errorCount === 0;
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
        $this->forgetCachedPack($slug, (string) ($job['demo_type'] ?? ''));
        \JkdToolkit\Demo\AdHocPack::forget($slug);

        $saved = $this->saveJob($job);
        do_action('jkd-toolkit/demo_import/complete', $saved);
        // The demo's post types are registered now; without a flush their archives
        // and single pages 404 until someone re-saves Permalinks. Soft: rules only.
        if (function_exists('flush_rewrite_rules')) {
            flush_rewrite_rules(false);
        }
        return $saved;
    }

    // -------------------------------------------------------------------------
    // Pack download + cache
    // -------------------------------------------------------------------------

    /**
     * Download and JSON-decode a pack. Null on any failure, with the reason in
     * {@see $packError}.
     *
     * @return array<string,mixed>|null
     */
    private function downloadPack(string $url): ?array
    {
        $body = \JkdToolkit\Demo\PackCache::download($url);
        if (is_wp_error($body)) {
            $this->packError = $body->get_error_message();
            return null;
        }

        $data = json_decode($body, true);

        return is_array($data) ? $data : null;
    }

    /**
     * Resolve the pack for an entry. A Hub demo has no public `url`; a handler
     * answers `jkd-toolkit/demo_import/resolve_pack` with the path to a locally
     * cached copy, or a WP_Error saying why there is none. Entries with a public
     * `url` fall through to downloadPack().
     *
     * Every failure leaves its reason in {@see $packError}: "could not be
     * downloaded" alone sent people after the file when the cause was an expired
     * link, an SSL problem or an uploads folder the server cannot write to.
     *
     * @param array<string,mixed> $entry
     * @return array<string,mixed>|null
     */
    private function resolvePack(string $slug, string $type, array $entry): ?array
    {
        $this->packError = '';

        $local = apply_filters('jkd-toolkit/demo_import/resolve_pack', null, $slug, $type, $entry);
        if (is_wp_error($local)) {
            $this->packError = $local->get_error_message();
            $data            = null;
        } elseif (is_string($local) && $local !== '' && is_readable($local)) {
            $data = \JkdToolkit\Support\Filesystem::readJson($local);
            if ($data === null) {
                $this->packError = __('The demo file is damaged. Clear the caches, then try again.', 'jkd-toolkit');
            }
        } else {
            $data = $this->downloadPack((string) ($entry['url'] ?? ''));
        }

        if (is_array($data)) {
            $problem = \JkdToolkit\Demo\PackCache::problem($data);
            if ($problem === null) {
                return $data;
            }
            $this->packError = $problem;
        }

        // A pack that never arrives is the failure a support case starts from.
        $this->trail('error', 'pack download failed', [
            'slug'   => $slug,
            'type'   => $type,
            'error'  => $this->packError,
            'stage'  => 'download',
            'report' => 'demo_import_failed',
        ]);

        return null;
    }

    /** The user-facing sentence for a pack that could not be resolved. */
    private function packFailure(): string
    {
        return $this->packError !== ''
            ? $this->packError
            : __('The demo file could not be downloaded.', 'jkd-toolkit');
    }

    /**
     * Keyed by type as well as slug: a demo and a page may share a slug, and one
     * key for both handed the demo's (unscoped) pack to the page's import.
     */
    private function packCacheKey(string $slug, string $type): string
    {
        return self::PACK_CACHE_PREFIX . $this->config->get('source_id') . '_' . md5($type . ':' . $slug);
    }

    /** @param array<string,mixed> $pack */
    private function cachePack(string $slug, string $type, array $pack): void
    {
        set_transient($this->packCacheKey($slug, $type), $pack, 15 * MINUTE_IN_SECONDS);
    }

    /** @return array<string,mixed>|null */
    private function readCachedPack(string $slug, string $type): ?array
    {
        $cached = get_transient($this->packCacheKey($slug, $type));
        return is_array($cached) ? $cached : null;
    }

    private function forgetCachedPack(string $slug, string $type): void
    {
        delete_transient($this->packCacheKey($slug, $type));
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
                    $entry['url'] = (string) ($entry['url'] ?? '');
                    return $entry;
                }
            }
        }

        return null;
    }

    /**
     * What to call a post type on screen.
     *
     * The pack carries the SOURCE site's labels because the selection screen runs
     * before the plugin that registers `faq` or `jkdca_guest` is installed - so the
     * local lookup finds nothing and the slug reads as "Jkdca guest".
     *
     * @param array<string,string> $packLabels
     */
    private function postTypeLabel(string $postType, array $packLabels = []): string
    {
        if (function_exists('get_post_type_object')) {
            $object = get_post_type_object($postType);
            if (is_object($object) && isset($object->labels->name) && is_string($object->labels->name)) {
                return $object->labels->name;
            }
        }

        $fromPack = $packLabels[$postType] ?? null;
        if (is_string($fromPack) && $fromPack !== '') {
            return $fromPack;
        }

        return ucfirst(str_replace(['_', '-'], ' ', $postType));
    }

    /**
     * The pack's own `post_type => label` map.
     *
     * @param  array<string,mixed> $pack
     * @return array<string,string>
     */
    private function packPostTypeLabels(array $pack): array
    {
        $labels = [];
        foreach ((array) ($pack['post_type_labels'] ?? []) as $postType => $label) {
            if (is_string($label) && $label !== '') {
                $labels[(string) $postType] = $label;
            }
        }

        return $labels;
    }

    // -------------------------------------------------------------------------
    // Shared job/ledger helpers (compatible with DemoImportService rollback)
    // -------------------------------------------------------------------------

    /**
     * Translate a source attachment id, or null when it was not imported.
     *
     * @param array<string,mixed> $job
     */
    private function remapAttachmentId(array $job, int $oldId): ?int
    {
        $mapped = $oldId > 0 ? ($job['id_map']['attachments'][(string) $oldId] ?? null) : null;

        return $mapped === null ? null : (int) $mapped;
    }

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
        $args = [
            'name'             => $slug,
            'post_type'        => $postType,
            'post_status'      => ['publish', 'draft', 'pending', 'private', 'future'],
            'numberposts'      => 1,
            'fields'           => 'ids',
            // phpcs:ignore WordPressVIPMinimum.Performance.WPQueryParams.SuppressFilters_suppress_filters -- raw export/import, filters must not mutate content.
            'suppress_filters' => true,
            'no_found_rows'    => true,
        ];
        // Templates and Styles belong to one theme. A slug-only match overwrote
        // another theme's `index`, or missed this theme's Styles post and inserted a
        // second one, of which core reads only the newest. A theme has ONE Styles
        // post, whatever it is called.
        if (in_array($postType, self::THEME_TYPES, true) && function_exists('get_stylesheet')) {
            // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query -- one lookup per template entry.
            $args['tax_query'] = [['taxonomy' => 'wp_theme', 'field' => 'slug', 'terms' => get_stylesheet()]];
            if ($postType === 'wp_global_styles') {
                unset($args['name']);
            }
        }
        $ids = get_posts($args);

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
            default     => null,
        };

        // A custom link carries a raw URL, and a demo's custom links point at the
        // demo site - its Home item most of all.
        if ($type === 'custom') {
            $url = (string) get_post_meta($menuItemId, '_menu_item_url', true);
            $new = $remapper->remapUrls($url);
            if ($new !== $url) {
                update_post_meta($menuItemId, '_menu_item_url', esc_url_raw($new));
            }
        }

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

    /**
     * A menu name and slug nobody on this site uses yet: "Main", then "Main 2"...
     *
     * @return array{0:string,1:string}
     */
    private function freeMenuName(string $name, string $slug): array
    {
        for ($n = 2; $n < 100; $n++) {
            $candidateName = $name . ' ' . $n;
            $candidateSlug = $slug . '-' . $n;
            if (!term_exists($candidateSlug, 'nav_menu') && !get_term_by('name', $candidateName, 'nav_menu')) {
                return [$candidateName, $candidateSlug];
            }
        }

        return [$name . ' ' . wp_generate_password(4, false), $slug . '-' . strtolower(wp_generate_password(4, false))];
    }

    /** @param array<string,mixed> $job */
    private function snapshotOption(array &$job, string $key): void
    {
        if (!array_key_exists($key, $job['ledger']['options'])) {
            $job['ledger']['options'][$key] = get_option($key, null);
        }
    }

    public function jobKey(): string
    {
        return self::JOB_KEY_PREFIX . $this->config->get('source_id');
    }

    /**
     * The parsed pack lives in its own row. It never changes after `init`, while
     * the job row is rewritten after every item: carried inside it, the whole
     * pack (every page's builder document included) was re-serialized hundreds of
     * times per run, and a re-import slowed to one post per 20 seconds.
     */
    public function parsedKey(): string
    {
        return $this->jobKey() . '_parsed';
    }

    public function historyKey(): string
    {
        return self::HISTORY_KEY_PREFIX . $this->config->get('source_id');
    }

    /**
     * The one job store (DemoImportService reads and writes through it too).
     * `$withPack` false skips the parsed pack, which progress polling never needs.
     *
     * @return array<string,mixed>
     */
    public function loadJob(bool $withPack = true): array
    {
        $job = get_option($this->jobKey(), ['status' => 'idle']);
        if (!is_array($job)) {
            $job = ['status' => 'idle'];
        }
        $parsed = $withPack ? get_option($this->parsedKey(), null) : null;
        if (is_array($parsed)) {
            $job['parsed']   = $parsed;
            $this->parsedFor = (string) ($job['run_token'] ?? '');
        }
        // Merge PER KEY, not per block: a job written before `urls` / `overwritten`
        // existed still carries a `ledger`, so a whole-block `??` would leave the new
        // sub-keys undefined.
        $job['id_map'] = array_merge(
            ['posts' => [], 'attachments' => [], 'terms' => [], 'comments' => [], 'urls' => []],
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
    public function saveJob(array $job): array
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

        // Stop import writes `cancelled` from another request while a step runs
        // here. Written over, the cancel was lost and the run carried on, so the
        // row is re-read (past this request's option cache) and a cancel of THIS
        // run wins: the item just done is saved, then the step stops.
        $cancelled = false;
        if (($job['status'] ?? '') === 'running' && ($job['run_token'] ?? '') !== '') {
            wp_cache_delete($this->jobKey(), 'options');
            $stored    = get_option($this->jobKey(), []);
            $cancelled = is_array($stored)
                && ($stored['status'] ?? '') === 'cancelled'
                && ($stored['run_token'] ?? null) === $job['run_token'];
            if ($cancelled) {
                $job['status'] = 'cancelled';
            }
        }

        if (($job['status'] ?? '') === 'running' && isset($job['parsed']) && $this->parsedFor !== (string) ($job['run_token'] ?? '')) {
            // delete + add, not update: update_option() also answers false for an
            // unchanged value, so only a fresh insert proves the pack was stored.
            // A pack bigger than the database's max_allowed_packet fails here, and
            // the run must stop now rather than import an empty pack.
            delete_option($this->parsedKey());
            if (add_option($this->parsedKey(), $job['parsed'], '', false)) {
                $this->parsedFor = (string) ($job['run_token'] ?? '');
            } else {
                delete_transient(self::LOCK_KEY);
                $job['status']   = 'failed';
                $job['errors'][] = __('This demo is too large for your database to store in one go. Ask your host to raise the MySQL max_allowed_packet setting, then start the import again.', 'jkd-toolkit');
            }
        }
        $row = $job;
        unset($row['parsed']);
        if (($job['status'] ?? '') !== 'running') {
            delete_option($this->parsedKey());
            $this->parsedFor = '';
        }
        update_option($this->jobKey(), $row, autoload: false);
        if ($cancelled) {
            throw new ImportCancelled();
        }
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
            'imported'     => ['plugins' => 0, 'posts' => 0, 'terms' => 0, 'media' => 0, 'menus' => 0, 'widgets' => 0, 'comments' => 0, 'rewritten' => 0],
            // One row per declared requirement and what became of it, so the
            // success screen can name what the user still has to install.
            'requirements' => [],
            'errors'       => [$error],
            'started_at'   => time(),
            'completed_at' => null,
        ];
    }
}
