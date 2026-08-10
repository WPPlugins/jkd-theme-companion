<?php
/**
 * module-info bootstrap (BASE tier).
 *
 * Binds:
 *   - InfoModule         (container marker -> AvailableModulesRegistry slug `info`)
 *   - InfoService        (environment + status block assembler;
 *                         extensible via the `jkd-toolkit/info/blocks` filter)
 *   - InfoRestController  (GET /info)
 *   - LogsRestController  (GET /logs, GET /logs/download - the toolkit log file)
 *
 * No stored data, cron, or hooks beyond the read-only REST routes - so there is
 * no uninstall registration.
 */

declare(strict_types=1);

if (!defined('ABSPATH')) {
    return;
}
if (!\JkdToolkit\Bootstrap::beginModule('info')) {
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

        // Container marker - presence drives the `info` slug in
        // AvailableModulesRegistry (sidebar nav visibility).
        $container->singleton(
            \JkdToolkit\Modules\Info\InfoModule::class,
            static fn() => new \JkdToolkit\Modules\Info\InfoModule()
        );

        $container->singleton(
            \JkdToolkit\Services\InfoService::class,
            static fn() => new \JkdToolkit\Services\InfoService(
                $container->make(\JkdToolkit\Config\ConfigManager::class),
            )
        );

        $container->singleton(
            \JkdToolkit\Services\Rest\InfoRestController::class,
            static fn() => new \JkdToolkit\Services\Rest\InfoRestController(
                $container->make(\JkdToolkit\Services\InfoService::class),
                $licenseGateOrNull(),
            )
        );

        $container->singleton(
            \JkdToolkit\Services\Rest\LogsRestController::class,
            static fn() => new \JkdToolkit\Services\Rest\LogsRestController(
                $container->make(\JkdToolkit\Services\LogService::class),
                $licenseGateOrNull(),
            )
        );

        $container->make(\JkdToolkit\Api\RestRouteRegistry::class)->add(
            static function (string $ns) use ($container): void {
                $info = $container->make(\JkdToolkit\Services\Rest\InfoRestController::class);

                register_rest_route($ns, '/info', [
                    'methods'             => 'GET',
                    'callback'            => [$info, 'get'],
                    'permission_callback' => [$info, 'checkNonce'],
                ]);

                $logs = $container->make(\JkdToolkit\Services\Rest\LogsRestController::class);

                register_rest_route($ns, '/logs', [
                    'methods'             => 'GET',
                    'callback'            => [$logs, 'get'],
                    'permission_callback' => [$logs, 'checkNonce'],
                ]);

                register_rest_route($ns, '/logs/download', [
                    'methods'             => 'GET',
                    'callback'            => [$logs, 'download'],
                    'permission_callback' => [$logs, 'checkNonce'],
                ]);
            }
        );
    },
    10,
    2,
);
