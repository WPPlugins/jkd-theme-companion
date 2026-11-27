<?php
/**
 * module-notifications bootstrap.
 *
 * Binds:
 *   - NotificationsModule              (container marker -> AvailableModulesRegistry slug `notifications`)
 *   - NotificationsService             (site-level store + dedupe + per-user read/dismiss)
 *   - NotificationsManagerInterface    (push side - what the \JkdToolkit\Notices::push() helper resolves)
 *   - NotificationsRestController      (GET /notifications, POST read|read-all|dismiss)
 *
 * Stores data (the `jkd_toolkit_notifications` option + per-user meta), so it also
 * registers an uninstall cleanup callback.
 */

declare(strict_types=1);

if (!defined('ABSPATH')) {
    return;
}
if (!\JkdToolkit\Bootstrap::beginModule('notifications')) {
    return;
}

add_action(
    'jkd-toolkit/register_modules',
    /**
     * @param \JkdToolkit\Core\ModuleManager $manager
     * @param \JkdToolkit\Core\Container     $container
     */
    static function ($manager, $container): void {
        $licenseGateOrNull = static fn() => $container->has(\JkdToolkit\Support\Contracts\LicenseGateInterface::class)
            ? $container->make(\JkdToolkit\Support\Contracts\LicenseGateInterface::class)
            : null;

        // Container marker - presence registers the `notifications` slug
        // (sidebar nav + unread badge).
        $container->singleton(
            \JkdToolkit\Modules\Notifications\NotificationsModule::class,
            static fn() => new \JkdToolkit\Modules\Notifications\NotificationsModule()
        );

        $container->singleton(
            \JkdToolkit\Services\NotificationsService::class,
            static fn() => new \JkdToolkit\Services\NotificationsService()
        );

        // Bind the push contract to the same instance, so the
        // \JkdToolkit\Notices::push() helper resolves the manager without
        // referencing this module's concrete class.
        $container->singleton(
            \JkdToolkit\Support\Contracts\NotificationsManagerInterface::class,
            static fn() => $container->make(\JkdToolkit\Services\NotificationsService::class)
        );

        // WP-CLI: wp jkd-toolkit notifications list|read|dismiss.
        $container->make(\JkdToolkit\Cli\CliRegistry::class)->add(
            static function () use ($container): void {
                \WP_CLI::add_command(
                    'jkd-toolkit notifications',
                    new \JkdToolkit\Cli\NotificationsCli(
                        $container->make(\JkdToolkit\Services\NotificationsService::class)
                    )
                );
            }
        );

        // --- Abilities API: notifications-get / -read / -dismiss ----------
        $container->make(\JkdToolkit\Api\AbilityRegistry::class)->add(
            static function () use ($container): void {
                (new \JkdToolkit\Abilities\NotificationsAbilities(
                    $container->make(\JkdToolkit\Services\NotificationsService::class)
                ))->register();
            }
        );

        $container->singleton(
            \JkdToolkit\Services\Rest\NotificationsRestController::class,
            static fn() => new \JkdToolkit\Services\Rest\NotificationsRestController(
                $container->make(\JkdToolkit\Services\NotificationsService::class),
                $licenseGateOrNull(),
            )
        );

        // Native WP menu bubble: the unread count on the toolkit's top-level
        // menu item, so a new notification is visible from anywhere in wp-admin
        // and not only once the SPA is open. Counted per user (read state is
        // user meta) and only for someone who can actually open the page.
        add_filter(
            'jkd-toolkit/admin/menu_bubble_count',
            static function (int $count) use ($container): int {
                if (!is_user_logged_in() || !current_user_can('edit_theme_options')) {
                    return $count;
                }

                return $count + $container
                    ->make(\JkdToolkit\Services\NotificationsService::class)
                    ->unreadCount(get_current_user_id());
            }
        );

        $container->make(\JkdToolkit\Api\RestRouteRegistry::class)->add(
            static function (string $ns) use ($container): void {
                $ctrl = $container->make(\JkdToolkit\Services\Rest\NotificationsRestController::class);

                register_rest_route($ns, '/notifications', [
                    'methods'             => 'GET',
                    'callback'            => [$ctrl, 'get'],
                    'permission_callback' => [$ctrl, 'checkNonce'],
                ]);

                register_rest_route($ns, '/notifications/read', [
                    'methods'             => 'POST',
                    'callback'            => [$ctrl, 'read'],
                    'permission_callback' => [$ctrl, 'checkNonce'],
                ]);

                register_rest_route($ns, '/notifications/read-all', [
                    'methods'             => 'POST',
                    'callback'            => [$ctrl, 'readAll'],
                    'permission_callback' => [$ctrl, 'checkNonce'],
                ]);

                register_rest_route($ns, '/notifications/dismiss', [
                    'methods'             => 'POST',
                    'callback'            => [$ctrl, 'dismiss'],
                    'permission_callback' => [$ctrl, 'checkNonce'],
                ]);
            }
        );
    },
    10,
    2,
);

// Uninstall: drop the site-level history option plus the per-user read /
// banner-dismissed meta for every user.
add_action(
    'jkd-toolkit/register_uninstall',
    static function (\JkdToolkit\Core\UninstallRegistry $registry): void {
        $registry->add('notifications', static function (): void {
            delete_option('jkd_toolkit_notifications');

            if (function_exists('delete_metadata')) {
                delete_metadata('user', 0, 'jkd_toolkit_notifications_read', '', true);
                delete_metadata('user', 0, 'jkd_toolkit_notifications_dismissed', '', true);
            }
        });
    },
    10,
    2,
);
