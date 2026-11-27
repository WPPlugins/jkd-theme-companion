<?php

declare(strict_types=1);

namespace JkdToolkit\Cli;

use JkdToolkit\Demo\AdHocPack;
use JkdToolkit\Demo\DemoImportService;
use JkdToolkit\Demo\Export\ExportService;
use JkdToolkit\Demo\Pack\PackImportService;
use JkdToolkit\Demo\PreflightService;
use JkdToolkit\Demo\RequirementInstaller;
use WP_CLI;

/**
 * `wp jkd-toolkit demo <verb>` - build packs from this site, import packs into it.
 *
 * The same services the SPA drives, so a CLI pack and a modal pack are the same
 * artifact: `export` is ExportService::build(), `import` walks
 * PackImportService::processBatch() to the end. This is what makes an unattended
 * site-to-site move possible (export on one install, import on another) and what
 * makes the import testable without a browser.
 *
 * Written to be driven by a script or an assistant: every option is validated (a
 * typo is an error, never a silent default), every verb has `--format=json`, and
 * an import that lost items exits non-zero.
 */
final class DemoCli
{
    /** Marks the line `step` prints its result on. */
    private const STEP_RESULT = 'JKD_TOOLKIT_STEP_RESULT ';

    /** Pack blocks that become an import group, by the pack key that carries them. */
    private const BLOCK_GROUPS = ['settings', 'widgets', 'theme_options', 'customizer', 'fonts'];

    public function __construct(
        private readonly ExportService $export,
        private readonly PackImportService $packImport,
        private readonly DemoImportService $demoImport,
        private readonly RequirementInstaller $requirements,
        private readonly PreflightService $preflight,
    ) {}

