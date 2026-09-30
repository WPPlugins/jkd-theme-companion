<?php
/**
 * JkdToolkit core package bootstrap.
 *
 * Loaded via Composer's `files` autoload when a consumer requires
 * vendor/autoload.php. Registers two callbacks on the
 * `jkd-toolkit/register_modules` action:
 *
 *   1. Priority 10: shared infrastructure bindings (LogService, NoticeService,
 *      RestController, the shared Sanitizer/Emitter/IconPack registries).
 *   2. Priority 90: orchestration block that registers cross-module hook
 *      owners and dispatches module register() to the ModuleManager.
 *
 * When the test bootstrap defines `JKD_TOOLKIT_RUNNING_TESTS`, the production
 * wiring is NOT registered.
 */

declare(strict_types=1);

if (!defined('ABSPATH')) {
    return;
}
if (!\JkdToolkit\Bootstrap::beginModule('core')) {
    return;
}

// i18n - load the PHP side of the `jkd-toolkit` text domain explicitly from the
// admin-shell package's languages dir. `determine_locale()` (not get_locale())
// honours the admin user's chosen locale.
add_action('init', static function (): void {
    $mo = \JkdToolkit\Bootstrap::packageDir('jkd-toolkit-module-admin-shell')
        . 'languages/jkd-toolkit-' . determine_locale() . '.mo';
    if (is_readable($mo)) {
        load_textdomain('jkd-toolkit', $mo);
    }
});

// Front-end settings bridge. Sources contribute their `expose_to_js` buckets on
// the `jkd-toolkit/js_settings` filter; this pass prints the collected object
// next to every handle a theme registered via Theme::exposeSettingsTo(). Late
// priority so the theme's own handle exists by then; front-end only, since the
// admin SPA reads its data from `window.__JKD_TOOLKIT__` instead.
add_action('wp_enqueue_scripts', [\JkdToolkit\Frontend\SettingsBridge::class, 'flush'], 99);

// Orphaned cron reaper. Scheduled events outlive the module that queued them,
// so a deactivated consumer leaves events whose custom recurrence no longer
// resolves and WP-Cron logs `invalid_schedule` on every pass. Wired here (file
// scope, not register_modules) so it also runs when the config is invalid -
// the very case where the owning module is gone.
\JkdToolkit\Services\CronReaper::register();

// Hub outage guard: one rule on the WP HTTP API for every request to the Hub.
// See HubCircuitBreaker.
\JkdToolkit\Services\HubCircuitBreaker::register();

// Uninstall registry. Each package's bootstrap.php pushes its cleanup callback
// into UninstallRegistry; Bootstrap::uninstall() fires this action and invokes
// every registered callback. This file owns the core cleanup:
//   * the single-row option `<slug>_settings`
//   * the legacy `JkdToolkit_settings_<source_id>` option
//   * Hub-API response transients (prefix-based wildcard delete)
add_action(
    'jkd-toolkit/register_uninstall',
    static function (\JkdToolkit\Core\UninstallRegistry $registry, \JkdToolkit\Config\ConfigManager $config): void {
        $registry->add('core', static function () use ($config): void {
            $slug = (string) $config->get('slug', '');
            if ($slug !== '') {
                delete_option($slug . '_settings');
            }

            $sourceId = (string) $config->get('source_id', '');
            if ($sourceId !== '') {
                // Legacy per-source_id keys.
                delete_option('JkdToolkit_settings_' . $sourceId);
                delete_option('JkdToolkit_dismissed_notices_' . $sourceId);
            }

            // Hub API cache transients use prefix `JkdToolkit_hub_<md5>`. Wipe
            // them via a direct query - the wp_options API has no glob.
            global $wpdb;
            if (isset($wpdb)) {
                // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- intentional direct query; bulk transient cleanup, not cacheable.
                $wpdb->query(
                    "DELETE FROM {$wpdb->options} " .
                    "WHERE option_name LIKE '\\_transient\\_JkdToolkit\\_hub\\_%' " .
                    "OR option_name LIKE '\\_transient\\_timeout\\_JkdToolkit\\_hub\\_%' " .
                    "OR option_name LIKE '\\_transient\\_JkdToolkit\\_rl\\_%' " .
                    "OR option_name LIKE '\\_transient\\_timeout\\_JkdToolkit\\_rl\\_%'"
                );
            }
        });
    },
    10,
    2,
);

