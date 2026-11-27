<?php
/**
 * module-fonts-library bootstrap.
 *
 * Binds the FontsLibrary service graph (storage, services, ProviderRegistry,
 * FontsLibraryModule).
 *
 * The `FontUsageTracker->register()` and `FontEnqueueService->register()`
 * calls (wiring frontend font CSS emission) live in core-app's bootstrap.php
 * because they depend on the bindings this file provides.
 */

declare(strict_types=1);

if (!defined('ABSPATH')) {
    return;
}
if (!\JkdToolkit\Bootstrap::beginModule('fonts-library')) {
    return;
}

add_action(
    'jkd-toolkit/register_modules',
    /**
     * @param \JkdToolkit\Core\ModuleManager $manager
     * @param \JkdToolkit\Core\Container     $container
     */
    static function ($manager, $container): void {
        // Switched off by the theme: bind nothing, so every surface reads it as absent.
        if (\JkdToolkit\Bootstrap::moduleDisabled('fonts_library')) {
            return;
        }

        $container->singleton(
            \JkdToolkit\Modules\FontsLibrary\Storage\FontProviderConfigStorage::class,
            static fn() => new \JkdToolkit\Modules\FontsLibrary\Storage\FontProviderConfigStorage()
        );
        $container->singleton(
            \JkdToolkit\Modules\FontsLibrary\Storage\FontCatalogCache::class,
            static fn() => new \JkdToolkit\Modules\FontsLibrary\Storage\FontCatalogCache()
        );
        $container->singleton(
            \JkdToolkit\Modules\FontsLibrary\Storage\FontLibraryStorage::class,
            static fn() => new \JkdToolkit\Modules\FontsLibrary\Storage\FontLibraryStorage(
                (string) $container->make(\JkdToolkit\Config\ConfigManager::class)->get('slug', '')
            )
        );
        $container->singleton(
            \JkdToolkit\Modules\FontsLibrary\Storage\FontUploadStorage::class,
            static fn() => new \JkdToolkit\Modules\FontsLibrary\Storage\FontUploadStorage(
                (string) $container->make(\JkdToolkit\Config\ConfigManager::class)->get('slug', '')
            )
        );
        $container->singleton(
            \JkdToolkit\Modules\FontsLibrary\ProviderRegistry::class,
            // Provider availability is static, not config-driven. A missing slug
            // defaults to enabled in ProviderRegistry. Typekit is not listed: its
            // provider is only registered when the Pro package is present, and
            // the catalog skips it until a kit id is saved (isConfigured()).
            static fn() => new \JkdToolkit\Modules\FontsLibrary\ProviderRegistry([
                'system'  => true,
                'google'  => true,
                'custom'  => true,
            ])
        );
        $container->singleton(
            \JkdToolkit\Modules\FontsLibrary\FontCatalogService::class,
            static fn() => new \JkdToolkit\Modules\FontsLibrary\FontCatalogService(
                $container->make(\JkdToolkit\Modules\FontsLibrary\ProviderRegistry::class),
                $container->make(\JkdToolkit\Modules\FontsLibrary\Storage\FontCatalogCache::class),
            )
        );
        $container->singleton(
            \JkdToolkit\Modules\FontsLibrary\FontLibraryService::class,
            static fn() => new \JkdToolkit\Modules\FontsLibrary\FontLibraryService(
                $container->make(\JkdToolkit\Modules\FontsLibrary\FontCatalogService::class),
                $container->make(\JkdToolkit\Modules\FontsLibrary\Storage\FontLibraryStorage::class),
            )
        );

        // --- Abilities API: fonts list + add + remove ----------------------
        // WP-CLI: wp jkd-toolkit fonts list|add|remove.
        $container->make(\JkdToolkit\Cli\CliRegistry::class)->add(
            static function () use ($container): void {
                \WP_CLI::add_command(
                    'jkd-toolkit fonts',
                    new \JkdToolkit\Cli\FontsCli(
                        $container->make(\JkdToolkit\Modules\FontsLibrary\FontLibraryService::class)
                    )
                );
            }
        );

        $container->make(\JkdToolkit\Api\AbilityRegistry::class)->add(
            static function () use ($container): void {
                (new \JkdToolkit\Abilities\FontsAbilities(
                    $container->make(\JkdToolkit\Modules\FontsLibrary\FontLibraryService::class)
                ))->register();
            }
        );
        $container->singleton(
            \JkdToolkit\Modules\FontsLibrary\FontsLibraryModule::class,
            static fn() => new \JkdToolkit\Modules\FontsLibrary\FontsLibraryModule(
                $container->make(\JkdToolkit\Modules\FontsLibrary\ProviderRegistry::class),
                $container->make(\JkdToolkit\Modules\FontsLibrary\Storage\FontProviderConfigStorage::class),
                $container->make(\JkdToolkit\Modules\FontsLibrary\Storage\FontUploadStorage::class),
                $container->make(\JkdToolkit\Config\ConfigManager::class)->edition() === 'pro',
            )
        );
        $container->singleton(
            \JkdToolkit\Modules\FontsLibrary\Storage\FontUsageStorage::class,
            static fn() => new \JkdToolkit\Modules\FontsLibrary\Storage\FontUsageStorage(
                (string) $container->make(\JkdToolkit\Config\ConfigManager::class)->get('slug', '')
            )
        );
        $container->singleton(
            \JkdToolkit\Modules\FontsLibrary\FontUsageTracker::class,
            static fn() => new \JkdToolkit\Modules\FontsLibrary\FontUsageTracker(
                $container->make(\JkdToolkit\Modules\FontsLibrary\Storage\FontUsageStorage::class),
                // Theme Options is optional; pass the manager only when present.
                class_exists(\JkdToolkit\Modules\ThemeOptions\ThemeOptionsManager::class)
                    ? \JkdToolkit\Modules\ThemeOptions\ThemeOptionsManager::getInstance()
                    : null,
            )
        );
        $container->singleton(
            \JkdToolkit\Modules\FontsLibrary\Storage\LocalFontsCacheStorage::class,
            static function () {
                $uploads = wp_upload_dir();
                $dir     = rtrim((string) ($uploads['basedir'] ?? sys_get_temp_dir()), '/') . '/' . \JkdToolkit\Services\UploadsPaths::subdir(\JkdToolkit\Modules\FontsLibrary\Storage\LocalFontsCacheStorage::SUBDIR);
                return new \JkdToolkit\Modules\FontsLibrary\Storage\LocalFontsCacheStorage($dir);
            }
        );
        $container->singleton(
            \JkdToolkit\Modules\FontsLibrary\LocalFontsCacheService::class,
            static function () use ($container) {
                $uploads = wp_upload_dir();
                $baseUrl = rtrim((string) ($uploads['baseurl'] ?? ''), '/') . '/' . \JkdToolkit\Services\UploadsPaths::subdir(\JkdToolkit\Modules\FontsLibrary\Storage\LocalFontsCacheStorage::SUBDIR);
                return new \JkdToolkit\Modules\FontsLibrary\LocalFontsCacheService(
                    $container->make(\JkdToolkit\Modules\FontsLibrary\Storage\LocalFontsCacheStorage::class),
                    static function (string $url): string|false {
                        $response = wp_remote_get($url, [
                            'timeout'    => 30,
                            'user-agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36',
                        ]);
                        if (is_wp_error($response)) {
                            return false;
                        }
                        return wp_remote_retrieve_body($response);
                    },
                    $baseUrl,
                );
            }
        );
        // The manual rebuild from Preferences > Advanced. This drops the LOCAL
        // font cache - the generated @font-face CSS and the woff2 files it points
        // at - so a family whose cached CSS went stale is re-fetched on the next
        // front-end request. Uploaded families are NOT touched: those are the
        // user's own files, not something the toolkit can regenerate.
        add_action('jkd-toolkit/css/regenerate', static function () use ($container): void {
            $container->make(\JkdToolkit\Modules\FontsLibrary\LocalFontsCacheService::class)->flush();
        });

        $container->singleton(
            \JkdToolkit\Modules\FontsLibrary\FontEnqueueService::class,
            static function () use ($container) {
                $slug = (string) $container->make(\JkdToolkit\Config\ConfigManager::class)->get('slug', '');
                $optionStorage = new \JkdToolkit\Storage\OptionStorage($slug);
                return new \JkdToolkit\Modules\FontsLibrary\FontEnqueueService(
                    $container->make(\JkdToolkit\Modules\FontsLibrary\Storage\FontUsageStorage::class),
                    $container->make(\JkdToolkit\Modules\FontsLibrary\FontLibraryService::class),
                    (string) $container->make(\JkdToolkit\Modules\FontsLibrary\Storage\FontProviderConfigStorage::class)->get('typekit', 'project_id', ''),
                    $container->make(\JkdToolkit\Modules\FontsLibrary\LocalFontsCacheService::class),
                    static function () use ($optionStorage): array {
                        $settings = $optionStorage->get('fonts.local_cache', '', []);
                        return [
                            'load_locally' => !empty($settings['load_locally']),
                            'preload'      => !empty($settings['preload']),
                        ];
                    },
                );
            }
        );

        $container->singleton(
            \JkdToolkit\Modules\FontsLibrary\FontLibraryBackup::class,
            static fn() => new \JkdToolkit\Modules\FontsLibrary\FontLibraryBackup(
                $container->make(\JkdToolkit\Modules\FontsLibrary\Storage\FontLibraryStorage::class),
                new \JkdToolkit\Storage\OptionStorage(
                    (string) $container->make(\JkdToolkit\Config\ConfigManager::class)->get('slug', '')
                ),
            )
        );

        // Contribute the Fonts Library section to Tools -> Import/Export.
        add_filter(
            'jkd-toolkit/backup/sections',
            static function (array $sections) use ($container): array {
                $backup = $container->make(\JkdToolkit\Modules\FontsLibrary\FontLibraryBackup::class);
                $sections['fonts_library'] = [
                    'label'  => __('Fonts Library', 'jkd-toolkit'),
                    'export' => static fn(): array => $backup->export(),
                    'import' => static fn($data) => $backup->import($data),
                ];
                return $sections;
            }
        );

        // Demo import hands over a pack's fonts; answer with the families that are
        // now in this library.
        add_filter(
            'jkd-toolkit/demo_import/install_fonts',
            static function ($installed, $fonts) use ($container): array {
                return (new \JkdToolkit\Modules\FontsLibrary\DemoFontsInstaller(
                    $container->make(\JkdToolkit\Modules\FontsLibrary\FontLibraryService::class),
                    $container->make(\JkdToolkit\Modules\FontsLibrary\Storage\FontLibraryStorage::class),
                    $container->make(\JkdToolkit\Modules\FontsLibrary\Storage\FontUploadStorage::class),
                    $container->make(\JkdToolkit\Modules\FontsLibrary\FontCatalogService::class),
                ))->install(is_array($installed) ? $installed : [], $fonts);
            },
            10,
            2,
        );

        // --- Customizer bridge ------------------------------------------------
        // The Customizer (free) offers the picker list and the style-kit font install
        // through filters; the library answers both, and keeps the usage index in step
        // with the Customizer's selections. The Customizer is resolved at hook time,
        // so registration order does not matter, and a build without it skips all of this.
        add_filter(
            'jkd-toolkit/customizer/font_items',
            static fn($items) => (new \JkdToolkit\Modules\FontsLibrary\CustomizerFontBridge($container))->items($items),
        );
        add_filter(
            'jkd-toolkit/customizer/font_install',
            static fn($handled, $family, $source, $variants, $subsets) => (new \JkdToolkit\Modules\FontsLibrary\CustomizerFontBridge($container))
                ->install($handled, (string) $family, (string) $source, (array) $variants, (array) $subsets),
            10,
            5,
        );
        // The library loads the Customizer's fonts into the editor canvas itself.
        add_filter('jkd-toolkit/customizer/editor_fonts', static fn(): bool => false);
        $syncCustomizerFonts = static function () use ($container): void {
            if (!$container->has(\JkdToolkit\Services\CustomizerService::class)) {
                return;
            }
            (new \JkdToolkit\Modules\FontsLibrary\CustomizerFontUsage(
                $container->make(\JkdToolkit\Services\CustomizerService::class),
                $container->make(\JkdToolkit\Modules\FontsLibrary\Storage\FontUsageStorage::class),
                $container->make(\JkdToolkit\Modules\FontsLibrary\Storage\FontLibraryStorage::class),
            ))->sync();
        };
        // A Customizer save, theme activation (defaults register without a save), a
        // demo import (writes `customizer.*` straight into the settings row) and a
        // programmatic write (a migration, the customizer-save ability, WP-CLI).
        add_action('customize_save_after', $syncCustomizerFonts);
        add_action('jkd-toolkit/customizer/after_write', $syncCustomizerFonts);
        add_action('after_switch_theme', $syncCustomizerFonts);
        add_action('jkd-toolkit/demo_import/after_config', $syncCustomizerFonts);

        // ----- REST routes owned by this module -------------
        $container->make(\JkdToolkit\Api\RestRouteRegistry::class)->add(
            static function (string $ns) use ($container): void {
                $fontsRoutes = new \JkdToolkit\Modules\FontsLibrary\Rest\FontsRoutes(
                    new \JkdToolkit\Modules\FontsLibrary\Rest\FontsCatalogController(
                        $container->make(\JkdToolkit\Modules\FontsLibrary\FontCatalogService::class)
                    ),
                    new \JkdToolkit\Modules\FontsLibrary\Rest\FontsProvidersController(
                        $container->make(\JkdToolkit\Modules\FontsLibrary\ProviderRegistry::class),
                        $container->make(\JkdToolkit\Modules\FontsLibrary\Storage\FontProviderConfigStorage::class),
                    ),
                    new \JkdToolkit\Modules\FontsLibrary\Rest\FontsLibraryController(
                        $container->make(\JkdToolkit\Modules\FontsLibrary\FontLibraryService::class)
                    ),
                    new \JkdToolkit\Modules\FontsLibrary\Rest\FontsSettingsController(
                        new \JkdToolkit\Storage\OptionStorage(
                            (string) $container->make(\JkdToolkit\Config\ConfigManager::class)->get('slug', '')
                        ),
                        $container->make(\JkdToolkit\Modules\FontsLibrary\LocalFontsCacheService::class),
                    ),
                );
                $fontsRoutes->register($ns);
            }
        );
    },
    10,
    2,
);

// Fonts-library uninstall: drop the provider-credentials option
// (`JkdToolkit_fonts_provider_config`) plus the per-provider catalog
// transients (enumerated via the index transient maintained by
// FontCatalogCache->trackIndex()). Library/Uploads/Usage data lives
// inside `<slug>_settings` and is wiped by the core callback.
add_action(
    'jkd-toolkit/register_uninstall',
    static function (\JkdToolkit\Core\UninstallRegistry $registry): void {
        $registry->add('fonts-library', static function (): void {
            delete_option('JkdToolkit_fonts_provider_config');

            // Walk the catalog index to invalidate every known provider's
            // cache, then drop the index itself.
            $index = get_transient('jkd_toolkit_fonts_catalog_index');
            if (is_array($index)) {
                foreach ($index as $slug) {
                    if (is_string($slug) && $slug !== '') {
                        delete_transient('jkd_toolkit_fonts_catalog_' . $slug);
                    }
                }
            }
            delete_transient('jkd_toolkit_fonts_catalog_index');
        });
    },
    10,
    2,
);