    /**
     * Build a pack from this site's content.
     *
     * ## OPTIONS
     *
     * [--file=<path>]
     * : Write the pack here. Defaults to the generated filename in the current directory.
     *
     * [--type=<type>]
     * : What kind of pack to build. A page pack carries content and media only.
     * ---
     * default: demo
     * options:
     *   - demo
     *   - page
     * ---
     *
     * [--post-ids=<ids>]
     * : Comma-separated post IDs. Defaults to every exportable post.
     *
     * [--post-types=<types>]
     * : Comma-separated post types to take every post of (ignored with --post-ids).
     *
     * [--media=<mode>]
     * : Which media to ship. A page pack treats `all` as `used`.
     * ---
     * default: all
     * options:
     *   - used
     *   - all
     *   - none
     * ---
     *
     * [--blocks=<list>]
     * : Comma-separated data blocks, `all` or `none`:
     *   settings, widgets, theme_options, customizer, menus, templates, fonts.
     * ---
     * default: all
     * ---
     *
     * [--plugins=<list>]
     * : Comma-separated wordpress.org plugin slugs to declare as required, or `active`.
     *
     * [--integrations=<list>]
     * : Comma-separated integration slugs to declare as required, or `active`.
     *
     * [--format=<format>]
     * : Output format.
     * ---
     * default: text
     * options:
     *   - text
     *   - json
     * ---
     *
     * ## EXAMPLES
     *     wp jkd-toolkit demo export --file=/tmp/verba.json --media=used --plugins=active --integrations=active
     *     wp jkd-toolkit demo export --file=/tmp/home.json --type=page --post-ids=12 --media=used
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function export(array $args, array $assoc): void
    {
        $options = [
            'type'         => $assoc['type'] ?? 'demo',
            'media'        => $assoc['media'] ?? 'all',
            'blocks'       => $assoc['blocks'] ?? 'all',
            'plugins'      => $assoc['plugins'] ?? '',
            'integrations' => $assoc['integrations'] ?? '',
        ];
        foreach (['post-ids' => 'post_ids', 'post-types' => 'post_types'] as $flag => $key) {
            if (isset($assoc[$flag])) {
                $options[$key] = $assoc[$flag];
            }
        }

        try {
            $pack = $this->export->buildFromOptions($options);
        } catch (\InvalidArgumentException | \RuntimeException $e) {
            WP_CLI::error($e->getMessage());
            return;
        }

        $file = (string) ($assoc['file'] ?? '') !== ''
            ? (string) $assoc['file']
            : getcwd() . '/' . $pack['filename'];

        if (!\JkdToolkit\Support\Filesystem::write($file, $pack['json'])) {
            WP_CLI::error('Could not write ' . $file);
            return;
        }

        if ($this->json($assoc)) {
            $this->printJson([
                'file'    => $file,
                'type'    => $pack['type'],
                'counts'  => $pack['counts'],
                'bytes'   => strlen($pack['json']),
                'dropped' => $pack['dropped'],
            ]);
            return;
        }

        foreach ($pack['dropped'] as $slug) {
            WP_CLI::warning('Not a plugin or integration on this site, left out of the pack: ' . $slug);
        }

        WP_CLI::success(sprintf(
            '%s - %d posts, %d media, %s',
            $file,
            $pack['counts']['posts'],
            $pack['counts']['media'],
            size_format(strlen($pack['json']))
        ));
    }

    /**
     * List what a pack from this site can carry.
     *
     * Post types with counts, the data blocks that have something in them, and the
     * plugins and integrations a pack can declare.
     *
     * ## OPTIONS
     *
     * [--items]
     * : Also list every post (id and title) per post type.
     *
     * [--format=<format>]
     * : Output format.
     * ---
     * default: text
     * options:
     *   - text
     *   - json
     * ---
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function exportable(array $args, array $assoc): void
    {
        $summary = $this->export->summary(isset($assoc['items']));
        if ($this->json($assoc)) {
            $this->printJson($summary);
            return;
        }

        WP_CLI::line('Post types:');
        foreach ($summary['post_types'] as $row) {
            WP_CLI::line(sprintf('  %-24s %d', $row['type'], $row['count']));
            foreach ($row['items'] ?? [] as $item) {
                WP_CLI::line(sprintf('    %-8d %s', $item['id'], $item['title']));
            }
        }
        WP_CLI::line('Media: ' . $summary['media_total']);
        WP_CLI::line('Blocks: ' . implode(', ', $summary['blocks']));
        WP_CLI::line('Plugins:');
        foreach ($summary['plugins'] as $row) {
            WP_CLI::line(sprintf('  %s %s (%s)', $row['active'] ? '[x]' : '[ ]', $row['slug'], $row['source']));
        }
        WP_CLI::line('Integrations:');
        foreach ($summary['integrations'] as $row) {
            WP_CLI::line(sprintf('  %s %s', $row['active'] ? '[x]' : '[ ]', $row['slug']));
        }
    }

    /**
     * List the demos and pages this site's catalogue offers.
     *
     * ## OPTIONS
     *
     * [--format=<format>]
     * : Output format.
     * ---
     * default: text
     * options:
     *   - text
     *   - json
     * ---
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function list(array $args, array $assoc): void
    {
        $catalog = $this->demoImport->catalogSummary();

        if ($this->json($assoc)) {
            $this->printJson($catalog);
            return;
        }

        foreach ($catalog as $type => $entries) {
            WP_CLI::line($type . ':');
            foreach ($entries as $e) {
                WP_CLI::line(sprintf('  %s %-24s %s', $e['installable'] ? '[x]' : '[ ]', $e['slug'], $e['name']));
            }
        }
    }

    /**
     * Import a pack into this site: a file, a pack URL, or a catalogue entry.
     *
     * ## OPTIONS
     *
     * [--file=<path>]
     * : The pack JSON to import - a local path or an http(s) URL.
     *
     * [--slug=<slug>]
     * : A catalogue entry instead of a file (see `demo list`).
     *
     * [--type=<type>]
     * : Catalogue type of --slug.
     * ---
     * default: demos
     * options:
     *   - demos
     *   - pages
     * ---
     *
     * [--groups=<list>]
     * : Comma-separated group ids to import (as --dry-run lists them, e.g.
     *   `content:page,media,customizer`). Defaults to everything in the pack.
     *
     * [--strategy=<strategy>]
     * : What to do with content whose slug already exists.
     * ---
     * default: overwrite
     * options:
     *   - overwrite
     *   - duplicate
     * ---
     *
     * [--dry-run]
     * : Report what the pack carries and what would collide, then stop.
     *
     * [--skip-requirements]
     * : Do not install or activate the plugins and integrations the pack requires.
     *
     * [--clear-widgets]
     * : Move every widget already in a widget area to Inactive Widgets first.
     *
     * [--skip-image-sizes]
     * : Import the images at full size only, without building the theme's crops.
     *
     * [--batch-size=<n>]
     * : Items per batch. Each batch runs in its own process; larger is faster on a
     *   fast host. Defaults to the Demo Import setting (20).
     *
     * [--format=<format>]
     * : Output format.
     * ---
     * default: text
     * options:
     *   - text
     *   - json
     * ---
     *
     * ## EXAMPLES
     *     wp jkd-toolkit demo import --file=/tmp/verba.json
     *     wp jkd-toolkit demo import --file=https://demo.example.com/wp-content/uploads/pack.json --skip-image-sizes
     *     wp jkd-toolkit demo import --slug=news --groups=content:page,media --strategy=duplicate
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function import(array $args, array $assoc): void
    {
        [$slug, $type] = $this->source($assoc);
        $json          = $this->json($assoc);

        $analyzed = $this->packImport->analyze($slug, $type);
        if (isset($analyzed['error'])) {
            WP_CLI::error((string) $analyzed['error']);
            return;
        }

        $groups    = $analyzed['groups'] ?? [];
        $available = array_map(static fn(array $g): string => (string) $g['id'], $groups);
        $wanted    = isset($assoc['groups']) && $assoc['groups'] !== '' ? ExportService::stringList((string) $assoc['groups']) : $available;

        $unknown = array_diff($wanted, $available);
        if ($unknown !== []) {
            WP_CLI::error(sprintf('Unknown group: %s. This pack has: %s.', implode(', ', $unknown), implode(', ', $available)));
            return;
        }

        $selection = PackImportService::selection($groups, $wanted);
        $conflicts = (int) ($this->packImport->findConflicts($slug, $type, $selection)['count'] ?? 0);
        $skipped   = $this->unsupportedBlocks($slug, $type, $available);

        if (!$json) {
            foreach ($groups as $group) {
                WP_CLI::line(sprintf(
                    ' %s %s (%d)',
                    in_array($group['id'], $wanted, true) ? '[x]' : '[ ]',
                    $group['id'],
                    $group['count']
                ));
            }
            foreach ($skipped as $block) {
                WP_CLI::warning('The pack carries ' . $block . ', which this site cannot import (the module is not installed).');
            }
            if ($conflicts > 0) {
                WP_CLI::warning($conflicts . ' item(s) already exist and will be handled as: ' . ($assoc['strategy'] ?? 'overwrite'));
            }
        }

        if (isset($assoc['dry-run'])) {
            if ($json) {
                $this->printJson(['groups' => $groups, 'selected' => $wanted, 'conflicts' => $conflicts, 'unsupported' => $skipped, 'preflight' => $analyzed['preflight'] ?? []]);
                return;
            }
            WP_CLI::success('Dry run - nothing was written.');
            return;
        }

        $selection['strategy']      = (string) ($assoc['strategy'] ?? 'overwrite');
        $selection['requirements']  = !isset($assoc['skip-requirements']);
        $selection['clear_widgets'] = isset($assoc['clear-widgets']);
        $selection['thumbnails']    = !isset($assoc['skip-image-sizes']);

        $this->run($slug, $type, $selection, (int) ($assoc['batch-size'] ?? 0), $json);
    }

    /**
     * Check what a pack needs before it is imported, and optionally install it.
     *
     * Required plugins are not a footnote: a pack's terms belong to taxonomies
     * those plugins register, and `wp_insert_term` on an unregistered taxonomy is
     * skipped outright - so an import run before them lands a demo missing its
     * categories AND the pages that render through the plugin.
     *
     * ## OPTIONS
     *
     * [--file=<path>]
     * : The pack JSON to inspect - a local path or an http(s) URL.
     *
     * [--slug=<slug>]
     * : A catalogue entry instead of a file.
     *
     * [--type=<type>]
     * : Catalogue type of --slug.
     * ---
     * default: demos
     * options:
     *   - demos
     *   - pages
     * ---
     *
     * [--install]
     * : Install and activate every required plugin and integration that is missing.
     *
     * [--format=<format>]
     * : Output format.
     * ---
     * default: text
     * options:
     *   - text
     *   - json
     * ---
     *
     * ## EXAMPLES
     *     wp jkd-toolkit demo requirements --file=/tmp/verba.json
     *     wp jkd-toolkit demo requirements --file=/tmp/verba.json --install
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function requirements(array $args, array $assoc): void
    {
        [$slug, $type] = $this->source($assoc);

        $pack = $this->packImport->pack($slug, $type);
        if ($pack === null) {
            WP_CLI::error('The pack could not be read, or it is not a pack this importer can read.');
            return;
        }

        $preflight = $this->preflight->check($pack);
        $rows      = [];

        foreach ((array) ($preflight['plugins'] ?? []) as $plugin) {
            $slugP  = (string) $plugin['slug'];
            $status = (string) $plugin['status'];
            $error  = null;
            if ($status !== 'active' && isset($assoc['install'])) {
                $result = $this->requirements->activate($slugP);
                $status = (string) $result['status'];
                $error  = $result['error'];
            }
            $rows[] = ['slug' => $slugP, 'kind' => 'plugin', 'status' => $status, 'error' => $error];
        }

        foreach ((array) ($preflight['integrations'] ?? []) as $integration) {
            $slugI  = (string) $integration['slug'];
            $status = (string) $integration['status'];
            $error  = null;
            if ($status !== 'active' && isset($assoc['install'])) {
                $result = apply_filters('jkd-toolkit/demo_import/ensure_integration', null, $slugI, true);
                $status = is_array($result) ? (string) ($result['status'] ?? 'failed') : 'failed';
                $error  = is_array($result) && !empty($result['error']) ? (string) $result['error'] : null;
            }
            $rows[] = ['slug' => $slugI, 'kind' => 'integration', 'status' => $status, 'error' => $error];
        }

        if ($this->json($assoc)) {
            $this->printJson($rows);
            return;
        }

        foreach ($rows as $row) {
            if ($row['error'] !== null) {
                WP_CLI::warning($row['slug'] . ': ' . $row['error']);
            }
            WP_CLI::line(sprintf(' %s %s (%s, %s)', $row['status'] === 'active' ? '[x]' : '[ ]', $row['slug'], $row['kind'], $row['status']));
        }
        if ($rows === []) {
            WP_CLI::line('This pack declares no requirements.');
        }
    }

    /**
     * Show what the last import did, and whether one is running now.
     *
     * ## OPTIONS
     *
     * [--format=<format>]
     * : Output format. JSON lists every failed item and dropped reference.
     * ---
     * default: text
     * options:
     *   - text
     *   - json
     * ---
     *
     * ## EXAMPLES
     *     wp jkd-toolkit demo status --format=json
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function status(array $args, array $assoc): void
    {
        $report = $this->demoImport->report();
        if ($this->json($assoc)) {
            $this->printJson($report);
            return;
        }

        WP_CLI::line('status:   ' . $report['status']);
        WP_CLI::line('demo:     ' . ($report['demo'] ?: '-'));
        WP_CLI::line('step:     ' . ($report['step'] ?: '-'));
        WP_CLI::line('progress: ' . $report['done'] . '/' . $report['total']);
        WP_CLI::line('imported: ' . (string) wp_json_encode($report['imported']));
        $this->printIssues($report);
    }

    /**
     * Undo the last import through its ledger.
     *
     * Only what the import itself created is removed; content it overwrote is
     * restored from the snapshot, and anything reused (an existing category) is
     * left alone.
     *
     * ## EXAMPLES
     *     wp jkd-toolkit demo rollback
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function rollback(array $args, array $assoc): void
    {
        try {
            $result = $this->demoImport->rollback();
        } catch (\RuntimeException $e) {
            WP_CLI::error($e->getMessage());
            return;
        }

        // Counts only - the job row also carries the whole id_map and ledger.
        $undone = array_filter(
            (array) ($result['undone'] ?? []),
            static fn($n): bool => (int) $n > 0
        );

        WP_CLI::success('Rolled back: ' . ($undone === [] ? 'nothing to undo' : (string) wp_json_encode($undone)));
    }

    /**
     * Internal - run by `import`, one batch per process.
     *
     * ## OPTIONS
     *
     * [--batch-size=<n>]
     * : Items per batch.
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function step(array $args, array $assoc): void
    {
        $this->applyBatchSize((int) ($assoc['batch-size'] ?? 0));

        $step   = $this->packImport->nextStep();
        $result = $step === null
            ? $this->demoImport->getProgress()
            : $this->packImport->processBatch('', '', $step, []);
        unset($result['parsed'], $result['id_map'], $result['ledger']);

        WP_CLI::line(self::STEP_RESULT . (string) wp_json_encode($result));
    }

    /**
     * Walk the step machine to the end, one batch per process after `init`.
     *
     * @param array<string,mixed> $selection
     */
    private function run(string $slug, string $type, array $selection, int $batchSize, bool $json): void
    {
        $this->applyBatchSize($batchSize);
        $result = $this->packImport->processBatch($slug, $type, 'init', $selection);

        // Every batch after `init` runs in a process of its own. The requirements
        // step activates plugins, and only a fresh process loads them the normal
        // way: in this one a plugin arrives after `init` (the next activation can
        // fatal inside it), and its post types and taxonomies never register for
        // the steps that need them. This process's option cache would also hand
        // back a stale job row.
        $seen = '';
        while (($result['status'] ?? '') === 'running') {
            $result = $this->batchInOwnProcess($batchSize);

            $position = ($result['step'] ?? '') . '/' . ($result['done'] ?? 0);
            if ($position === $seen) {
                WP_CLI::error('The import stopped making progress at ' . $position . '. Run `wp jkd-toolkit demo status` for details.');
                return;
            }
            $seen = $position;

            if (!$json && (int) ($result['total'] ?? 0) > 0) {
                WP_CLI::line(sprintf('%-12s %d/%d', $result['step'] ?? '', (int) $result['done'], (int) $result['total']));
            }
        }

        // The last batch's own result, not the stored row: this process cached the
        // row at `init` and never saw the children write it.
        $report = $this->demoImport->report($result);

        if ($json) {
            $this->printJson($report);
        } else {
            $this->printIssues($report);
        }

        if ($report['status'] === 'failed' || $report['errors'] !== []) {
            WP_CLI::halt(1);
        }
        if (!$json) {
            WP_CLI::success(sprintf(
                'Imported: %s. %d dropped reference(s).',
                implode(', ', array_map(
                    static fn($k, $v): string => $k . '=' . $v,
                    array_keys($report['imported']),
                    array_values($report['imported'])
                )),
                count($report['warnings'])
            ));
        }
    }

