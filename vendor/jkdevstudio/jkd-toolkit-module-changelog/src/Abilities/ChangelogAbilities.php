<?php

declare(strict_types=1);

namespace JkdToolkit\Abilities;

use JkdToolkit\Modules\Changelog\ChangelogService;

/**
 * Registers the read-only changelog-get operation as a core Ability. Thin adapter
 * over {@see ChangelogService::releases()} (the product's release feed from Hub,
 * cached). MCP exposure is owned by module-mcp's FrameworkTools list.
 */
final class ChangelogAbilities
{
    public function __construct(private readonly ChangelogService $service) {}

    public function register(): void
    {
        wp_register_ability('jkd-toolkit/changelog-get', [
            'label'               => __('Get changelog', 'jkd-toolkit'),
            'description'         => __('Returns the product release feed (changelog entries).', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => ['type' => 'object', 'properties' => (object) [], 'additionalProperties' => false],
            'output_schema'       => ['type' => 'object', 'properties' => ['releases' => ['type' => 'array']]],
            'permission_callback' => static fn(): bool => current_user_can('edit_theme_options'),
            'execute_callback'    => fn(array $input = []): array => ['releases' => $this->service->releases()],
            'meta'                => ['show_in_rest' => true],
        ]);
    }
}
