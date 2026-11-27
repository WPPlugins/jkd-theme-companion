<?php

declare(strict_types=1);

namespace JkdToolkit\Abilities;

use JkdToolkit\Modules\Announcements\AnnouncementsService;

/**
 * Registers the read-only announcements-get operation as a core Ability. Thin
 * adapter over {@see AnnouncementsService::items()} (the "What's New" feed from
 * Hub, cached). MCP exposure is owned by module-mcp's FrameworkTools list.
 */
final class AnnouncementsAbilities
{
    public function __construct(private readonly AnnouncementsService $service) {}

    public function register(): void
    {
        wp_register_ability('jkd-toolkit/announcements-get', [
            'label'               => __('Get announcements', 'jkd-toolkit'),
            'description'         => __('Returns the What\'s New announcements feed.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => ['type' => 'object', 'properties' => (object) [], 'additionalProperties' => false],
            'output_schema'       => ['type' => 'object', 'properties' => ['announcements' => ['type' => 'array']]],
            'permission_callback' => static fn(): bool => current_user_can('edit_theme_options'),
            'execute_callback'    => fn(array $input = []): array => ['announcements' => $this->service->items()],
            'meta'                => ['show_in_rest' => true],
        ]);
    }
}
