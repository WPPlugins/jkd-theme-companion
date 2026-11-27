<?php

declare(strict_types=1);

namespace JkdToolkit\Abilities;

use JkdToolkit\Services\NotificationsService;

/**
 * Registers the notifications operations as core Abilities: read the inbox, mark
 * entries read, dismiss a banner. Thin adapters over {@see NotificationsService}
 * for the CURRENT user - the local `\JkdToolkit\Notices::push()` inbox is
 * per-user and there is no cross-user form of any of this.
 *
 * MCP exposure is owned by module-mcp's FrameworkTools list.
 */
final class NotificationsAbilities
{
    public function __construct(private readonly NotificationsService $service) {}

    public function register(): void
    {
        wp_register_ability('jkd-toolkit/notifications-get', [
            'label'               => __('Get notifications', 'jkd-toolkit'),
            'description'         => __('Returns the current user\'s notification inbox and unread count.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => ['type' => 'object', 'properties' => (object) [], 'additionalProperties' => false],
            'output_schema'       => [
                'type'       => 'object',
                'properties' => [
                    'notifications' => ['type' => 'array'],
                    'unread'        => ['type' => 'integer'],
                ],
            ],
            'permission_callback' => static fn(): bool => current_user_can('edit_theme_options'),
            'execute_callback'    => fn(array $input = []): array => $this->read(),
            'meta'                => ['show_in_rest' => true],
        ]);

        wp_register_ability('jkd-toolkit/notifications-read', [
            'label'               => __('Mark notifications as read', 'jkd-toolkit'),
            'description'         => __('Marks the given notifications as read, or all of them when no ids are given.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => [
                'type'       => 'object',
                'properties' => [
                    'ids' => ['type' => 'array', 'items' => ['type' => 'string']],
                ],
                'additionalProperties' => false,
            ],
            'output_schema'       => [
                'type'       => 'object',
                'properties' => ['unread' => ['type' => 'integer']],
            ],
            'permission_callback' => static fn(): bool => current_user_can('edit_theme_options'),
            'execute_callback'    => fn(array $input = []): array => $this->markRead(
                is_array($input['ids'] ?? null) ? $input['ids'] : null,
            ),
            'meta'                => ['show_in_rest' => true],
        ]);

        wp_register_ability('jkd-toolkit/notifications-dismiss', [
            'label'               => __('Dismiss a notification', 'jkd-toolkit'),
            'description'         => __('Hides one notification banner for the current user.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => [
                'type'                 => 'object',
                'properties'           => ['id' => ['type' => 'string']],
                'required'             => ['id'],
                'additionalProperties' => false,
            ],
            'output_schema'       => [
                'type'       => 'object',
                'properties' => ['dismissed' => ['type' => 'boolean'], 'unread' => ['type' => 'integer']],
            ],
            'permission_callback' => static fn(): bool => current_user_can('edit_theme_options'),
            'execute_callback'    => fn(array $input): array => $this->dismiss((string) ($input['id'] ?? '')),
            'meta'                => ['show_in_rest' => true],
        ]);
    }

    /**
     * Read state is per-user, so this only ever touches the caller's own inbox -
     * there is no cross-user form of it and none is wanted.
     *
     * @param  array<int,mixed>|null $ids Null or empty marks everything read.
     * @return array{unread: int}
     */
    private function markRead(?array $ids): array
    {
        $userId = $this->userId();

        $clean = array_values(array_filter(array_map('strval', $ids ?? [])));
        if ($clean === []) {
            $this->service->markAllRead($userId);
        } else {
            $this->service->markRead($userId, $clean);
        }

        return ['unread' => $this->service->unreadCount($userId)];
    }

    /**
     * @return array{dismissed: bool, unread: int}
     */
    private function dismiss(string $id): array
    {
        $userId = $this->userId();
        $id     = trim($id);

        if ($id !== '') {
            $this->service->dismissBanner($userId, $id);
        }

        return ['dismissed' => $id !== '', 'unread' => $this->service->unreadCount($userId)];
    }

    private function userId(): int
    {
        return function_exists('get_current_user_id') ? (int) get_current_user_id() : 0;
    }

    /**
     * @return array{notifications: array<int,mixed>, unread: int}
     */
    private function read(): array
    {
        $userId = $this->userId();

        return [
            'notifications' => $this->service->all($userId),
            'unread'        => $this->service->unreadCount($userId),
        ];
    }
}
