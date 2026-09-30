<?php

declare(strict_types=1);

namespace JkdToolkit\Cli;

use JkdToolkit\Demo\DemoImportService;
use JkdToolkit\Demo\Export\ExportService;
use JkdToolkit\Demo\Pack\PackImportService;
use JkdToolkit\Demo\PreflightService;
use JkdToolkit\Demo\RequirementInstaller;
use WP_CLI;

/**
 * `wp jkd-toolkit demo <verb>` - export a pack from this site, import a pack file
 * into it.
 *
 * The same services the SPA drives, so a CLI pack and a modal pack are the same
 * artifact: `export` is ExportService::build(), `import` walks
 * PackImportService::processBatch() to the end. This is what makes an unattended
 * site-to-site move possible (export on one install, import on another) and what
 * makes the import testable without a browser.
 *
 * A local file has no catalogue entry, so `import` supplies one for the run
 * through the module's own seams - `hub_catalog` answers a synthetic entry and
 * `resolve_pack` answers the file path - rather than reaching into the service.
 */
final class DemoCli
{
    /**
     * Catalogue slug the synthetic entry is registered under for one run.
     *
     * Derived from the FILE, not fixed: the importer caches a resolved pack in a
     * transient keyed by slug, so a fixed slug made the second file read back the
     * first one's pack for fifteen minutes - the requirements of a pack you were
     * not importing.
     */
    /** Marks the line `step` prints its result on. */
    private const STEP_RESULT = 'JKD_TOOLKIT_STEP_RESULT ';

    private string $slug = 'cli-pack';

