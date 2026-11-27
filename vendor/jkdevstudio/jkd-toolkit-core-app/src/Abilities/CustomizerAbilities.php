<?php

declare(strict_types=1);

namespace JkdToolkit\Abilities;

use JkdToolkit\Services\CustomizerService;

/**
 * Registers Customizer read + write operations as core Abilities. Thin adapters
 * over {@see CustomizerService} - the same reads/writes the WP-CLI command uses.
 * The write goes through `CustomizerService::write()` in strict mode: every value
 * runs through the SAME per-type pipeline a live Customizer save runs, and one
 * invalid or unknown field saves nothing. MCP exposure is owned by
 * module-mcp's explicit tool list (FrameworkTools).
 */
final class CustomizerAbilities
{
    public function __construct(private readonly CustomizerService $service) {}

    public function register(): void
    {
        wp_register_ability('jkd-toolkit/customizer-get', [
            'label'               => __('Get customizer settings', 'jkd-toolkit'),
            'description'         => __('Get the Customizer styling controls and their current values.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => ['type' => 'object', 'properties' => (object) [], 'additionalProperties' => false],
            'output_schema'       => [
                'type'       => 'object',
                'properties' => ['schema' => ['type' => 'object'], 'values' => ['type' => 'object']],
            ],
            'permission_callback' => static fn(): bool => current_user_can('edit_theme_options'),
            'execute_callback'    => fn(array $input = []): array => [
                'schema' => $this->service->fields(),
                'values' => $this->service->exportValues(),
            ],
            'meta'                => ['show_in_rest' => true],
        ]);

        wp_register_ability('jkd-toolkit/customizer-save', [
            'label'               => __('Save customizer settings', 'jkd-toolkit'),
            'description'         => __('Save styling changes, like colors and fonts, to the Customizer.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => [
                'type'                 => 'object',
                'properties'           => ['values' => ['type' => 'object']],
                'required'             => ['values'],
                'additionalProperties' => false,
            ],
            'output_schema'       => [
                'type'       => 'object',
                'properties' => [
                    'saved'  => ['type' => 'object', 'description' => 'Stored values, keyed by control id.'],
                    'errors' => ['type' => 'object', 'description' => 'Why a field was refused, keyed by control id. Nothing is saved when this is not empty.'],
                    'report' => ['type' => 'object', 'description' => 'Per-field outcome: ok, normalized, rejected or unknown.'],
                ],
            ],
            'permission_callback' => static fn(): bool => current_user_can('edit_theme_options'),
            'execute_callback'    => fn(array $input): array => $this->save(is_array($input['values'] ?? null) ? $input['values'] : []),
            'meta'                => ['show_in_rest' => true],
        ]);
    }

    /**
     * @param array<string,mixed> $values
     * @return array{saved: object, errors: object, report: array<string,mixed>}
     */
    private function save(array $values): array
    {
        $report = $this->service->write($values);
        $saved  = $report->written ? array_intersect_key($this->service->exportValues(), $report->values()) : [];

        // Objects even when empty: the output schema says object, and PHP encodes
        // an empty array as `[]`, which a strict client rejects.
        return ['saved' => (object) $saved, 'errors' => (object) $report->errors(), 'report' => $report->toArray()];
    }
}