    /** @return array<string,mixed> */
    private function batchInOwnProcess(int $batchSize): array
    {
        // Launched by hand rather than through runcommand(), which starts the child
        // with the stock php.ini: a site that only fits in the memory the user gave
        // THIS process would run out in the child.
        $run = WP_CLI::launch(
            implode(' ', array_filter([
                escapeshellarg(PHP_BINARY),
                '-d', escapeshellarg('memory_limit=' . ini_get('memory_limit')),
                escapeshellarg((string) ($GLOBALS['argv'][0] ?? 'wp')),
                'jkd-toolkit', 'demo', 'step',
                $batchSize > 0 ? '--batch-size=' . $batchSize : '',
                '--path=' . escapeshellarg(ABSPATH),
                '--url=' . escapeshellarg(home_url()),
            ])),
            false,
            true,
        );

        // Plugins print notices of their own, before and after the result (a logger
        // flushing on shutdown, a deprecation), so the result is found by its prefix.
        $result = null;
        foreach (preg_split('/\R/', (string) $run->stdout) ?: [] as $line) {
            if (str_starts_with($line, self::STEP_RESULT)) {
                $result = json_decode(substr($line, strlen(self::STEP_RESULT)), true);
            }
        }

        return is_array($result)
            ? $result
            : ['status' => 'failed', 'errors' => [trim((string) $run->stderr) ?: 'A batch stopped unexpectedly.']];
    }

