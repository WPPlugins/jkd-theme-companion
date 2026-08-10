<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\AI;

use JkdToolkit\Services\InfoService;

/**
 * Registers the `jkd-toolkit/get-status` core Ability (WordPress Abilities API).
 *
 * The ability is a thin adapter over the existing {@see InfoService::get()} -
 * one declaration that the Abilities API exposes over REST
 * (`wp-abilities/v1/abilities/jkd-toolkit/get-status/run`) and that module-ai's MCP
 * server re-exposes as a tool via its explicit ability list. Read-only, admin-gated.
 *
 * Registration is driven from bootstrap.php via the core AbilityRegistry, which
 * owns the shared `jkd-toolkit` category and fires this on `wp_abilities_api_init`.
 */
final class StatusAbility
{
    public function __construct(private readonly InfoService $info) {}

    public function registerAbility(): void
    {
        wp_register_ability('jkd-toolkit/get-status', [
            'label'               => __('Get site status', 'jkd-toolkit'),
            'description'         => __('Reports this site\'s setup and which features are available.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => [
                'type'                 => 'object',
                'properties'           => [],
                'additionalProperties' => false,
            ],
            'output_schema'       => [
                'type'       => 'object',
                'properties' => [
                    'blocks' => ['type' => 'array'],
                ],
            ],
            'permission_callback' => static fn(): bool => current_user_can('manage_options'),
            'execute_callback'    => fn(array $input = []): array => $this->info->get(),
            'meta'                => ['show_in_rest' => true],
        ]);
    }
}
