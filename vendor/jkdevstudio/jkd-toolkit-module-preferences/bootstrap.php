<?php
/**
 * module-preferences bootstrap.
 *
 * Binds {@see \JkdToolkit\Modules\Settings\SettingsModule} - a schema-driven
 * preferences host. Other modules add their own settings via the
 * `jkd-toolkit/preferences/register` filter.
 */

declare(strict_types=1);

if (!defined('ABSPATH')) {
    return;
}
if (!\JkdToolkit\Bootstrap::beginModule('preferences')) {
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
            \JkdToolkit\Modules\Settings\SettingsModule::class,
            static fn() => new \JkdToolkit\Modules\Settings\SettingsModule(
                $container->make(\JkdToolkit\Config\ConfigManager::class),
            )
        );

        $container->singleton(
            \JkdToolkit\Modules\Settings\Rest\PreferencesRestController::class,
            static fn() => new \JkdToolkit\Modules\Settings\Rest\PreferencesRestController(
                $container->make(\JkdToolkit\Modules\Settings\SettingsModule::class),
                $container->make(\JkdToolkit\Config\ConfigManager::class),
            )
        );

        // The two manual refresh passes - capability-gated, not license-gated.
        // They fire `jkd-toolkit/caches/invalidate` and `jkd-toolkit/css/regenerate`;
        // each owner clears its own store off the hook it cares about.
        $container->singleton(
            \JkdToolkit\Api\Rest\CachesRestController::class,
            static fn() => new \JkdToolkit\Api\Rest\CachesRestController(),
        );

        // Ability: the same cache-refresh pass the Preferences page runs, sharing
        // its lock and throttle so the two cannot overlap.
        $container->singleton(
            \JkdToolkit\Abilities\CachesAbilities::class,
            static fn() => new \JkdToolkit\Abilities\CachesAbilities(),
        );
        $container->make(\JkdToolkit\Api\AbilityRegistry::class)->add(
            static function () use ($container): void {
                $container->make(\JkdToolkit\Abilities\CachesAbilities::class)->register();
            }
        );

        $container->make(\JkdToolkit\Api\RestRouteRegistry::class)->add(
            static function (string $ns) use ($container): void {
                $controller = $container->make(
                    \JkdToolkit\Modules\Settings\Rest\PreferencesRestController::class
                );

                register_rest_route($ns, '/settings', [
                    'methods'             => 'GET',
                    'callback'            => [$controller, 'get'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);

                register_rest_route($ns, '/settings', [
                    'methods'             => 'POST',
                    'callback'            => [$controller, 'update'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);

                // Danger Zone - purge all toolkit data (site admins only).
                register_rest_route($ns, '/reset-framework', [
                    'methods'             => 'POST',
                    'callback'            => [$controller, 'resetFramework'],
                    'permission_callback' => [$controller, 'checkSiteAdmin'],
                ]);

                // Cache invalidation (edit_theme_options gated, no license check).
                $caches = $container->make(\JkdToolkit\Api\Rest\CachesRestController::class);
                register_rest_route($ns, '/caches/invalidate', [
                    'methods'             => 'POST',
                    'callback'            => [$caches, 'invalidate'],
                    'permission_callback' => [$caches, 'checkNonce'],
                ]);

                // Rebuild the generated front-end CSS. Local pass, own lock and
                // throttle - a broken layout must not wait on a Hub round trip.
                register_rest_route($ns, '/css/regenerate', [
                    'methods'             => 'POST',
                    'callback'            => [$caches, 'regenerateCss'],
                    'permission_callback' => [$caches, 'checkNonce'],
                ]);
            }
        );

        // Advanced preferences. Registered unconditionally (no license gate):
        //   - cache_ttl: how long cached responses live (hours). Read by the
        //     caching layer when present; harmless when absent.
        //   - cleanup_on_uninstall: whether deleting the companion or Pro plugin
        //     also purges every option, transient and cron event (a deleted theme
        //     runs no code, so it cannot clean up). Read at uninstall
        //     time by Bootstrap::uninstall(). Default OFF (preserve) so a
        //     reinstall keeps the user's setup; the Danger Zone reset always
        //     purges regardless of this flag.
        add_filter('jkd-toolkit/preferences/register', static function (array $schema): array {
            $schema[] = [
                'id'          => 'cache_ttl',
                'type'        => 'integer',
                'group'       => 'Advanced',
                'label'       => __('Cache duration', 'jkd-toolkit'),
                'description' => __('How long demos and product info are kept before a fresh check.', 'jkd-toolkit'),
                'default'     => 12,   // hours
                'min'         => 6,
                'max'         => 24,
                'step'        => 1,
                'unit'        => __('hours', 'jkd-toolkit'),
                'help'        => __('6 to 24 hours. Default is 12.', 'jkd-toolkit'),
            ];
            $schema[] = [
                'id'          => 'cleanup_on_uninstall',
                'type'        => 'bool',
                'group'       => 'Advanced',
                'label'       => __('Remove everything when uninstalling', 'jkd-toolkit'),
                'description' => __('Deletes all saved settings when you delete the plugin. Deleting the theme keeps them.', 'jkd-toolkit'),
                'default'     => false,
            ];
            // Demo-only, reflected-input switch. When ON (frontend only), the theme
            // read facades let a URL param override their value, e.g.
            // ?jkd_demo[to][main-copyright]=Hello - handy for showcasing different
            // customization on a demo site. Never enable on a production content site.
            $schema[] = [
                'id'          => 'demo_query_overrides',
                'type'        => 'bool',
                'group'       => 'Advanced',
                'label'       => __('Demo preview links', 'jkd-toolkit'),
                'description' => __('Preview other settings from a link without saving them. For demo sites.', 'jkd-toolkit'),
                'default'     => false,
            ];
            return $schema;
        });
    },
    10,
    2,
);
