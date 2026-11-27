<?php

declare(strict_types=1);

namespace JkdToolkit\Abilities;

use JkdToolkit\Services\BackupService;

/**
 * Registers the backup operations as core Abilities. Thin adapters over
 * {@see BackupService}. When no `sections` are given, export covers every
 * available section and import applies every section the payload carries.
 *
 * Import goes through `validateImport()` first and refuses anything that is not
 * a backup of THIS theme - the payload replaces stored settings wholesale, and a
 * mismatched one would quietly overwrite a site with another theme's values.
 * That is also why it carries a warning in the MCP card and starts turned off.
 *
 * MCP exposure is owned by module-mcp's FrameworkTools list.
 */
final class BackupAbilities
{
    public function __construct(private readonly BackupService $service) {}

    public function register(): void
    {
        wp_register_ability('jkd-toolkit/backup-export', [
            'label'               => __('Export backup data', 'jkd-toolkit'),
            'description'         => __('Exports the requested backup sections (all by default).', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => [
                'type'                 => 'object',
                'properties'           => ['sections' => ['type' => 'array', 'items' => ['type' => 'string']]],
                'additionalProperties' => false,
            ],
            'output_schema'       => ['type' => 'object', 'properties' => ['export' => ['type' => 'object']]],
            'permission_callback' => static fn(): bool => current_user_can('edit_theme_options'),
            'execute_callback'    => fn(array $input = []): array => ['export' => $this->export($input['sections'] ?? null)],
            'meta'                => ['show_in_rest' => true],
        ]);

        wp_register_ability('jkd-toolkit/backup-import', [
            'label'               => __('Restore backup data', 'jkd-toolkit'),
            'description'         => __('Restores settings from a backup made for this theme. Replaces what is stored now.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => [
                'type'       => 'object',
                'properties' => [
                    'payload'  => ['type' => 'object'],
                    'sections' => ['type' => 'array', 'items' => ['type' => 'string']],
                ],
                'required'             => ['payload'],
                'additionalProperties' => false,
            ],
            'output_schema'       => [
                'type'       => 'object',
                'properties' => [
                    'imported'         => ['type' => 'boolean'],
                    'sections_applied' => ['type' => 'array'],
                    'counts'           => ['type' => 'object'],
                    'warnings'         => ['type' => 'array'],
                    'error'            => ['type' => 'string'],
                ],
            ],
            // Same as POST /backup/import: a restore overwrites site settings.
            'permission_callback' => static fn(): bool => current_user_can('manage_options'),
            'execute_callback'    => fn(array $input): array => $this->import(
                is_array($input['payload'] ?? null) ? $input['payload'] : [],
                $input['sections'] ?? null,
            ),
            'meta'                => ['show_in_rest' => true],
        ]);
    }

    /**
     * @param  array<string,mixed>   $payload
     * @param  array<int,string>|null $sections
     * @return array{imported: bool, sections_applied: array<int,string>, counts: array<string,int>, warnings: array<int,string>, error: string}
     */
    private function import(array $payload, ?array $sections): array
    {
        $check = $this->service->validateImport($payload);
        if (!$check->accepted) {
            return [
                'imported'         => false,
                'sections_applied' => [],
                'counts'           => [],
                'warnings'         => [],
                'error'            => $check->errorMessage,
            ];
        }

        // No sections named means every section the payload actually carries -
        // not every section the site supports, which would ask the importer for
        // data that is not there.
        if (!is_array($sections) || $sections === []) {
            $sections = array_values(array_filter(
                $this->service->availableSections(),
                static fn(string $s): bool => isset($payload[$s]),
            ));
        }

        $result = $this->service->import($payload, BackupService::licensed(array_values(array_map('strval', $sections)), self::licenseActive()));

        return [
            'imported'         => true,
            'sections_applied' => $result['sections_applied'] ?? [],
            'counts'           => $result['counts'] ?? [],
            'warnings'         => $check->warnings,
            'error'            => '',
        ];
    }

    /**
     * @param array<int,string>|null $sections
     * @return array<string,mixed>
     */
    private function export(?array $sections): array
    {
        if (!is_array($sections) || $sections === []) {
            $sections = $this->service->availableSections();
        }
        return $this->service->export(BackupService::licensed(array_values(array_map('strval', $sections)), self::licenseActive()));
    }

    private static function licenseActive(): bool
    {
        return class_exists(\JkdToolkit\License::class) && \JkdToolkit\License::isActive();
    }
}
