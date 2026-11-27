<?php
/**
 * module-dashboard bootstrap.
 *
 * Owns the Dashboard page of the admin SPA and its REST endpoints:
 * GET /onboarding (the setup checklist from OnboardingService) and
 * GET /dashboard/featured (StudioCatalog, licensed installs only).
 */

declare(strict_types=1);

if (!\JkdToolkit\Bootstrap::beginModule('dashboard')) {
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
            \JkdToolkit\Modules\Dashboard\Rest\DashboardRestController::class,
            static fn() => new \JkdToolkit\Modules\Dashboard\Rest\DashboardRestController(
                $container->make(\JkdToolkit\Modules\Dashboard\StudioCatalog::class),
                $container->make(\JkdToolkit\Services\OnboardingService::class),
            )
        );

        // The setup checklist: steps + progress, extensible through the
        // `jkd-toolkit/onboarding/steps` filter.
        $container->singleton(
            \JkdToolkit\Services\OnboardingService::class,
            static fn() => new \JkdToolkit\Services\OnboardingService(
                $container->make(\JkdToolkit\Config\ConfigManager::class),
                \JkdToolkit\Admin\AvailableModulesRegistry::resolve($container),
            )
        );

        // Seed the setup-progress payload so the SPA renders the checklist and
        // progress badge on first paint without an async round-trip.
        add_filter('jkd-toolkit/admin/bootstrap_data', static function (array $data) use ($container): array {
            $data['onboarding'] = $container->make(\JkdToolkit\Services\OnboardingService::class)->progress();
            return $data;
        });

        $container->singleton(
            \JkdToolkit\Modules\Dashboard\StudioCatalog::class,
            static fn() => new \JkdToolkit\Modules\Dashboard\StudioCatalog(
                $container->make(\JkdToolkit\Config\ConfigManager::class)
            )
        );

        add_action('jkd-toolkit/caches/invalidate', static function (): void {
            delete_transient(\JkdToolkit\Modules\Dashboard\StudioCatalog::CACHE);
        });

        add_action('jkd-toolkit/register_uninstall', static function ($registry) use ($container): void {
            $registry->add('dashboard-studio', static function () use ($container): void {
                $container->make(\JkdToolkit\Modules\Dashboard\StudioCatalog::class)->forget();
            });
        });

        $container->make(\JkdToolkit\Api\RestRouteRegistry::class)->add(
            static function (string $ns) use ($container): void {
                $controller = $container->make(
                    \JkdToolkit\Modules\Dashboard\Rest\DashboardRestController::class
                );

                register_rest_route($ns, '/onboarding', [
                    'methods'             => 'GET',
                    'callback'            => [$controller, 'onboarding'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);

                // Featured studio themes - an empty list unless the license is active.
                register_rest_route($ns, '/dashboard/featured', [
                    'methods'             => 'GET',
                    'callback'            => [$controller, 'featured'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);
            }
        );
    },
    10,
    2,
);
