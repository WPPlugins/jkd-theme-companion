<?php
/**
 * module-changelog bootstrap.
 *
 * Binds {@see \JkdToolkit\Modules\Changelog\ChangelogModule} (presence marker),
 * {@see \JkdToolkit\Modules\Changelog\ChangelogService} (public Hub changelog
 * fetch + transient cache) and its REST controller. The changelog is a public,
 * read-only surface and its endpoints are capability-only (`checkNonce`).
 */

declare(strict_types=1);

if (!defined('ABSPATH')) {
    return;
}
if (!\JkdToolkit\Bootstrap::beginModule('changelog')) {
    return;
}

add_action(
    'jkd-toolkit/register_modules',
    /**
     * @param \JkdToolkit\Core\ModuleManager $manager
     * @param \JkdToolkit\Core\Container     $container
     */
    static function ($manager, $container): void {
        $container->singleton(
            \JkdToolkit\Modules\Changelog\ChangelogService::class,
            static fn() => new \JkdToolkit\Modules\Changelog\ChangelogService(
                $container->make(\JkdToolkit\Config\ConfigManager::class),
            )
        );

        $container->singleton(
            \JkdToolkit\Modules\Changelog\ChangelogModule::class,
            static fn() => new \JkdToolkit\Modules\Changelog\ChangelogModule(
                $container->make(\JkdToolkit\Modules\Changelog\ChangelogService::class),
            )
        );

        // --- Abilities API: read-only changelog-get ------------------------
        // WP-CLI: wp jkd-toolkit changelog get.
        $container->make(\JkdToolkit\Cli\CliRegistry::class)->add(
            static function () use ($container): void {
                \WP_CLI::add_command(
                    'jkd-toolkit changelog',
                    new \JkdToolkit\Cli\ChangelogCli(
                        $container->make(\JkdToolkit\Modules\Changelog\ChangelogService::class)
                    )
                );
            }
        );

        $container->make(\JkdToolkit\Api\AbilityRegistry::class)->add(
            static function () use ($container): void {
                (new \JkdToolkit\Abilities\ChangelogAbilities(
                    $container->make(\JkdToolkit\Modules\Changelog\ChangelogService::class)
                ))->register();
            }
        );

        // ----- REST endpoints owned by this module ----------

        $container->singleton(
            \JkdToolkit\Modules\Changelog\LiteChangelogReader::class,
            static fn() => new \JkdToolkit\Modules\Changelog\LiteChangelogReader()
        );

        $container->singleton(
            \JkdToolkit\Modules\Changelog\Rest\ChangelogRestController::class,
            static fn() => new \JkdToolkit\Modules\Changelog\Rest\ChangelogRestController(
                $container->make(\JkdToolkit\Modules\Changelog\ChangelogService::class),
                $container->make(\JkdToolkit\Modules\Changelog\ChangelogModule::class),
                $container->make(\JkdToolkit\Modules\Changelog\LiteChangelogReader::class),
            )
        );

        // Native (wordpress.org) updates surface - reads WP's update transients
        // and runs the native upgraders for the active theme + companion plugin.
        $container->singleton(
            \JkdToolkit\Modules\Changelog\NativeUpdatesService::class,
            static fn() => new \JkdToolkit\Modules\Changelog\NativeUpdatesService()
        );
        $container->singleton(
            \JkdToolkit\Modules\Changelog\Rest\NativeUpdatesRestController::class,
            static fn() => new \JkdToolkit\Modules\Changelog\Rest\NativeUpdatesRestController(
                $container->make(\JkdToolkit\Modules\Changelog\NativeUpdatesService::class),
            )
        );

        $container->make(\JkdToolkit\Api\RestRouteRegistry::class)->add(
            static function (string $ns) use ($container): void {
                $controller = $container->make(
                    \JkdToolkit\Modules\Changelog\Rest\ChangelogRestController::class
                );

                register_rest_route($ns, '/changelog', [
                    'methods'             => 'GET',
                    'callback'            => [$controller, 'get'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);

                register_rest_route($ns, '/changelog/refresh', [
                    'methods'             => 'POST',
                    'callback'            => [$controller, 'refresh'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);

                register_rest_route($ns, '/changelog/lite', [
                    'methods'             => 'GET',
                    'callback'            => [$controller, 'lite'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);

                $native = $container->make(
                    \JkdToolkit\Modules\Changelog\Rest\NativeUpdatesRestController::class
                );

                register_rest_route($ns, '/updates/native', [
                    'methods'             => 'GET',
                    'callback'            => [$native, 'status'],
                    'permission_callback' => [$native, 'checkNonce'],
                ]);

                register_rest_route($ns, '/updates/native/run', [
                    'methods'             => 'POST',
                    'callback'            => [$native, 'run'],
                    'permission_callback' => [$native, 'checkNonce'],
                ]);
            }
        );
    },
    10,
    2,
);

// Clean up the cached changelog when the toolkit is uninstalled.
add_action(
    'jkd-toolkit/register_uninstall',
    static function ($registry): void {
        $registry->add('changelog', static function (): void {
            if (function_exists('delete_transient')) {
                delete_transient('jkd_toolkit_changelog');
            }
        });
    },
    10,
    2,
);
