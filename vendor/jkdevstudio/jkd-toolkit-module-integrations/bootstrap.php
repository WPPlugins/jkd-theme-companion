<?php
/**
 * module-integrations bootstrap (base tier).
 *
 * Wires the Integrations registrar + module + the base REST surface
 * (list + toggle). Integrations themselves are registered from outside via
 * the `jkd-toolkit/integrations/register` filter - no integration descriptors
 * ship with the toolkit here; built-in (native) ones are registered by
 * their own base modules (e.g. module-i18n -> WPML / Polylang).
 *
 * A Hub-distributed `external` descriptor is checked against the slugs the Hub
 * links to this product (`jkd-toolkit/integrations/hub_confirmed`, answered by
 * PublicCatalogSource here and by the Pro module-integrations-hub catalogue on
 * top): unconfirmed it reads as `unsupported`, or offline while the Hub has
 * never answered. Hub packages install only through the Pro package; the base
 * routes install wp.org-hosted integrations. See `docs/design/integrations.md`.
 */

declare(strict_types=1);

if (!defined('ABSPATH')) {
    return;
}
if (!\JkdToolkit\Bootstrap::beginModule('integrations')) {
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
            \JkdToolkit\Modules\Integrations\IntegrationsRegistrar::class,
            static fn() => new \JkdToolkit\Modules\Integrations\IntegrationsRegistrar(),
        );

        $container->singleton(
            \JkdToolkit\Modules\Integrations\IntegrationsStorage::class,
            static fn() => new \JkdToolkit\Modules\Integrations\IntegrationsStorage(
                $container->make(\JkdToolkit\Config\ConfigManager::class),
            )
        );

        // The base installer plus the progress trail and state reads. Bound only where
        // the plugin installer package is loaded (the theme carries it).
        if (class_exists(\JkdToolkit\Modules\PluginInstaller\PluginInstaller::class)) {
            $container->singleton(
                \JkdToolkit\Modules\Integrations\ManagedPluginInstaller::class,
                static fn() => new \JkdToolkit\Modules\Integrations\ManagedPluginInstaller(
                    $container->has(\JkdToolkit\Services\LogService::class)
                        ? $container->make(\JkdToolkit\Services\LogService::class)
                        : null
                )
            );
        }

        $container->singleton(
            \JkdToolkit\Modules\Integrations\IntegrationsModule::class,
            static fn() => new \JkdToolkit\Modules\Integrations\IntegrationsModule(
                $container->make(\JkdToolkit\Modules\Integrations\IntegrationsRegistrar::class),
                $container->make(\JkdToolkit\Modules\Integrations\IntegrationsStorage::class),
                // ManagedPluginInstaller drives install/activate/remove; absent
                // when no loaded consumer carries module-plugin-installer.
                $container->has(\JkdToolkit\Modules\Integrations\ManagedPluginInstaller::class)
                    ? $container->make(\JkdToolkit\Modules\Integrations\ManagedPluginInstaller::class)
                    : null,
            )
        );

        // Public Hub catalogue source (base/Lite): surfaces the no-auth public
        // integrations catalogue into the registry. Always registered, Pro
        // included: the Pro Hub layer overlays its authorized data onto these
        // entries (a later filter priority) instead of replacing the source.
        (new \JkdToolkit\Modules\Integrations\PublicCatalogSource(
            $container->make(\JkdToolkit\Services\PublicCatalogClient::class),
        ))->register();

        // An integration the Hub does not link to this theme reads as off through
        // \JkdToolkit\Theme::setting('integrations.<slug>'), which is what every
        // integration plugin checks before it does anything.
        add_filter('jkd-toolkit/integrations/read_enabled', static function ($enabled, $slug) use ($container) {
            return $container->make(\JkdToolkit\Modules\Integrations\IntegrationsModule::class)
                ->isUnsupported((string) $slug) ? false : $enabled;
        }, 10, 2);

        // Demo import reads and installs a pack's required integrations through
        // these two filters, so it never depends on this module being present.
        add_filter('jkd-toolkit/demo_import/integrations', static function () use ($container): array {
            return $container->make(\JkdToolkit\Modules\Integrations\IntegrationsModule::class)->demoRequirementRows();
        });
        add_filter('jkd-toolkit/demo_import/ensure_integration', static function ($result, $slug, $mayInstall = true) use ($container) {
            return $container->make(\JkdToolkit\Modules\Integrations\IntegrationsModule::class)
                ->ensureActive((string) $slug, (bool) $mayInstall);
        }, 10, 3);

        // A manual refresh (either the base or the Pro route) must drop the
        // 6h-cached PUBLIC catalogue too - otherwise an integration deleted on
        // the Hub keeps showing (as a gated public entry) until that TTL lapses.
        // The Pro refresh fires this action; the base route flushes directly.
        add_action('jkd-toolkit/integrations/refresh', static function () use ($container): void {
            if ($container->has(\JkdToolkit\Services\PublicCatalogClient::class)) {
                $container->make(\JkdToolkit\Services\PublicCatalogClient::class)->flush();
            }
        });

        // ----- REST endpoints owned by this module (base) -----------------
        // list + toggle + the PUBLIC-catalogue install/remove/refresh flow.
        // (Theme-declared externals + the AUTHORIZED catalogue live in Pro.)

        $container->singleton(
            \JkdToolkit\Modules\Integrations\Rest\IntegrationsRestController::class,
            static fn() => new \JkdToolkit\Modules\Integrations\Rest\IntegrationsRestController(
                $container->make(\JkdToolkit\Modules\Integrations\IntegrationsModule::class),
                $container->make(\JkdToolkit\Modules\Integrations\IntegrationsRegistrar::class),
                $container->has(\JkdToolkit\Modules\Integrations\ManagedPluginInstaller::class)
                    ? $container->make(\JkdToolkit\Modules\Integrations\ManagedPluginInstaller::class)
                    : null,
                $container->make(\JkdToolkit\Services\PublicCatalogClient::class),
                $container->has(\JkdToolkit\Support\Contracts\LicenseGateInterface::class)
                    ? $container->make(\JkdToolkit\Support\Contracts\LicenseGateInterface::class)
                    : null,
            )
        );

        $container->make(\JkdToolkit\Api\RestRouteRegistry::class)->add(
            static function (string $ns) use ($container): void {
                $controller = $container->make(
                    \JkdToolkit\Modules\Integrations\Rest\IntegrationsRestController::class
                );

                $slugArg = [
                    'required'          => true,
                    'sanitize_callback' => 'sanitize_key',
                    'validate_callback' => static fn($v) => (bool) preg_match('/^[a-z0-9_-]+$/', $v),
                ];

                // Capability-only (NOT license-gated): the Integrations page is
                // base and must list/toggle built-in integrations in a free /
                // unlicensed install. Hub catalogue integrations are listed
                // locked; their install/activate routes (Pro) ARE licensed.
                register_rest_route($ns, '/integrations', [
                    'methods'             => 'GET',
                    'callback'            => [$controller, 'list'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);

                // Every WRITE path carries the tier check as well. The guard is
                // per ROW: a marketplace key keeps the integrations
                // Hub marked for it, and only a withheld (`gated`) slug is
                // refused - by name, not as "unknown integration".
                register_rest_route($ns, '/integrations/(?P<slug>[a-z0-9_-]+)/toggle', [
                    'methods'             => 'POST',
                    'callback'            => [$controller, 'toggle'],
                    'permission_callback' => [$controller, 'checkRowIncluded'],
                    'args'                => [
                        'slug'    => $slugArg,
                        'enabled' => ['required' => true, 'type' => 'boolean'],
                    ],
                ]);

                // Remove the integration's own plugin while it is off - in every
                // build: the Pro Hub layer has no remove route of its own.
                register_rest_route($ns, '/integrations/(?P<slug>[a-z0-9_-]+)/remove', [
                    'methods'             => 'POST',
                    'callback'            => [$controller, 'remove'],
                    'permission_callback' => [$controller, 'checkRowIncluded'],
                    'args'                => ['slug' => $slugArg],
                ]);

                // Public-catalogue lifecycle (free integrations): install +
                // activate, poll progress, and re-sync. Only
                // when the Pro Hub layer is ABSENT - it owns these paths
                // (authorized catalogue) in a Pro build, so we must not collide.
                if (!class_exists(\JkdToolkit\Modules\Integrations\Hub\IntegrationsCatalogService::class)) {
                    register_rest_route($ns, '/integrations/(?P<slug>[a-z0-9_-]+)/install', [
                        'methods'             => 'POST',
                        'callback'            => [$controller, 'install'],
                        'permission_callback' => [$controller, 'checkRowIncluded'],
                        'args'                => ['slug' => $slugArg],
                    ]);

                    register_rest_route($ns, '/integrations/(?P<slug>[a-z0-9_-]+)/install/progress', [
                        'methods'             => 'GET',
                        'callback'            => [$controller, 'installProgress'],
                        'permission_callback' => [$controller, 'checkNonce'],
                        'args'                => ['slug' => $slugArg],
                    ]);

                    register_rest_route($ns, '/integrations/refresh', [
                        'methods'             => 'POST',
                        'callback'            => [$controller, 'refresh'],
                        // Fetches the public catalogue on demand: site admins only.
                        'permission_callback' => [$controller, 'checkSiteAdmin'],
                    ]);
                }
            }
        );

        // --- Abilities API: integrations list/toggle -----------------------
        $container->make(\JkdToolkit\Api\AbilityRegistry::class)->add(
            static function () use ($container): void {
                (new \JkdToolkit\Modules\Integrations\Abilities\IntegrationsAbilities(
                    $container->make(\JkdToolkit\Modules\Integrations\IntegrationsModule::class)
                ))->register();
            }
        );

        // --- WP-CLI: wp jkd-toolkit integrations list|toggle --------------------
        $container->make(\JkdToolkit\Cli\CliRegistry::class)->add(
            static function () use ($container): void {
                \WP_CLI::add_command(
                    'jkd-toolkit integrations',
                    new \JkdToolkit\Modules\Integrations\Cli\IntegrationsCli(
                        $container->make(\JkdToolkit\Modules\Integrations\IntegrationsModule::class)
                    )
                );
            }
        );

        // Export Data extension point - the Integrations section registers the
        // toggle map so a backup round-trips it.
        $storage = $container->make(\JkdToolkit\Modules\Integrations\IntegrationsStorage::class);
        add_filter(
            'jkd-toolkit/backup/sections',
            static function (array $sections) use ($storage): array {
                $sections['integrations'] = [
                    'label'  => __('Integrations', 'jkd-toolkit'),
                    'export' => static fn(): array => $storage->getAll(),
                    'import' => static function (array $data) use ($storage): void {
                        foreach ($data as $slug => $enabled) {
                            $storage->setEnabled((string) $slug, (bool) $enabled);
                        }
                    },
                ];
                return $sections;
            },
            10,
            1,
        );
    },
    10,
    2,
);