    /**
     * The catalogue slug and type to read the pack through: a catalogue entry
     * as-is, or a file / URL registered as an entry for this run.
     *
     * @param  array<string,string> $assoc
     * @return array{0:string,1:string}
     */
    private function source(array $assoc): array
    {
        $file = (string) ($assoc['file'] ?? '');
        $slug = (string) ($assoc['slug'] ?? '');

        if (($file === '') === ($slug === '')) {
            WP_CLI::error('Pass either --file=<path|url> or --slug=<catalogue slug>.');
        }
        if ($slug !== '') {
            return [$slug, (string) ($assoc['type'] ?? 'demos')];
        }
        if (!preg_match('#^https?://#i', $file) && !is_readable($file)) {
            WP_CLI::error('Cannot read ' . $file);
        }

        return [AdHocPack::register($file), 'demos'];
    }

    /**
     * Data blocks the pack carries that this site has no group for - Theme Options
     * in a build without the module. Said out loud, because the group simply does
     * not appear and the run would otherwise look complete.
     *
     * @param  list<string> $available
     * @return list<string>
     */
    private function unsupportedBlocks(string $slug, string $type, array $available): array
    {
        $pack = $this->packImport->pack($slug, $type) ?? [];

        return array_values(array_filter(
            self::BLOCK_GROUPS,
            static fn(string $block): bool => !empty($pack[$block]) && !in_array($block, $available, true),
        ));
    }