add_action(
    'jkd-toolkit/register_modules',
    /**
     * @param \JkdToolkit\Core\ModuleManager $manager
     * @param \JkdToolkit\Core\Container     $container
     */
    static function ($manager, $container): void {
        /** @var \JkdToolkit\Config\ConfigManager $config */
        $config = $container->make(\JkdToolkit\Config\ConfigManager::class);

        // A development copy's vendor links into the toolkit sources; never let
        // WordPress update or replace it (its backup cleanup deletes through links).
        \JkdToolkit\Support\DevLinkGuard::register();

        // ----- Foundational services -------------------------------------

        $container->singleton(
            \JkdToolkit\Services\LogService::class,
            static fn() => new \JkdToolkit\Services\LogService()
        );

        // Symmetric encryption for secret Theme Options values (API keys, tokens).
        // Shared: the storage layer encrypts on save, the module masks for the SPA,
        // and the Theme read facade decrypts. Stateless - no per-request config.
        $container->singleton(
            \JkdToolkit\Services\SecretService::class,
            static fn() => new \JkdToolkit\Services\SecretService()
        );

        // ----- Shared control infrastructure -----------------------------
        // ControlDefinition + IconPackRegistry + Sanitizers/* + CssEmitters/* +
        // the value objects are core classes, shared control primitives consumed
        // by Theme Options, Fonts Library and Custom Fields, so they are present
        // in every build.

        $container->singleton(
            \JkdToolkit\Modules\ThemeOptions\IconPackRegistry::class,
            static fn() => \JkdToolkit\Modules\ThemeOptions\IconPackRegistry::getInstance()
        );

        // An icon-FONT pack delivers itself to the block-editor canvas. The canvas
        // is its own iframe, so a stylesheet enqueued for the editor page never
        // reaches it - a registered glyph rendered fine on the published page and
        // showed a tofu box while editing. Registering the pack with a `font_css`
        // is now all a theme does; it should not also have to know that this
        // particular pack is a font rather than SVG.
        \JkdToolkit\Modules\ThemeOptions\IconPackRegistry::getInstance()
            ->registerEditorFonts(\JkdToolkit\Runtime::version());

        $container->singleton(
            \JkdToolkit\Modules\ThemeOptions\Sanitizers\SanitizerRegistry::class,
            static function () use ($container) {
                $registry = new \JkdToolkit\Modules\ThemeOptions\Sanitizers\SanitizerRegistry();

                // IconPickerSanitizer is stateless; build it once and reuse it
                // for both the icon_picker control and the repeater dispatcher.
                $iconSanitizer = new \JkdToolkit\Modules\ThemeOptions\Sanitizers\IconPickerSanitizer(
                    $container->make(\JkdToolkit\Modules\ThemeOptions\IconPackRegistry::class)
                );

                $registry->register('icon_picker', $iconSanitizer);

                $registry->register('dimensions',   new \JkdToolkit\Modules\ThemeOptions\Sanitizers\DimensionsSanitizer());
                $registry->register('typography',   new \JkdToolkit\Modules\ThemeOptions\Sanitizers\TypographySanitizer());
                $registry->register('multi_select', new \JkdToolkit\Modules\ThemeOptions\Sanitizers\MultiSelectSanitizer());
                $registry->register('select2',      new \JkdToolkit\Modules\ThemeOptions\Sanitizers\Select2Sanitizer());
                $registry->register('gallery',      new \JkdToolkit\Modules\ThemeOptions\Sanitizers\GallerySanitizer());
                $registry->register('url',          new \JkdToolkit\Modules\ThemeOptions\Sanitizers\UrlSanitizer());
                $registry->register('choose',       new \JkdToolkit\Modules\ThemeOptions\Sanitizers\ChooseSanitizer());
                $registry->register('date',         new \JkdToolkit\Modules\ThemeOptions\Sanitizers\DateSanitizer());
                $registry->register('editor',       new \JkdToolkit\Modules\ThemeOptions\Sanitizers\EditorSanitizer());
                $registry->register('code',         new \JkdToolkit\Modules\ThemeOptions\Sanitizers\CodeSanitizer());

                // font_picker is contributed by the Fonts Library package.
                // Register its sanitizer only when that package is present.
                if (class_exists(\JkdToolkit\Modules\FontsLibrary\Sanitizers\FontPickerSanitizer::class)) {
                    $registry->register('font_picker', new \JkdToolkit\Modules\FontsLibrary\Sanitizers\FontPickerSanitizer());
                }

                // Repeater receives an inner-dispatcher that delegates
                // icon_picker rows to the icon sanitizer (built above).
                $registry->register(
                    'repeater',
                    new \JkdToolkit\Modules\ThemeOptions\Sanitizers\RepeaterSanitizer(
                        static function (string $type, mixed $value, array $fieldDef) use ($iconSanitizer) {
                            if ($type === 'icon_picker') {
                                $synthetic = new \JkdToolkit\Modules\ThemeOptions\ControlDefinition(
                                    id:      $fieldDef['id']      ?? 'icon',
                                    type:    'icon_picker',
                                    label:   $fieldDef['label']   ?? '',
                                    default: $fieldDef['default'] ?? '',
                                    extra:   $fieldDef['extra']   ?? [],
                                );
                                return $iconSanitizer->sanitize($value, $synthetic);
                            }
                            return null;
                        },
                    ),
                );

                return $registry;
            }
        );

        $container->singleton(
            \JkdToolkit\Modules\ThemeOptions\CssEmitters\EmitterRegistry::class,
            static function () {
                $registry = new \JkdToolkit\Modules\ThemeOptions\CssEmitters\EmitterRegistry();
                $registry->register('dimensions', new \JkdToolkit\Modules\ThemeOptions\CssEmitters\DimensionsEmitter());
                $registry->register('typography', new \JkdToolkit\Modules\ThemeOptions\CssEmitters\TypographyEmitter());
                $registry->register('font_picker', new \JkdToolkit\Modules\ThemeOptions\CssEmitters\FontPickerEmitter());
                return $registry;
            }
        );

        // ----- Misc services -------------------------------------------

        $container->singleton(
            \JkdToolkit\Services\NoticeService::class,
            static fn() => new \JkdToolkit\Services\NoticeService(
                (string) $container->make(\JkdToolkit\Config\ConfigManager::class)->get('source_id', ''),
                $container->make(\JkdToolkit\Config\ConfigManager::class),
            )
        );

        // Record theme/plugin update events in the notifications inbox (deduped,
        // permanent). No-op when module-notifications is absent.
        if (function_exists('add_action')) {
            add_action('admin_init', static function () use ($container): void {
                $container->make(\JkdToolkit\Services\NoticeService::class)->syncNotifications();
            });
        }

        // ----- REST controller -----------------------------------------

        // Route registry - modules push their route-registration callbacks
        // here from their own bootstrap.php; the orchestration block hooks
        // it to rest_api_init.
        $container->singleton(
            \JkdToolkit\Api\RestRouteRegistry::class,
            static fn() => new \JkdToolkit\Api\RestRouteRegistry()
        );

        // Abilities API + WP-CLI seams - modules push their registrations from
        // their own bootstrap.php (same pattern as RestRouteRegistry). Both
        // no-op when their host (Abilities API / WP-CLI) is absent.
        $container->singleton(
            \JkdToolkit\Api\AbilityRegistry::class,
            static fn() => new \JkdToolkit\Api\AbilityRegistry()
        );

        $container->singleton(
            \JkdToolkit\Cli\CliRegistry::class,
            static fn() => new \JkdToolkit\Cli\CliRegistry()
        );

        // Public product catalog reader (demos + integrations): no-auth, sends
        // only the public source_id (never the domain / purchase code). It is a
        // cache owner, so it clears itself on the caches/invalidate pass.
        $container->singleton(
            \JkdToolkit\Services\PublicCatalogClient::class,
            static fn() => new \JkdToolkit\Services\PublicCatalogClient(
                $container->make(\JkdToolkit\Config\ConfigManager::class),
            )
        );
        add_action('jkd-toolkit/caches/invalidate', static function () use ($container): void {
            $container->make(\JkdToolkit\Services\PublicCatalogClient::class)->flush();
        });

        // Endpoints with no natural module owner (ping, nonce, notices) live on
        // CoreRestController and are wired through the registry.
        $container->singleton(
            \JkdToolkit\Api\CoreRestController::class,
            static fn() => new \JkdToolkit\Api\CoreRestController(
                $container->make(\JkdToolkit\Services\NoticeService::class),
            )
        );

        $container->make(\JkdToolkit\Api\RestRouteRegistry::class)->add(
            static function (string $ns) use ($container): void {
                $controller = $container->make(\JkdToolkit\Api\CoreRestController::class);

                register_rest_route($ns, '/ping', [
                    'methods'             => 'GET',
                    'callback'            => [$controller, 'ping'],
                    'permission_callback' => '__return_true',
                ]);

                register_rest_route($ns, '/nonce', [
                    'methods'             => 'GET',
                    'callback'            => [$controller, 'freshNonce'],
                    'permission_callback' => [$controller, 'isLoggedIn'],
                ]);

                register_rest_route($ns, '/notices', [
                    'methods'             => 'GET',
                    'callback'            => [$controller, 'getNotices'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);

                register_rest_route($ns, '/notices/dismiss', [
                    'methods'             => 'POST',
                    'callback'            => [$controller, 'dismissNotice'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);
            }
        );

    },
    10,
    2,
);

/*
 * Orchestration callback - runs at priority 90, after every package's bindings
 * have landed in the container. Owns:
 *   1. Manual register() calls for services that aren't ModuleInterface.
 *   2. Mandatory + conditional module registrations on ModuleManager.
 *   3. Conditional fonts-library wiring.
 */
add_action(
    'jkd-toolkit/register_modules',
    /**
     * @param \JkdToolkit\Core\ModuleManager $manager
     * @param \JkdToolkit\Core\Container     $container
     */
    static function ($manager, $container): void {
        /** @var \JkdToolkit\Config\ConfigManager $config */
        $config = $container->make(\JkdToolkit\Config\ConfigManager::class);

        // ----- Manual register() pass ----------------------------------
        // Services that own their own hook registration (not ModuleInterface).

        /** @var \JkdToolkit\Core\HookManager $hooks */
        $hooks = $container->make(\JkdToolkit\Core\HookManager::class);

        // Core-owned infrastructure - always present.
        $container->make(\JkdToolkit\Api\RestRouteRegistry::class)->register($hooks);

        // Abilities API seam - no-ops on WP < 6.9.
        $container->make(\JkdToolkit\Api\AbilityRegistry::class)->register($hooks);

        // WP-CLI seam - no-ops outside a `wp` run.
        $container->make(\JkdToolkit\Cli\CliRegistry::class)->register($hooks);

        // Optional services - only register when the corresponding package is
        // installed. Each `has()` gate keys on a class the owning module binds.
        $proService = static function (string $abstract, string $method = 'register') use ($container): void {
            if ($container->has($abstract)) {
                $svc = $container->make($abstract);
                if (method_exists($svc, $method)) {
                    $svc->{$method}();
                }
            }
        };

        $proService(\JkdToolkit\Services\LicenseCronService::class);
        $proService(\JkdToolkit\Services\HealthCronService::class);
        $proService(\JkdToolkit\Services\UpdateService::class);

        // Admin shell - present in every build; check anyway.
        if ($container->has(\JkdToolkit\Assets\AssetManager::class)) {
            $container->make(\JkdToolkit\Assets\AssetManager::class)->register($hooks);
        }
        if ($container->has(\JkdToolkit\Admin\AdminPage::class)) {
            $container->make(\JkdToolkit\Admin\AdminPage::class)->register($hooks);
        }
        if ($container->has(\JkdToolkit\Admin\SubPageRegistry::class)) {
            $container->make(\JkdToolkit\Admin\SubPageRegistry::class)->register($hooks);
        }

        // ----- Module registration -------------------------------------

        $proModule = static function (string $abstract, ?callable $when = null) use ($container, $manager): void {
            if (!$container->has($abstract)) {
                return;
            }
            $module = $container->make($abstract);
            if ($when === null) {
                $manager->register($module);
            } else {
                $manager->registerIf($module, $when);
            }
        };

        // Mandatory modules (when present)
        $proModule(\JkdToolkit\Modules\License\LicenseModule::class);
        $proModule(\JkdToolkit\Modules\VersionControl\VersionControlModule::class);
        $proModule(\JkdToolkit\Modules\Settings\SettingsModule::class);

        // Feature modules - presence-only: a module is on iff its package is
        // bound into the container. $proModule() no-ops when the class is unbound.
        $proModule(\JkdToolkit\Modules\Changelog\ChangelogModule::class);
        $proModule(\JkdToolkit\Modules\ThemeOptions\ThemeOptionsModule::class);
        $proModule(\JkdToolkit\Modules\CustomFields\CustomFieldsModule::class);
        $proModule(\JkdToolkit\Modules\Blocks\BlocksModule::class);
        $proModule(\JkdToolkit\Modules\Integrations\IntegrationsModule::class);
        $proModule(\JkdToolkit\Modules\FontsLibrary\FontsLibraryModule::class);

        // Font-rendering infrastructure services - wired whenever the
        // fonts-library package is present.
        if ($container->has(\JkdToolkit\Modules\FontsLibrary\FontsLibraryModule::class)) {
            if ($container->has(\JkdToolkit\Modules\FontsLibrary\FontUsageTracker::class)) {
                $container->make(\JkdToolkit\Modules\FontsLibrary\FontUsageTracker::class)->register();
            }
            if ($container->has(\JkdToolkit\Modules\FontsLibrary\FontEnqueueService::class)) {
                $container->make(\JkdToolkit\Modules\FontsLibrary\FontEnqueueService::class)->register();
            }
        }
    },
    90,
    2,
);
