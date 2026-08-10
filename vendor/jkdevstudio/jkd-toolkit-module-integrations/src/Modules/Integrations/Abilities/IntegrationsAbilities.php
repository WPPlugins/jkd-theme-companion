<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Integrations\Abilities;

use JkdToolkit\Modules\Integrations\IntegrationsModule;

/**
 * Registers integrations operations as core Abilities. Thin adapters over
 * {@see IntegrationsModule}: list/toggle (read + flip), install (installWpOrg)
 * and remove (deactivate + delete_plugins). Install/remove carry the extra
 * install_plugins / delete_plugins capability checks. MCP exposure is owned by
 * module-ai's explicit ability list.
 */
final class IntegrationsAbilities
{
    public function __construct(private readonly IntegrationsModule $module) {}

    public function register(): void
    {
        wp_register_ability('jkd-toolkit/integrations-list', [
            'label'               => __('List integrations', 'jkd-toolkit'),
            'description'         => __('Returns all registered integrations and their toggle state.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => ['type' => 'object', 'properties' => (object) [], 'additionalProperties' => false],
            'output_schema'       => ['type' => 'object', 'properties' => ['integrations' => ['type' => 'array']]],
            'permission_callback' => static fn(): bool => current_user_can('manage_options'),
            'execute_callback'    => fn(array $input = []): array => ['integrations' => $this->module->getStatus()],
            'meta'                => ['show_in_rest' => true],
        ]);

        wp_register_ability('jkd-toolkit/integrations-toggle', [
            'label'               => __('Toggle an integration', 'jkd-toolkit'),
            'description'         => __('Enables or disables a built-in integration by slug.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => [
                'type'                 => 'object',
                'properties'           => [
                    'slug'    => ['type' => 'string'],
                    'enabled' => ['type' => 'boolean'],
                ],
                'required'             => ['slug', 'enabled'],
                'additionalProperties' => false,
            ],
            'output_schema'       => ['type' => 'object', 'properties' => ['integration' => ['type' => ['object', 'null']]]],
            'permission_callback' => static fn(): bool => current_user_can('manage_options'),
            'execute_callback'    => fn(array $input): array => [
                'integration' => $this->module->toggle((string) ($input['slug'] ?? ''), (bool) ($input['enabled'] ?? false)),
            ],
            'meta'                => ['show_in_rest' => true],
        ]);

        wp_register_ability('jkd-toolkit/integrations-install', [
            'label'               => __('Install an integration', 'jkd-toolkit'),
            'description'         => __('Installs and activates a wp.org-hosted integration plugin by slug.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => [
                'type'                 => 'object',
                'properties'           => ['slug' => ['type' => 'string']],
                'required'             => ['slug'],
                'additionalProperties' => false,
            ],
            'output_schema'       => [
                'type'       => 'object',
                'properties' => [
                    'success'     => ['type' => 'boolean'],
                    'plugin_file' => ['type' => ['string', 'null']],
                    'error'       => ['type' => ['string', 'null']],
                ],
            ],
            // Installing plugin files needs install_plugins on top of manage_options
            // (mirrors the base install REST route).
            'permission_callback' => static fn(): bool => current_user_can('install_plugins'),
            'execute_callback'    => fn(array $input): array => $this->module->installWpOrg((string) ($input['slug'] ?? '')),
            'meta'                => ['show_in_rest' => true],
        ]);

        wp_register_ability('jkd-toolkit/integrations-remove', [
            'label'               => __('Remove an integration', 'jkd-toolkit'),
            'description'         => __('Deactivates and deletes an integration plugin by slug. Destructive.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => [
                'type'                 => 'object',
                'properties'           => ['slug' => ['type' => 'string']],
                'required'             => ['slug'],
                'additionalProperties' => false,
            ],
            'output_schema'       => [
                'type'       => 'object',
                'properties' => [
                    'removed' => ['type' => 'boolean'],
                    'error'   => ['type' => ['string', 'null']],
                ],
            ],
            // Deleting plugin files needs delete_plugins on top of manage_options.
            'permission_callback' => static fn(): bool => current_user_can('delete_plugins'),
            'execute_callback'    => fn(array $input): array => $this->remove((string) ($input['slug'] ?? '')),
            'meta'                => ['show_in_rest' => true],
        ]);
    }

    /**
     * @return array{removed: bool, error: ?string}
     */
    private function remove(string $slug): array
    {
        $error = $this->module->remove($slug);
        return ['removed' => $error === null, 'error' => $error];
    }
}