    private function applyBatchSize(int $size): void
    {
        if ($size > 0) {
            add_filter('jkd-toolkit/demo_import/batch_size', static fn(): int => $size);
        }
    }

    /** @param array{errors:list<mixed>,warnings:list<mixed>} $report */
    private function printIssues(array $report): void
    {
        foreach (array_slice($report['errors'], 0, 20) as $error) {
            WP_CLI::warning(is_string($error) ? $error : trim((string) ($error['message'] ?? '') . ' ' . (string) ($error['url'] ?? '')));
        }
        foreach (array_slice($report['warnings'], 0, 20) as $warning) {
            WP_CLI::line(is_array($warning)
                ? sprintf('dropped: %s -> %s #%s', $warning['surface'] ?? '?', $warning['namespace'] ?? '?', (string) ($warning['source_id'] ?? '?'))
                : 'dropped: ' . (string) $warning);
        }
        $more = count($report['errors']) + count($report['warnings']) - 40;
        if ($more > 0) {
            WP_CLI::line('... and more; --format=json lists them all.');
        }
    }

    /** @param array<string,string> $assoc */
    private function json(array $assoc): bool
    {
        return ($assoc['format'] ?? 'text') === 'json';
    }

    private function printJson(mixed $data): void
    {
        WP_CLI::line((string) wp_json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
    }
}
