<?php
/**
 * module-announcements bootstrap.
 *
 * Binds:
 *   - AnnouncementsModule          (container marker -> AvailableModulesRegistry slug `announcements`)
 *   - AnnouncementsService         (public Hub news feed fetch + transient cache)
 *   - AnnouncementsRestController  (GET /announcements, POST /announcements/refresh)
 *
 * Reads the public Hub news feed; registers an uninstall callback for its transient.
 */

declare(strict_types=1);

if (!defined('ABSPATH')) {
    return;
}
if (!\JkdToolkit\Bootstrap::beginModule('announcements')) {
    return;
}

add_action(
    'jkd-toolkit/register_modules',
    /**
     * @param \JkdToolkit\Core\ModuleManager $manager
     * @param \JkdToolkit\Core\Container     $container
     */
    static function ($manager, $container): void {
        // Container marker - presence drives the `announcements` slug in
        // AvailableModulesRegistry (the sidebar What's New launcher gates on it).
        $container->singleton(
            \JkdToolkit\Modules\Announcements\AnnouncementsModule::class,
            static fn() => new \JkdToolkit\Modules\Announcements\AnnouncementsModule()
        );

        $container->singleton(
            \JkdToolkit\Modules\Announcements\AnnouncementsService::class,
            static fn() => new \JkdToolkit\Modules\Announcements\AnnouncementsService()
        );

        $container->singleton(
            \JkdToolkit\Modules\Announcements\Rest\AnnouncementsRestController::class,
            static fn() => new \JkdToolkit\Modules\Announcements\Rest\AnnouncementsRestController(
                $container->make(\JkdToolkit\Modules\Announcements\AnnouncementsService::class),
            )
        );

        // --- Abilities API: read-only announcements-get --------------------
        // WP-CLI: wp jkd-toolkit announcements get.
        $container->make(\JkdToolkit\Cli\CliRegistry::class)->add(
            static function () use ($container): void {
                \WP_CLI::add_command(
                    'jkd-toolkit announcements',
                    new \JkdToolkit\Cli\AnnouncementsCli(
                        $container->make(\JkdToolkit\Modules\Announcements\AnnouncementsService::class)
                    )
                );
            }
        );

        $container->make(\JkdToolkit\Api\AbilityRegistry::class)->add(
            static function () use ($container): void {
                (new \JkdToolkit\Abilities\AnnouncementsAbilities(
                    $container->make(\JkdToolkit\Modules\Announcements\AnnouncementsService::class)
                ))->register();
            }
        );

        $container->make(\JkdToolkit\Api\RestRouteRegistry::class)->add(
            static function (string $ns) use ($container): void {
                $controller = $container->make(
                    \JkdToolkit\Modules\Announcements\Rest\AnnouncementsRestController::class
                );

                register_rest_route($ns, '/announcements', [
                    'methods'             => 'GET',
                    'callback'            => [$controller, 'get'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);

                register_rest_route($ns, '/announcements/refresh', [
                    'methods'             => 'POST',
                    'callback'            => [$controller, 'refresh'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);
            }
        );

        // Clear + re-sync the public news feed on a manual cache invalidation
        // (Preferences > Advanced > Invalidate caches).
        add_action('jkd-toolkit/caches/invalidate', static function () use ($container): void {
            $container->make(\JkdToolkit\Modules\Announcements\AnnouncementsService::class)->refresh();
        });
    },
    10,
    2,
);

// Clean up the cached feed when the toolkit is uninstalled.
add_action(
    'jkd-toolkit/register_uninstall',
    static function ($registry): void {
        $registry->add('announcements', static function (): void {
            if (function_exists('delete_transient')) {
                delete_transient('jkd_toolkit_announcements');
            }
        });
    },
    10,
    2,
);
