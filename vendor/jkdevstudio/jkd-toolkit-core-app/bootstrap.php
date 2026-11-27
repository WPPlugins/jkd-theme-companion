<?php
/**
 * core-app package bootstrap.
 *
 * The shared services of every build that runs the admin app (bundled theme,
 * free companion, Pro): the log, secrets, the Abilities seam, the public Hub
 * catalogue and the Hub outage guard, the admin notices and their REST routes,
 * the config keys and links only the app uses, and the module registration.
 * The free theme on its own ships without this package.
 */

declare(strict_types=1);

if (!defined('ABSPATH')) {
    return;
}
if (!\JkdToolkit\Bootstrap::beginModule('core-app')) {
    return;
}

// Config keys only the admin app uses. ConfigManager fires the schema action at
// the start of load(), before it reads the theme config.
add_action('jkd-toolkit/config/schema', [\JkdToolkit\Config\AppConfigSchema::class, 'apply']);

// Released integrations and products still call the control engine by its
// pre-1.5 names (JkdToolkit\Modules\ThemeOptions\...). Resolve them on a miss.
// First thing on register_modules it takes over again: an older consumer's
// Composer loader, prepended after this point, would otherwise serve its own
// copy of an old class, and with such a vendor present every old name is
// aliased up front (see OldNames::takeOver()).
\JkdToolkit\Controls\OldNames::register();
add_action('jkd-toolkit/register_modules', [\JkdToolkit\Controls\OldNames::class, 'takeOver'], PHP_INT_MIN, 0);

// Uninstall runs without booting the toolkit, so Theme::config() has no slug and
// every uploads folder would resolve to the fallback. Pin the real one first.
add_action(
    'jkd-toolkit/register_uninstall',
    static function ($registry, \JkdToolkit\Config\ConfigManager $config): void {
        \JkdToolkit\Services\UploadsPaths::pin((string) $config->get('slug', ''));
    },
    0,
    2,
);

// Hub cache transients carry the `JkdToolkit_hub_` / `JkdToolkit_rl_` prefixes;
// the options API has no glob, so a direct query wipes them on uninstall.
add_action(
    'jkd-toolkit/register_uninstall',
    static function (\JkdToolkit\Core\UninstallRegistry $registry): void {
        $registry->add('core-app', static function (): void {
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

// Hub outage guard: one rule on the WP HTTP API for every request to the Hub.
// See HubCircuitBreaker.
\JkdToolkit\Services\HubCircuitBreaker::register();

add_action(
    'jkd-toolkit/register_modules',
    /**
     * @param \JkdToolkit\Core\ModuleManager $manager
     * @param \JkdToolkit\Core\Container     $container
     */
    static function ($manager, $container): void {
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

        // The control engine's pre-1.5 container keys, for module code built on
        // an older toolkit that asks for them by their old names.
        foreach (['IconPackRegistry', 'Sanitizers\\SanitizerRegistry', 'Sanitizers\\FieldPipeline', 'CssEmitters\\EmitterRegistry'] as $name) {
            $container->singleton(
                'JkdToolkit\\Modules\\ThemeOptions\\' . $name,
                static fn() => $container->make('JkdToolkit\\Controls\\' . $name)
            );
        }

        // WP-CLI seam - modules push their commands from their own bootstrap.php
        // (same pattern as RestRouteRegistry); a no-op outside a `wp` run.
        $container->singleton(
            \JkdToolkit\Cli\CliRegistry::class,
            static fn() => new \JkdToolkit\Cli\CliRegistry()
        );

        // Abilities API seam - modules push their registrations from their own
        // bootstrap.php; a no-op on WP < 6.9.
        $container->singleton(
            \JkdToolkit\Api\AbilityRegistry::class,
            static fn() => new \JkdToolkit\Api\AbilityRegistry()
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

        // Admin notices: the update-event inbox sync and the REST controller
        // behind /notices.
        $container->singleton(
            \JkdToolkit\Services\NoticeService::class,
            static fn() => new \JkdToolkit\Services\NoticeService(
                $container->make(\JkdToolkit\Config\ConfigManager::class),
            )
        );
        add_action('admin_init', static function () use ($container): void {
            $container->make(\JkdToolkit\Services\NoticeService::class)->syncNotifications();
        });

        $container->singleton(
            \JkdToolkit\Api\CoreRestController::class,
            static fn() => new \JkdToolkit\Api\CoreRestController(
                $container->make(\JkdToolkit\Services\NoticeService::class),
            )
        );

        // The links only the app uses join the set LinksResolver builds.
        add_filter('jkd-toolkit/links/resolved', static fn(array $links): array => \JkdToolkit\Admin\AppLinks::extend(
            $links,
            $container->make(\JkdToolkit\Config\ConfigManager::class),
        ));
    },
    // Before the modules (priority 10): they resolve these while registering,
    // and no module requires this package, so its file may load after theirs.
    5,
    2,
);

// Endpoints with no module owner (ping, nonce, notices). After core binds the
// route registry at priority 10.
add_action(
    'jkd-toolkit/register_modules',
    static function ($manager, $container): void {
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
    11,
    2,
);

// The Customizer's CLI command, abilities and SPA reset route. The Customizer
// module binds its service at priority 10; package order is not guaranteed, so
// the check runs here, after it.
add_action(
    'jkd-toolkit/register_modules',
    static function ($manager, $container): void {
        if (!$container->has(\JkdToolkit\Services\CustomizerService::class)) {
            return;
        }
        $service = static fn() => $container->make(\JkdToolkit\Services\CustomizerService::class);

        $container->make(\JkdToolkit\Cli\CliRegistry::class)->add(
            static function () use ($service): void {
                \WP_CLI::add_command('jkd-toolkit customizer', new \JkdToolkit\Cli\CustomizerCli($service()));
            }
        );

        $container->make(\JkdToolkit\Api\AbilityRegistry::class)->add(
            static function () use ($service): void {
                (new \JkdToolkit\Abilities\CustomizerAbilities($service()))->register();
            }
        );

        // POST /customizer/reset: the SPA-side alias of the native Customizer
        // "Reset to defaults" control, shown on the Theme Options Advanced page.
        $container->make(\JkdToolkit\Api\RestRouteRegistry::class)->add(
            static function (string $ns) use ($service): void {
                $controller = new \JkdToolkit\Api\Rest\CustomizerRestController($service());
                register_rest_route($ns, '/customizer/reset', [
                    'methods'             => 'POST',
                    'callback'            => [$controller, 'reset'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);
            }
        );
    },
    12,
    2,
);

/*
 * Module registration - runs at priority 90, after every package's bindings
 * have landed in the container. Registers the services that own their hooks and
 * the modules on ModuleManager. Each `has()` gate keys on a class the owning
 * package binds, so a package that is not installed is skipped.
 */
add_action(
    'jkd-toolkit/register_modules',
    /**
     * @param \JkdToolkit\Core\ModuleManager $manager
     * @param \JkdToolkit\Core\Container     $container
     */
    static function ($manager, $container): void {
        /** @var \JkdToolkit\Core\HookManager $hooks */
        $hooks = $container->make(\JkdToolkit\Core\HookManager::class);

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

add_action(
    'jkd-toolkit/register_modules',
    static function ($manager, $container): void {
        $hooks = $container->make(\JkdToolkit\Core\HookManager::class);
        $container->make(\JkdToolkit\Api\AbilityRegistry::class)->register($hooks);
        // WP-CLI seam - no-ops outside a `wp` run.
        $container->make(\JkdToolkit\Cli\CliRegistry::class)->register($hooks);
    },
    90,
    2,
);
