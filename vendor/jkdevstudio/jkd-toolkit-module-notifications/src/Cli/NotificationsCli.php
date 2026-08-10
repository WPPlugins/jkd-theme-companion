<?php

declare(strict_types=1);

namespace JkdToolkit\Cli;

use JkdToolkit\Services\NotificationsService;
use WP_CLI;

/**
 * `wp jkd-toolkit notifications <verb>` - thin adapter over
 * {@see NotificationsService}, the same methods the abilities delegate to.
 *
 * The inbox is per-user, so every verb takes `--user` (WP-CLI's global flag) to
 * decide whose it is. Without one WP-CLI has no current user and the id resolves
 * to 0, which is nobody's inbox - the commands say so rather than silently
 * reporting an empty one.
 */
final class NotificationsCli
{
    public function __construct(private readonly NotificationsService $service) {}

    /**
     * Print the current user's notification inbox as JSON.
     *
     * ## EXAMPLES
     *     wp jkd-toolkit notifications list --user=1
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function list(array $args, array $assoc): void
    {
        $userId = $this->userId();

        WP_CLI::line((string) wp_json_encode([
            'notifications' => $this->service->all($userId),
            'unread'        => $this->service->unreadCount($userId),
        ]));
    }

    /**
     * Mark notifications as read.
     *
     * ## OPTIONS
     *
     * [<ids>...]
     * : Notification ids. Omit to mark everything read.
     *
     * ## EXAMPLES
     *     wp jkd-toolkit notifications read --user=1
     *     wp jkd-toolkit notifications read welcome update-2-1 --user=1
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function read(array $args, array $assoc): void
    {
        $userId = $this->userId();
        $ids    = array_values(array_filter(array_map('strval', $args)));

        if ($ids === []) {
            $this->service->markAllRead($userId);
        } else {
            $this->service->markRead($userId, $ids);
        }

        WP_CLI::success(sprintf('%d unread left.', $this->service->unreadCount($userId)));
    }

    /**
     * Hide one notification banner for this user.
     *
     * ## OPTIONS
     *
     * <id>
     * : The notification id.
     *
     * ## EXAMPLES
     *     wp jkd-toolkit notifications dismiss welcome --user=1
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function dismiss(array $args, array $assoc): void
    {
        $id = trim((string) ($args[0] ?? ''));
        if ($id === '') {
            WP_CLI::error('A notification id is required.');
        }

        $this->service->dismissBanner($this->userId(), $id);
        WP_CLI::success(sprintf('Dismissed %s.', $id));
    }

    private function userId(): int
    {
        $userId = function_exists('get_current_user_id') ? (int) get_current_user_id() : 0;
        if ($userId === 0) {
            WP_CLI::error('This inbox belongs to a user - pass --user=<id|login>.');
        }

        return $userId;
    }
}
