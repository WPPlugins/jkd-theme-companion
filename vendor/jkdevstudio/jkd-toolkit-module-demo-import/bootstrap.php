<?php
/**
 * module-demo-import bootstrap.
 *
 * Binds the catalogue / job service, the pack importer, the preflight check, the
 * export builder and the requirement installer, and wires them to REST routes,
 * abilities and WP-CLI.
 */

declare(strict_types=1);

if (!defined('ABSPATH')) {
    return;
}
if (!\JkdToolkit\Bootstrap::beginModule('demo-import')) {
    return;
}

// Config keys only the importer reads. ConfigManager fires the schema action at
// the start of load(), before it reads the theme config.
add_action('jkd-toolkit/config/schema', static function (\JkdToolkit\Config\ConfigManager $config): void {
    $config->addDefaults([
        'demo_import' => [
            'settings' => [
                'php_time_limit' => 0,
                'batch_size'     => 20,
            ],
        ],
    ]);
});

add_action(
    'jkd-toolkit/register_modules',
    /**
     * @param \JkdToolkit\Core\ModuleManager $manager
     * @param \JkdToolkit\Core\Container     $container
     */
    static function ($manager, $container): void {
        // Active demo content types. This module registers `demos`; add-on packages
        // register the rest into this shared registry. The catalogue + pack
        // engine expose only the registered types.
        $container->singleton(
            \JkdToolkit\Demo\DemoTypeRegistry::class,
            static function () {
                $registry = new \JkdToolkit\Demo\DemoTypeRegistry();
                $registry->register('demos', true);
                return $registry;
            }
        );

        // Public demo catalogue PREVIEW (no auth) - wired ALWAYS, in every build.
        // It reads the Hub demo-data endpoint without a token, so the gallery
        // shows EVERY demo to everyone: free demos carry a download_url (so they
        // install with just this module - e.g. the Lite companion, no license),
        // premium demos list as preview-only. The Pro authorized layer
        // (module-demo-import-hub) overlays a signed download onto the premium
        // entries at priority 10, so premium becomes installable ONLY with the
        // Pro plugin + an active license.
        $container->singleton(
            \JkdToolkit\Demo\PublicDemoCatalog::class,
            static fn() => new \JkdToolkit\Demo\PublicDemoCatalog(
                $container->make(\JkdToolkit\Config\ConfigManager::class)
            )
        );
        add_action(\JkdToolkit\Demo\PublicDemoCatalog::IMAGES_HOOK, static function () use ($container): void {
            $container->make(\JkdToolkit\Demo\PublicDemoCatalog::class)->cacheThumbnails();
        });
        add_filter(
            'jkd-toolkit/demo_import/hub_catalog',
            static function ($entries, $type) use ($container) {
                $entries = is_array($entries) ? $entries : [];
                $public  = $container->make(\JkdToolkit\Demo\PublicDemoCatalog::class)
                    ->forType((string) $type);
                return array_merge($entries, $public);
            },
            5,
            2,
        );

        // Resolve a FREE public demo's pack at install time by fetching a fresh
        // single-use download (no license - this is the Lite free path). Premium
        // entries are not free, so they fall through to the Pro authorized layer.
        // Priority 5 runs before the Pro handler (10); when it resolves, the Pro
        // handler sees a non-null result and leaves it alone.
        add_filter(
            'jkd-toolkit/demo_import/resolve_pack',
            static function ($resolved, $slug, $type, $entry) use ($container) {
                if ($resolved !== null || !is_array($entry) || empty($entry['free'])) {
                    return $resolved;
                }
                $catalog = $container->make(\JkdToolkit\Demo\PublicDemoCatalog::class);
                $path    = $catalog->freshPackPath((string) $type, (string) $slug);

                // A path, or the reason there is none: the importer shows it.
                return $path ?? new \WP_Error('jkd_pack_unavailable', (string) $catalog->lastError());
            },
            5,
            4,
        );

        // "Clear caches" also forgets the free catalogue and its pack copies, so a
        // site without the Pro layer can fetch a replaced demo without waiting.
        add_action('jkd-toolkit/caches/invalidate', static function () use ($container): void {
            $container->make(\JkdToolkit\Demo\PublicDemoCatalog::class)->forget();
        });

        // Catalogue + settings + job (progress / cancel / rollback). NOT an importer:
        // the WXR step machine it used to own is gone, and PackImportService is the
        // only engine.
        $container->singleton(
            \JkdToolkit\Demo\DemoImportService::class,
            static fn() => new \JkdToolkit\Demo\DemoImportService(
                $container->make(\JkdToolkit\Config\ConfigManager::class),
                $container->make(\JkdToolkit\Demo\DemoTypeRegistry::class),
                $container->has(\JkdToolkit\Services\LogService::class)
                    ? $container->make(\JkdToolkit\Services\LogService::class)
                    : null,
            )
        );

        // Stateless: it inspects a pack the caller hands it. Requirements live in the
        // pack, not in config.
        $container->singleton(
            \JkdToolkit\Demo\PreflightService::class,
            static fn() => new \JkdToolkit\Demo\PreflightService()
        );

        $container->singleton(
            \JkdToolkit\Demo\Export\ExportService::class,
            static fn() => new \JkdToolkit\Demo\Export\ExportService(
                config: $container->make(\JkdToolkit\Config\ConfigManager::class),
            ),
        );

        // The ONLY importer: typed JSON pack (Install modal), consuming exactly what
        // the export builder produces.
        //
        // ThemeOptionsStorage is null in a LITE build (theme-options is a `pro`-bundle
        // module). That nullability IS the tier gate: a Lite import carries content,
        // media and Customizer, and the pack's `theme_options` block is neither
        // offered in the modal nor written. Do not work around it.
        $container->singleton(
            \JkdToolkit\Demo\Pack\PackImportService::class,
            static fn() => new \JkdToolkit\Demo\Pack\PackImportService(
                $container->make(\JkdToolkit\Config\ConfigManager::class),
                $container->has(\JkdToolkit\Modules\ThemeOptions\ThemeOptionsStorage::class)
                    ? $container->make(\JkdToolkit\Modules\ThemeOptions\ThemeOptionsStorage::class)
                    : null,
                $container->has(\JkdToolkit\Modules\Integrations\IntegrationsStorage::class)
                    ? $container->make(\JkdToolkit\Modules\Integrations\IntegrationsStorage::class)
                    : null,
                $container->make(\JkdToolkit\Demo\DemoTypeRegistry::class),
                $container->make(\JkdToolkit\Demo\PreflightService::class),
                // The import writes hundreds of rows into a customer's site; when
                // the result is wrong the question is what it DID, and the job row
                // only remembers the last run.
                $container->has(\JkdToolkit\Services\LogService::class)
                    ? $container->make(\JkdToolkit\Services\LogService::class)
                    : null,
                // The requirements step installs through it.
                $container->make(\JkdToolkit\Demo\RequirementInstaller::class),
                // Customizer values are written through its sanitizer, not raw.
                $container->has(\JkdToolkit\Services\CustomizerService::class)
                    ? $container->make(\JkdToolkit\Services\CustomizerService::class)
                    : null,
            )
        );

        // --- Customizer values -----------------------------------------------
        // Only the Customizer knows which of its fields hold an attachment or page id,
        // so the importer asks it before writing; and a pack writes `customizer.*`
        // straight into the settings row, so no save hook fires - drop the cached CSS.
        add_filter(
            'jkd-toolkit/demo_import/remap_values',
            static function ($values, $store, $remapper) use ($container) {
                if ($store !== 'customizer' || !is_array($values) || !is_object($remapper)
                    || !$container->has(\JkdToolkit\Services\CustomizerService::class)) {
                    return $values;
                }

                return \JkdToolkit\Demo\Remap\CustomizerIdRemap::values(
                    $values,
                    $container->make(\JkdToolkit\Services\CustomizerService::class)->fields(),
                    $remapper,
                );
            },
            10,
            3,
        );
        add_action('jkd-toolkit/demo_import/after_config', static function () use ($container): void {
            if ($container->has(\JkdToolkit\Services\CustomizerService::class)) {
                $container->make(\JkdToolkit\Services\CustomizerService::class)->flushCssCache();
            }
        });

        // The plugins nearly every demo is built on (Elementor, WooCommerce) get
        // their declarations from the toolkit, not from every theme.
        \JkdToolkit\Demo\Compat\PluginCompat::register();

        // ----- REST endpoints owned by this module ----------

        // Install + activate the wordpress.org plugins a pack requires. Shared by
        // the import's requirements step and the CLI, so neither carries its own
        // upgrader dance.
        $container->singleton(
            \JkdToolkit\Demo\RequirementInstaller::class,
            static fn() => new \JkdToolkit\Demo\RequirementInstaller(
                $container->has(\JkdToolkit\Modules\PluginInstaller\PluginInstaller::class)
                    ? $container->make(\JkdToolkit\Modules\PluginInstaller\PluginInstaller::class)
                    : null,
            )
        );

        $container->singleton(
            \JkdToolkit\Demo\Rest\DemoImportRestController::class,
            static fn() => new \JkdToolkit\Demo\Rest\DemoImportRestController(
                $container->make(\JkdToolkit\Demo\DemoImportService::class),
                $container->make(\JkdToolkit\Demo\Export\ExportService::class),
                $container->make(\JkdToolkit\Demo\Pack\PackImportService::class),
                $container->has(\JkdToolkit\Support\Contracts\LicenseGateInterface::class)
                    ? $container->make(\JkdToolkit\Support\Contracts\LicenseGateInterface::class)
                    : null,
            )
        );

        // The whole route surface is capability-only (`checkNonce` = nonce +
        // edit_theme_options), never license-gated, so it works in an unlicensed
        // install. License-gated demos gate per-demo at the service layer, not
        // by locking these routes - hence LicenseGateInterface stays injected
        // on the controller for that granular check.
        $container->make(\JkdToolkit\Api\RestRouteRegistry::class)->add(
            static function (string $ns) use ($container): void {
                $controller = $container->make(
                    \JkdToolkit\Demo\Rest\DemoImportRestController::class
                );

                register_rest_route($ns, '/demo/catalog', [
                    'methods'             => 'GET',
                    'callback'            => [$controller, 'catalog'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);

                register_rest_route($ns, '/demo/settings', [
                    [
                        'methods'             => 'GET',
                        'callback'            => [$controller, 'settings'],
                        'permission_callback' => [$controller, 'checkNonce'],
                    ],
                    [
                        'methods'             => 'POST',
                        'callback'            => [$controller, 'saveSettings'],
                        'permission_callback' => [$controller, 'checkNonce'],
                    ],
                ]);

                register_rest_route($ns, '/demo/progress', [
                    'methods'             => 'GET',
                    'callback'            => [$controller, 'progress'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);

                register_rest_route($ns, '/demo/cancel', [
                    'methods'             => 'POST',
                    'callback'            => [$controller, 'cancel'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);

                register_rest_route($ns, '/demo/rollback', [
                    'methods'             => 'POST',
                    'callback'            => [$controller, 'rollback'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);

                // Typed JSON pack import (Install modal). upload keeps a pack file
                // from Tools > Import; analyze returns the selectable data groups;
                // import drives the step machine.
                register_rest_route($ns, '/demo/pack/upload', [
                    'methods'             => 'POST',
                    'callback'            => [$controller, 'packUpload'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);

                register_rest_route($ns, '/demo/pack/analyze', [
                    'methods'             => 'POST',
                    'callback'            => [$controller, 'packAnalyze'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);

                register_rest_route($ns, '/demo/pack/conflicts', [
                    'methods'             => 'POST',
                    'callback'            => [$controller, 'packConflicts'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);

                register_rest_route($ns, '/demo/pack/import', [
                    'methods'             => 'POST',
                    'callback'            => [$controller, 'packImportBatch'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);

                // Developer export - gated by edit_theme_options (checkNonce), NOT
                // the license, so theme authors can build packs in an unlicensed
                // dev environment. Surfaced as the Export tab under Demo Import > Tools.
                register_rest_route($ns, '/demo/export/content', [
                    'methods'             => 'GET',
                    'callback'            => [$controller, 'exportContent'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);

                register_rest_route($ns, '/demo/export/build', [
                    'methods'             => 'POST',
                    'callback'            => [$controller, 'exportBuild'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);
            }
        );

        // Abilities API: demo export / import, the same services as the CLI below.
        $container->make(\JkdToolkit\Api\AbilityRegistry::class)->add(
            static function () use ($container): void {
                (new \JkdToolkit\Abilities\DemoImportAbilities(
                    $container->make(\JkdToolkit\Demo\Export\ExportService::class),
                    $container->make(\JkdToolkit\Demo\Pack\PackImportService::class),
                    $container->make(\JkdToolkit\Demo\DemoImportService::class),
                ))->register();
            }
        );

        // WP-CLI: wp jkd-toolkit demo export|import - the unattended path in and
        // out of a site, over the SAME services the SPA drives, so a CLI pack and
        // a modal pack are the same artifact.
        $container->make(\JkdToolkit\Cli\CliRegistry::class)->add(
            static function () use ($container): void {
                \WP_CLI::add_command(
                    'jkd-toolkit demo',
                    new \JkdToolkit\Cli\DemoCli(
                        $container->make(\JkdToolkit\Demo\Export\ExportService::class),
                        $container->make(\JkdToolkit\Demo\Pack\PackImportService::class),
                        $container->make(\JkdToolkit\Demo\DemoImportService::class),
                        $container->make(\JkdToolkit\Demo\RequirementInstaller::class),
                        $container->make(\JkdToolkit\Demo\PreflightService::class),
                    )
                );
            }
        );
    },
    10,
    2,
);

// Demo-import uninstall: the job, history, step lock, overwrite snapshots and
// pack caches, the public catalogue copy and its images, and the demo files the
// toolkit wrote. Imported posts / media are intentionally NOT removed here - that
// is the user-facing rollback (/demo/rollback), which preserves user edits.
add_action(
    'jkd-toolkit/register_uninstall',
    static function (\JkdToolkit\Core\UninstallRegistry $registry, \JkdToolkit\Config\ConfigManager $config): void {
        $registry->add('demo-import', static fn() => \JkdToolkit\Demo\DemoImportUninstall::run($config));
    },
    10,
    2,
);