    /** The pack file of the running command, for batches run in their own process. */
    private string $file = '';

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
     * : demo or page. Default: demo.
     *
     * [--post-ids=<ids>]
     * : Comma-separated post IDs. Defaults to every exportable post.
     *
     * [--media=<mode>]
     * : used | all | none. Default: all (a page pack treats `all` as `used`).
     *
     * [--blocks=<list>]
     * : Comma-separated data blocks to include, or `all` (default):
     *   settings, widgets, theme_options, customizer, menus, templates, fonts. `none` for content only.
     *
     * [--plugins=<list>]
     * : Comma-separated wordpress.org plugin slugs to declare as required.
     *
     * [--integrations=<list>]
     * : Comma-separated integration slugs to declare as required.
     *
     * ## EXAMPLES
     *     wp jkd-toolkit demo export --file=/tmp/verba.json
     *     wp jkd-toolkit demo export --file=/tmp/home.json --type=page --post-ids=12 --media=used --blocks=none
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function export(array $args, array $assoc): void
    {
        $content = $this->export->getExportableContent();

        $postIds = isset($assoc['post-ids']) && $assoc['post-ids'] !== ''
            ? array_map('intval', explode(',', (string) $assoc['post-ids']))
            : $this->allPostIds($content);

        $blocks = $this->blocks((string) ($assoc['blocks'] ?? 'all'));

        try {
            $pack = $this->export->build(
                (string) ($assoc['type'] ?? 'demo'),
                $postIds,
                (string) ($assoc['media'] ?? 'all'),
                $blocks['settings'],
                $this->csv($assoc['plugins'] ?? ''),
                $this->csv($assoc['integrations'] ?? ''),
                $blocks['widgets'],
                $blocks['theme_options'],
                $blocks['customizer'],
                $blocks['menus'],
                $blocks['templates'],
                $blocks['fonts'],
            );
        } catch (\RuntimeException $e) {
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
     * Import a pack file into this site.
     *
     * ## OPTIONS
     *
     * --file=<path>
     * : The pack JSON to import.
     *
     * [--groups=<list>]
     * : Comma-separated group ids to import (as `analyze` reports them, e.g.
     *   `content:page,media,customizer`). Defaults to everything in the pack.
     *
     * [--strategy=<strategy>]
     * : overwrite | duplicate - what to do with content whose slug already exists.
     *   Default: overwrite.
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
     * ## EXAMPLES
     *     wp jkd-toolkit demo import --file=/tmp/verba.json
     *     wp jkd-toolkit demo import --file=/tmp/verba.json --groups=content:page,media --strategy=duplicate
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function import(array $args, array $assoc): void
    {
        $file = (string) ($assoc['file'] ?? '');
        if ($file === '' || !is_readable($file)) {
            WP_CLI::error('Pass --file=<path> to a readable pack JSON.');
            return;
        }

        $this->registerLocalPack($file);

        $analyzed = $this->packImport->analyze($this->slug, 'demos');
        if (isset($analyzed['error'])) {
            WP_CLI::error((string) $analyzed['error']);
            return;
        }

        $groups = $analyzed['groups'] ?? [];
        $wanted = isset($assoc['groups']) && $assoc['groups'] !== ''
            ? $this->csv((string) $assoc['groups'])
            : array_map(static fn(array $g): string => (string) $g['id'], $groups);

        foreach ($groups as $group) {
            WP_CLI::line(sprintf(
                ' %s %s (%d)',
                in_array($group['id'], $wanted, true) ? '[x]' : '[ ]',
                $group['id'],
                $group['count']
            ));
        }

        $selection = $this->selection($groups, $wanted);
        $conflicts = $this->packImport->findConflicts($this->slug, 'demos', $selection);
        $count     = (int) ($conflicts['count'] ?? 0);
        if ($count > 0) {
            WP_CLI::warning($count . ' item(s) already exist and will be handled as: '
                . (string) ($assoc['strategy'] ?? 'overwrite'));
        }

        if (isset($assoc['dry-run'])) {
            WP_CLI::success('Dry run - nothing was written.');
            return;
        }

        $selection['strategy']     = (string) ($assoc['strategy'] ?? 'overwrite');
        $selection['requirements']  = !isset($assoc['skip-requirements']);
        $selection['clear_widgets'] = isset($assoc['clear-widgets']);
        $selection['thumbnails']    = !isset($assoc['skip-image-sizes']);
        $this->run($selection);
    }

    /**
     * What a pack needs before it is imported, and optionally install it.
     *
     * Required plugins are not a footnote: a pack's terms belong to taxonomies
     * those plugins register, and `wp_insert_term` on an unregistered taxonomy is
     * skipped outright - so an import run before them lands a demo missing its
     * categories AND the pages that render through the plugin.
     *
     * ## OPTIONS
     *
     * --file=<path>
     * : The pack JSON to inspect.
     *
     * [--install]
     * : Install and activate every required plugin and integration that is missing.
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
        $file = (string) ($assoc['file'] ?? '');
        if ($file === '' || !is_readable($file)) {
            WP_CLI::error('Pass --file=<path> to a readable pack JSON.');
            return;
        }

        $this->registerLocalPack($file);

        $pack = $this->packImport->pack($this->slug, 'demos');
        if ($pack === null) {
            WP_CLI::error('The file is not a pack this importer can read.');
            return;
        }

        $preflight = $this->preflight->check($pack);

        foreach ((array) ($preflight['plugins'] ?? []) as $plugin) {
            $slug   = (string) $plugin['slug'];
            $status = (string) $plugin['status'];

            if ($status !== 'active' && isset($assoc['install'])) {
                WP_CLI::line('installing ' . $slug . '...');
                $result = $this->requirements->activate($slug);
                $status = (string) $result['status'];
                if ($result['error'] !== null) {
                    WP_CLI::warning($slug . ': ' . (string) $result['error']);
                }
            }

            WP_CLI::line(sprintf(' %s %s (%s)', $status === 'active' ? '[x]' : '[ ]', $slug, $status));
        }

        $integrations = (array) ($preflight['integrations'] ?? []);
        foreach ($integrations as $integration) {
            $slug   = (string) $integration['slug'];
            $status = (string) $integration['status'];

            if ($status !== 'active' && isset($assoc['install'])) {
                WP_CLI::line('setting up ' . $slug . '...');
                $result = apply_filters('jkd-toolkit/demo_import/ensure_integration', null, $slug, true);
                $status = is_array($result) ? (string) ($result['status'] ?? 'failed') : 'failed';
                if (is_array($result) && !empty($result['error'])) {
                    WP_CLI::warning($slug . ': ' . (string) $result['error']);
                }
            }

            WP_CLI::line(sprintf(' %s %s (integration, %s)', $status === 'active' ? '[x]' : '[ ]', $slug, $status));
        }

        if (($preflight['plugins'] ?? []) === [] && $integrations === []) {
            WP_CLI::line('This pack declares no requirements.');
        }
    }

    /**
     * What the last import did, and whether one is running now.
     *
     * ## EXAMPLES
     *     wp jkd-toolkit demo status
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function status(array $args, array $assoc): void
    {
        $job = $this->demoImport->getProgress();

        WP_CLI::line('status:   ' . (string) ($job['status'] ?? 'idle'));
        WP_CLI::line('step:     ' . (string) ($job['step'] ?? '-'));
        WP_CLI::line('progress: ' . (int) ($job['done'] ?? 0) . '/' . (int) ($job['total'] ?? 0));
        WP_CLI::line('imported: ' . (string) wp_json_encode((array) ($job['imported'] ?? [])));
        WP_CLI::line('errors:   ' . count((array) ($job['errors'] ?? [])));
        WP_CLI::line('dropped:  ' . (int) ($job['warning_count'] ?? count((array) ($job['warnings'] ?? []))));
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
        $result = $this->demoImport->rollback();

        // Counts only - the job row also carries the whole id_map and ledger.
        $undone = array_filter(
            (array) ($result['undone'] ?? []),
            static fn($n): bool => (int) $n > 0
        );

        WP_CLI::success('Rolled back: ' . ($undone === [] ? 'nothing to undo' : (string) wp_json_encode($undone)));
    }

    /**
     * Walk the step machine to the end, one call per batch, the way the modal
     * does - a step reports `done < total` until its cursor reaches the end.
     *
     * @param array<string,mixed> $selection
     */
    private function run(array $selection): void
    {
        $steps = ['init', 'requirements', 'terms', 'media', 'content', 'rewrite', 'settings', 'done'];

        foreach ($steps as $step) {
            $previous = -1;
            do {
                // Every batch after `init` runs in a process of its own. The
                // requirements step activates plugins, and only a fresh process loads
                // them the normal way: in this one a plugin arrives after `init` (the
                // next activation can fatal inside it), and its post types and
                // taxonomies never register for the steps that need them. This
                // process's option cache would also hand back a stale job row.
                $result = $step === 'init'
                    ? $this->packImport->processBatch($this->slug, 'demos', $step, $selection)
                    : $this->batchInOwnProcess($step);

                if (($result['status'] ?? '') === 'failed') {
                    $errors = (array) ($result['errors'] ?? []);
                    $first  = $errors[0] ?? ($result['log'] ?? 'Import failed.');
                    WP_CLI::error(is_string($first) ? $first : (string) ($first['message'] ?? 'Import failed.'));
                    return;
                }

                $done  = (int) ($result['done'] ?? 0);
                $total = (int) ($result['total'] ?? 0);
                if ($total > 0) {
                    WP_CLI::line(sprintf('%-12s %d/%d', $step, $done, $total));
                }

                if ($done <= $previous) {
                    break;
                }
                $previous = $done;
            } while (($result['status'] ?? '') === 'running' && $done < $total);
        }

        $imported = (array) ($result['imported'] ?? []);
        $errors   = (array) ($result['errors'] ?? []);
        $warnings = (int) ($result['warning_count'] ?? count((array) ($result['warnings'] ?? [])));

        foreach (array_slice($errors, 0, 20) as $error) {
            WP_CLI::warning(is_string($error) ? $error : (string) ($error['message'] ?? ''));
        }

        WP_CLI::success(sprintf(
            'Imported: %s. %d error(s), %d dropped reference(s).',
            implode(', ', array_map(
                static fn($k, $v): string => $k . '=' . (int) $v,
                array_keys($imported),
                array_values($imported)
            )),
            count($errors),
            $warnings
        ));
    }

    /**
     * One batch of an import step, for `import` to run in a separate process.
     *
     * ## OPTIONS
     *
     * <step>
     * : The step to run one batch of.
     *
     * --file=<path>
     * : The pack JSON the running import was started with.
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function step(array $args, array $assoc): void
    {
        $this->registerLocalPack((string) ($assoc['file'] ?? ''));
        $result = $this->packImport->processBatch($this->slug, 'demos', (string) ($args[0] ?? ''), []);
        unset($result['parsed'], $result['id_map'], $result['ledger']);

        WP_CLI::line(self::STEP_RESULT . (string) wp_json_encode($result));
    }

    /** @return array<string,mixed> */
    private function batchInOwnProcess(string $step): array
    {
        // Launched by hand rather than through runcommand(), which starts the child
        // with the stock php.ini: a site that only fits in the memory the user gave
        // THIS process would run out in the child.
        $run = WP_CLI::launch(
            implode(' ', [
                escapeshellarg(PHP_BINARY),
                '-d', escapeshellarg('memory_limit=' . ini_get('memory_limit')),
                escapeshellarg((string) ($GLOBALS['argv'][0] ?? 'wp')),
                'jkd-toolkit', 'demo', 'step', escapeshellarg($step),
                '--file=' . escapeshellarg($this->file),
                '--path=' . escapeshellarg(ABSPATH),
                '--url=' . escapeshellarg(home_url()),
            ]),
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
            : ['status' => 'failed', 'errors' => [trim((string) $run->stderr) ?: 'The requirements step stopped unexpectedly.']];
    }

    /**
     * Make the file look like a catalogue entry for the duration of this run.
     * `analyze`, `findConflicts` and `processBatch` all resolve the pack through
     * these two filters, so nothing else has to know the pack came from disk.
     */
    private function registerLocalPack(string $file): void
    {
        $this->file = $file;
        $this->slug = 'cli-' . substr(md5($file . (string) filemtime($file)), 0, 12);
        $slug       = $this->slug;

        add_filter(
            'jkd-toolkit/demo_import/hub_catalog',
            static function ($entries, $type = 'demos') use ($slug) {
                $entries = is_array($entries) ? $entries : [];
                if ($type !== 'demos') {
                    return $entries;
                }
                $entries[] = ['slug' => $slug, 'name' => 'CLI pack', 'url' => '', 'installable' => true];
                return $entries;
            },
            20,
            2,
        );

        add_filter(
            'jkd-toolkit/demo_import/resolve_pack',
            static fn($resolved, $resolving) => $resolving === $slug ? $file : $resolved,
            1,
            4,
        );
    }

    /**
     * The init selection for a set of group ids.
     *
     * @param  list<array<string,mixed>> $groups
     * @param  list<string>              $wanted
     * @return array<string,mixed>
     */
    private function selection(array $groups, array $wanted): array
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

        return [
            'content'       => $content,
            'media'         => in_array('media', $wanted, true),
            'settings'      => in_array('settings', $wanted, true),
            'widgets'       => in_array('widgets', $wanted, true),
            'theme_options' => in_array('theme_options', $wanted, true),
            'customizer'    => in_array('customizer', $wanted, true),
            'fonts'         => in_array('fonts', $wanted, true),
        ];
    }

    /**
     * @param  array<string,mixed> $content getExportableContent() output.
     * @return list<int>
     */
    private function allPostIds(array $content): array
    {
        $ids = [];
        foreach ((array) ($content['types'] ?? []) as $type) {
            foreach ((array) ($type['items'] ?? []) as $item) {
                $ids[] = (int) $item['id'];
            }
        }

        return $ids;
    }

    /**
     * @return array{settings:bool,widgets:bool,theme_options:bool,customizer:bool,menus:bool,templates:bool,fonts:bool}
     */
    private function blocks(string $value): array
    {
        $all  = ['settings', 'widgets', 'theme_options', 'customizer', 'menus', 'templates', 'fonts'];
        $list = $value === 'all' ? $all : ($value === 'none' ? [] : $this->csv($value));

        return [
            'settings'      => in_array('settings', $list, true),
            'widgets'       => in_array('widgets', $list, true),
            'theme_options' => in_array('theme_options', $list, true),
            'customizer'    => in_array('customizer', $list, true),
            'menus'         => in_array('menus', $list, true),
            'templates'     => in_array('templates', $list, true),
            'fonts'         => in_array('fonts', $list, true),
        ];
    }

    /** @return list<string> */
    private function csv(string $value): array
    {
        if (trim($value) === '') {
            return [];
        }

        return array_values(array_filter(array_map('trim', explode(',', $value))));
    }
}
