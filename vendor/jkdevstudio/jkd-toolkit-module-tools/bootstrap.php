<?php
/**
 * module-tools bootstrap.
 *
 * Owns BackupService - extensible export/import via the `jkd-toolkit/backup/sections`
 * extension point; this module registers the `theme_options` and `customizer`
 * sections.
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
                        // Coerce, not strict: a backup from this site can hold a value the
                        // theme has since removed, and one stale choice must not block the rest.
                        'import' => static fn(array $data) => $storage->write($data, \JkdToolkit\Controls\Sanitizers\WriteReport::MODE_COERCE),
                    ];
                    return $sections;
                },
                10,
                1,
            );
        }

        // The Customizer's own values: a FREE section (admin-only), scoped to the
        // fields the theme declared. Without Theme Options (the `theme_options` section
        // above never registers) it is the only export path for them.
        add_filter(
            'jkd-toolkit/backup/sections',
            static function (array $sections) use ($container): array {
                if (!$container->has(\JkdToolkit\Services\CustomizerService::class)) {
                    return $sections;
                }
                $svc = $container->make(\JkdToolkit\Services\CustomizerService::class);
                if ($svc->fields() === []) {
                    return $sections;
                }
                $sections['customizer'] = [
                    'label'  => __('Customizer', 'jkd-toolkit'),
                    'export' => static fn(): array => $svc->exportValues(),
                    'import' => static fn(array $data) => $svc->importValues($data),
                ];
                return $sections;
            },
            10,
            1,
        );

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
                // edit_theme_options), not license-gated.
                register_rest_route($ns, '/backup/export', [
                    'methods'             => 'GET',
                    'callback'            => [$backup, 'export'],
                    'permission_callback' => [$backup, 'checkNonce'],
                ]);

                register_rest_route($ns, '/backup/import', [
                    'methods'             => 'POST',
                    'callback'            => [$backup, 'import'],
                    // Overwrites every toolkit setting: site admins only.
                    'permission_callback' => [$backup, 'checkSiteAdmin'],
                ]);
            }
        );

        // Abilities API: backup export + import.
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
