<?php
/**
 * module-tools bootstrap.
 *
 * Owns BackupService - extensible export/import via the `jkd-toolkit/backup/sections`
 * extension point; this module registers the `theme_options` section.
 */

declare(strict_types=1);

if (!defined('ABSPATH')) {
    return;
}
if (!\JkdToolkit\Bootstrap::beginModule('tools')) {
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
            \JkdToolkit\Services\BackupService::class,
            static fn() => new \JkdToolkit\Services\BackupService(
                $container->make(\JkdToolkit\Config\ConfigManager::class),
            )
        );

        // Register the `theme_options` backup section.
        if ($container->has(\JkdToolkit\Modules\ThemeOptions\ThemeOptionsStorage::class)) {
            $storage = $container->make(\JkdToolkit\Modules\ThemeOptions\ThemeOptionsStorage::class);
            add_filter(
                'jkd-toolkit/backup/sections',
                static function (array $sections) use ($storage): array {
                    $sections['theme_options'] = [
                        'label'  => __('Theme Options', 'jkd-toolkit'),
                        'export' => static fn(): array => $storage->exportable(),
                        'import' => static fn(array $data) => $storage->save($data),
                    ];
                    return $sections;
                },
                10,
                1,
            );
        }

        // REST endpoints owned by this module.

        $licenseGateOrNull = static fn() => $container->has(\JkdToolkit\Support\Contracts\LicenseGateInterface::class)
            ? $container->make(\JkdToolkit\Support\Contracts\LicenseGateInterface::class)
            : null;

        $container->singleton(
            \JkdToolkit\Services\Rest\BackupRestController::class,
            static fn() => new \JkdToolkit\Services\Rest\BackupRestController(
                $container->make(\JkdToolkit\Services\BackupService::class),
                $licenseGateOrNull(),
            )
        );

        $container->make(\JkdToolkit\Api\RestRouteRegistry::class)->add(
            static function (string $ns) use ($container): void {
                $backup = $container->make(\JkdToolkit\Services\Rest\BackupRestController::class);

                // Backup (import/export): admin-only (checkNonce =
                // manage_options), not license-gated.
                register_rest_route($ns, '/backup/export', [
                    'methods'             => 'GET',
                    'callback'            => [$backup, 'export'],
                    'permission_callback' => [$backup, 'checkNonce'],
                ]);

                register_rest_route($ns, '/backup/import', [
                    'methods'             => 'POST',
                    'callback'            => [$backup, 'import'],
                    'permission_callback' => [$backup, 'checkNonce'],
                ]);
            }
        );

        // Abilities API: backup export.
        $container->make(\JkdToolkit\Api\AbilityRegistry::class)->add(
            static function () use ($container): void {
                (new \JkdToolkit\Abilities\BackupAbilities(
                    $container->make(\JkdToolkit\Services\BackupService::class)
                ))->register();
            }
        );

        // WP-CLI: wp jkd-toolkit backup export.
        $container->make(\JkdToolkit\Cli\CliRegistry::class)->add(
            static function () use ($container): void {
                \WP_CLI::add_command(
                    'jkd-toolkit backup',
                    new \JkdToolkit\Cli\BackupCli(
                        $container->make(\JkdToolkit\Services\BackupService::class)
                    )
                );
            }
        );
    },
    10,
    2,
);

// Uninstall: clear any stray scheduled cron event from an older install.
add_action(
    'jkd-toolkit/register_uninstall',
    static function (\JkdToolkit\Core\UninstallRegistry $registry): void {
        $registry->add('tools', static function (): void {
            wp_clear_scheduled_hook('JkdToolkit_analytics_send');
        });
    },
    10,
    2,
);
