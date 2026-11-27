<?php

declare(strict_types=1);

namespace JkdToolkit\Abilities;

use JkdToolkit\Modules\FontsLibrary\FontLibraryService;

/**
 * Registers Fonts Library operations as core Abilities. Thin adapters over
 * {@see FontLibraryService}: list (read), add (install a family into the
 * library) and remove (delete a family - destructive). MCP exposure is owned by
 * module-mcp's explicit ability list (FrameworkTools).
 */
final class FontsAbilities
{
    public function __construct(private readonly FontLibraryService $service) {}

    public function register(): void
    {
        wp_register_ability('jkd-toolkit/fonts-list', [
            'label'               => __('List fonts', 'jkd-toolkit'),
            'description'         => __('Returns the font families registered in the library.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => ['type' => 'object', 'properties' => (object) [], 'additionalProperties' => false],
            'output_schema'       => ['type' => 'object', 'properties' => ['fonts' => ['type' => 'array']]],
            'permission_callback' => static fn(): bool => current_user_can('edit_theme_options'),
            'execute_callback'    => fn(array $input = []): array => ['fonts' => $this->service->listDetailed()],
            'meta'                => ['show_in_rest' => true],
        ]);

        wp_register_ability('jkd-toolkit/fonts-add', [
            'label'               => __('Add a font', 'jkd-toolkit'),
            'description'         => __('Installs a font family into the library by slug. Variants, subsets and the variable file are optional.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => [
                'type'                 => 'object',
                'properties'           => [
                    'slug'     => ['type' => 'string'],
                    'variants' => ['type' => 'array', 'items' => ['type' => 'string']],
                    'subsets'  => ['type' => 'array', 'items' => ['type' => 'string']],
                    'variable' => ['type' => 'boolean'],
                ],
                'required'             => ['slug'],
                'additionalProperties' => false,
            ],
            'output_schema'       => ['type' => 'object', 'properties' => ['font' => ['type' => 'object']]],
            'permission_callback' => static fn(): bool => current_user_can('edit_theme_options'),
            'execute_callback'    => fn(array $input): array => $this->add($input),
            'meta'                => ['show_in_rest' => true],
        ]);

        wp_register_ability('jkd-toolkit/fonts-remove', [
            'label'               => __('Remove a font', 'jkd-toolkit'),
            'description'         => __('Deletes a font family from the library by slug. Destructive.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => [
                'type'                 => 'object',
                'properties'           => ['slug' => ['type' => 'string']],
                'required'             => ['slug'],
                'additionalProperties' => false,
            ],
            'output_schema'       => ['type' => 'object', 'properties' => ['removed' => ['type' => 'boolean']]],
            'permission_callback' => static fn(): bool => current_user_can('edit_theme_options'),
            'execute_callback'    => fn(array $input): array => $this->remove((string) ($input['slug'] ?? '')),
            'meta'                => ['show_in_rest' => true],
        ]);
    }

    /**
     * @param array<string,mixed> $input
     * @return array{font: array<string,mixed>}
     */
    private function add(array $input): array
    {
        $slug     = (string) ($input['slug'] ?? '');
        $variants = array_values(array_map('strval', (array) ($input['variants'] ?? [])));
        $subsets  = array_values(array_map('strval', (array) ($input['subsets'] ?? [])));

        return ['font' => $this->service->add($slug, $variants, $subsets, !empty($input['variable']))->toArray()];
    }

    /**
     * @return array{removed: bool}
     */
    private function remove(string $slug): array
    {
        $this->service->remove($slug);

        return ['removed' => true];
    }
}
