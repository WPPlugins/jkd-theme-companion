<?php

declare(strict_types=1);

namespace JkdToolkit\Abilities;

use JkdToolkit\Demo\AdHocPack;
use JkdToolkit\Demo\DemoImportService;
use JkdToolkit\Demo\Export\ExportService;
use JkdToolkit\Demo\Pack\PackImportService;

/**
 * Demo export and import as core Abilities - the same services the SPA and
 * `wp jkd-toolkit demo` drive.
 *
 * An import is a step machine that must not run in one request: the requirements
 * step activates plugins whose post types only register on the NEXT request. So
 * `demo-import` validates and starts the run, and `demo-import-continue` runs one
 * batch per call until the run is no longer `running` - the same loop the modal
 * walks.
 *
 * `demo-export` writes the pack under uploads with a random name and returns its
 * URL rather than the JSON itself: a demo is megabytes, and the URL is exactly
 * what `demo-import` on another site takes as `pack_url`.
 *
 * MCP exposure is owned by module-mcp's explicit tool list (FrameworkTools).
 */
final class DemoImportAbilities
{
    public function __construct(
        private readonly ExportService $export,
        private readonly PackImportService $packImport,
        private readonly DemoImportService $demoImport,
    ) {}

    public function register(): void
    {
        $admin  = static fn(): bool => current_user_can('edit_theme_options');
        $list   = ['type' => 'array', 'items' => ['type' => 'string']];
        $listOr = ['type' => ['array', 'string'], 'items' => ['type' => 'string']];

        wp_register_ability('jkd-toolkit/demo-catalog', [
            'label'               => __('List demos', 'jkd-toolkit'),
            'description'         => __('Lists the demos and pages this site can import.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => ['type' => 'object', 'properties' => [], 'additionalProperties' => false],
            'output_schema'       => ['type' => 'object'],
            'permission_callback' => $admin,
            'execute_callback'    => fn(): array => $this->demoImport->catalogSummary(),
            'meta'                => ['show_in_rest' => true],
        ]);

        wp_register_ability('jkd-toolkit/demo-exportable', [
            'label'               => __('List what a demo can include', 'jkd-toolkit'),
            'description'         => __('Lists the content, settings, plugins and integrations this site can put in a demo file.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => [
                'type'                 => 'object',
                'properties'           => ['items' => ['type' => 'boolean']],
                'additionalProperties' => false,
            ],
            'output_schema'       => ['type' => 'object'],
            'permission_callback' => $admin,
            'execute_callback'    => fn(array $input = []): array => $this->export->summary(!empty($input['items'])),
            'meta'                => ['show_in_rest' => true],
        ]);

        wp_register_ability('jkd-toolkit/demo-export', [
            'label'               => __('Export a demo', 'jkd-toolkit'),
            'description'         => __('Saves this site as a demo file and returns its link.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => [
                'type'                 => 'object',
                'properties'           => [
                    'type'         => ['type' => 'string', 'enum' => ExportService::TYPES],
                    'post_ids'     => ['type' => 'array', 'items' => ['type' => 'integer']],
                    'post_types'   => $list,
                    'media'        => ['type' => 'string', 'enum' => ExportService::MEDIA_MODES],
                    'blocks'       => $listOr,
                    'plugins'      => $listOr,
                    'integrations' => $listOr,
                ],
                'additionalProperties' => false,
            ],
            'output_schema'       => ['type' => 'object'],
            'permission_callback' => $admin,
            'execute_callback'    => fn(array $input = []): array => $this->exportPack($input),
            'meta'                => ['show_in_rest' => true],
        ]);

        wp_register_ability('jkd-toolkit/demo-import', [
            'label'               => __('Import a demo', 'jkd-toolkit'),
            'description'         => __('Starts a demo import. It can install plugins and replace pages that have the same name.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => [
                'type'                 => 'object',
                'properties'           => [
                    'slug'              => ['type' => 'string'],
                    'type'              => ['type' => 'string', 'enum' => ['demos', 'pages']],
                    'pack_url'          => ['type' => 'string', 'format' => 'uri'],
                    'groups'            => $list,
                    'strategy'          => ['type' => 'string', 'enum' => ['overwrite', 'duplicate']],
                    'skip_requirements' => ['type' => 'boolean'],
                    'clear_widgets'     => ['type' => 'boolean'],
                    'skip_image_sizes'  => ['type' => 'boolean'],
                    'dry_run'           => ['type' => 'boolean'],
                ],
                'additionalProperties' => false,
            ],
            'output_schema'       => ['type' => 'object'],
            // Installing the pack's plugins is checked by the requirements step itself
            // (install_plugins), so a subsite admin can still import with
            // skip_requirements.
            'permission_callback' => $admin,
            'execute_callback'    => fn(array $input = []): array => $this->startImport($input),
            'meta'                => ['show_in_rest' => true],
        ]);

        wp_register_ability('jkd-toolkit/demo-import-continue', [
            'label'               => __('Continue a demo import', 'jkd-toolkit'),
            'description'         => __('Runs the next part of the demo import in progress. Call it until the status is no longer running.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => ['type' => 'object', 'properties' => [], 'additionalProperties' => false],
            'output_schema'       => ['type' => 'object'],
            'permission_callback' => $admin,
            'execute_callback'    => fn(): array => $this->continueImport(),
            'meta'                => ['show_in_rest' => true],
        ]);

        wp_register_ability('jkd-toolkit/demo-status', [
            'label'               => __('Demo import status', 'jkd-toolkit'),
            'description'         => __('Shows how the last demo import went, with everything that could not be imported.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => ['type' => 'object', 'properties' => [], 'additionalProperties' => false],
            'output_schema'       => ['type' => 'object'],
            'permission_callback' => $admin,
            'execute_callback'    => fn(): array => $this->demoImport->report(),
            'meta'                => ['show_in_rest' => true],
        ]);

        wp_register_ability('jkd-toolkit/demo-rollback', [
            'label'               => __('Undo the last demo import', 'jkd-toolkit'),
            'description'         => __('Removes what the last demo import added and puts back what it replaced.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => ['type' => 'object', 'properties' => [], 'additionalProperties' => false],
            'output_schema'       => ['type' => 'object'],
            'permission_callback' => $admin,
            'execute_callback'    => function (): array|\WP_Error {
                try {
                    return ['undone' => (array) ($this->demoImport->rollback()['undone'] ?? [])];
                } catch (\RuntimeException $e) {
                    return new \WP_Error('import_running', $e->getMessage());
                }
            },
            'meta'                => ['show_in_rest' => true],
        ]);
    }

    /**
     * @param  array<string,mixed> $input
     * @return array<string,mixed>
     */
    private function exportPack(array $input): array
    {
        try {
            $pack = $this->export->buildFromOptions($input);
        } catch (\InvalidArgumentException | \RuntimeException $e) {
            return ['error' => $e->getMessage()];
        }

        $dir = AdHocPack::dir('exports');
        // The name is the only thing keeping the file private, so it is unguessable.
        $name = sanitize_file_name(basename($pack['filename'], '.json')) . '-' . bin2hex(random_bytes(16)) . '.json';

        // A pack is for handing to another site right away, not for keeping: older
        // ones are removed so repeated exports do not fill the uploads folder.
        foreach (glob($dir . '/*.json') ?: [] as $old) {
            if (filemtime($old) < time() - DAY_IN_SECONDS) {
                wp_delete_file($old);
            }
        }

        if (!wp_mkdir_p($dir) || !\JkdToolkit\Support\Filesystem::write($dir . '/' . $name, $pack['json'])) {
            return ['error' => 'Could not write the demo file to the uploads folder.'];
        }
        if (!file_exists($dir . '/index.php')) {
            \JkdToolkit\Support\Filesystem::write($dir . '/index.php', "<?php\n// Silence is golden.\n");
        }

        return [
            'url'     => trailingslashit((string) wp_upload_dir()['baseurl']) . AdHocPack::FOLDER . '/exports/' . $name,
            'type'    => $pack['type'],
            'counts'  => $pack['counts'],
            'bytes'   => strlen($pack['json']),
            'dropped' => $pack['dropped'],
        ];
    }

    /**
     * @param  array<string,mixed> $input
     * @return array<string,mixed>
     */
    private function startImport(array $input): array
    {
        $slug = (string) ($input['slug'] ?? '');
        $url  = (string) ($input['pack_url'] ?? '');
        if (($slug === '') === ($url === '')) {
            return ['error' => 'Pass either slug (from demo-catalog) or pack_url.'];
        }
        $type = $url !== '' ? 'demos' : (string) ($input['type'] ?? 'demos');
        if ($url !== '') {
            if (!wp_http_validate_url($url)) {
                return ['error' => 'pack_url is not a URL this site may fetch.'];
            }
            $slug = AdHocPack::register($url);
        }

        $analyzed = $this->packImport->analyze($slug, $type);
        if (isset($analyzed['error'])) {
            return ['error' => (string) $analyzed['error']];
        }

        $groups    = (array) ($analyzed['groups'] ?? []);
        $available = array_map(static fn(array $g): string => (string) $g['id'], $groups);
        $wanted    = isset($input['groups']) ? array_map('strval', (array) $input['groups']) : $available;
        $unknown   = array_diff($wanted, $available);
        if ($unknown !== []) {
            return ['error' => 'Unknown group: ' . implode(', ', $unknown) . '. This pack has: ' . implode(', ', $available) . '.'];
        }

        $selection = PackImportService::selection($groups, $wanted);
        if (!empty($input['dry_run'])) {
            return [
                'groups'    => $groups,
                'selected'  => array_values($wanted),
                'conflicts' => (int) ($this->packImport->findConflicts($slug, $type, $selection)['count'] ?? 0),
                'preflight' => $analyzed['preflight'] ?? [],
            ];
        }

        $selection['strategy']      = (string) ($input['strategy'] ?? 'overwrite');
        $selection['requirements']  = empty($input['skip_requirements']);
        $selection['clear_widgets'] = !empty($input['clear_widgets']);
        $selection['thumbnails']    = empty($input['skip_image_sizes']);

        $result = $this->packImport->processBatch($slug, $type, 'init', $selection);
        if (($result['status'] ?? '') === 'failed') {
            return ['error' => implode(' ', array_map('strval', (array) ($result['errors'] ?? ['The import could not start.'])))];
        }

        return $this->progress() + ['next' => 'Call jkd-toolkit/demo-import-continue until status is no longer "running".'];
    }

    /** @return array<string,mixed> */
    private function continueImport(): array
    {
        $step = $this->packImport->nextStep();
        if ($step === null) {
            return $this->demoImport->report();
        }

        $result = $this->packImport->processBatch('', '', $step, []);

        return ($result['status'] ?? '') === 'running' ? $this->progress() : $this->demoImport->report();
    }

    /**
     * While a run is going: where it is, without the full lists every call.
     *
     * @return array<string,mixed>
     */
    private function progress(): array
    {
        $report = $this->demoImport->report();

        return [
            'status'   => $report['status'],
            'step'     => $report['step'],
            'done'     => $report['done'],
            'total'    => $report['total'],
            'errors'   => count($report['errors']),
            'warnings' => count($report['warnings']),
        ];
    }
}
