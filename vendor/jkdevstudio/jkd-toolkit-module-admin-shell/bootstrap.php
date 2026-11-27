<?php
/**
 * module-admin-shell bootstrap.
 *
 * Binds {@see \JkdToolkit\Assets\AssetManager} (Vite-built React shell asset
 * enqueueing + bootstrap data injection), {@see \JkdToolkit\Admin\AdminPage}
 * (top-level WP admin menu + page shell) and {@see \JkdToolkit\Admin\SubPageRegistry}
 * (the submenus). All three are registered as non-module hook owners by
 * core-app's `bootstrap.php` via `$container->make(...)->register($hooks)`.
 * Also owns the per-user promo dismissals (`POST /dismissals`).
 */

declare(strict_types=1);

if (!defined('ABSPATH')) {
    return;
}
if (!\JkdToolkit\Bootstrap::beginModule('admin-shell')) {
    return;
}

// Pro-feature teaser declarations, shipped as `proTeasers` only when the License
// module is absent. The shared upgrade screen (ProFeatureScreen) reads an entry's
// label when it has no built-in details for the locked feature.
add_filter('jkd-toolkit/pro_teasers', static function (array $teasers): array {
    // Version Control - locked entry routing to the shared upgrade screen.
    $teasers[] = [
        'id'       => 'version-control',
        'label'    => 'Version Control',
        'icon'     => 'History',
        'order'    => 25,
        'requires' => 'version-control',
    ];

    // Integrations - locked entry routing to the shared upgrade screen.
    $teasers[] = [
        'id'       => 'integrations',
        'label'    => 'Integrations',
        'icon'     => 'Puzzle',
        'order'    => 30,
        'requires' => 'integrations',
    ];

    return $teasers;
});

add_action(
    'jkd-toolkit/register_modules',
    /**
     * @param \JkdToolkit\Core\ModuleManager $manager
     * @param \JkdToolkit\Core\Container     $container
     */
    static function ($manager, $container): void {
        $container->singleton(
            \JkdToolkit\Assets\AssetManager::class,
            static fn() => new \JkdToolkit\Assets\AssetManager(
                $container->make(\JkdToolkit\Config\ConfigManager::class),
                $container->has(\JkdToolkit\Services\ItemInfoService::class)
                    ? $container->make(\JkdToolkit\Services\ItemInfoService::class)
                    : null,
                $container->has(\JkdToolkit\Controls\IconPackRegistry::class)
                    ? $container->make(\JkdToolkit\Controls\IconPackRegistry::class)
                    : null,
                $container->make(\JkdToolkit\Admin\LinksResolver::class),
                $container->has(\JkdToolkit\Admin\DismissalService::class)
                    ? $container->make(\JkdToolkit\Admin\DismissalService::class)
                    : null,
            )
        );

        $container->singleton(
            \JkdToolkit\Admin\AdminPage::class,
            static fn() => new \JkdToolkit\Admin\AdminPage(
                $container->make(\JkdToolkit\Config\ConfigManager::class),
            )
        );

        $container->singleton(
            \JkdToolkit\Admin\SubPageRegistry::class,
            static fn() => new \JkdToolkit\Admin\SubPageRegistry(
                $container->make(\JkdToolkit\Admin\AdminPage::class),
                $container->make(\JkdToolkit\Config\ConfigManager::class),
                $container,
            )
        );

        // The top-level Customizer pages (panels + panel-less sections, each with icon,
        // description and a native-Customizer deep-link) for the SPA, which renders them
        // as hotlinks in the gated Theme Options sidebar and as dashboard Quick Actions
        // tiles - but ONLY when the Theme Options module is absent (it branches on that
        // itself). Empty when the theme declared none.
        add_filter(
            'jkd-toolkit/admin/bootstrap_data',
            static function (array $data) use ($container): array {
                $data['customizer_pages'] = $container->has(\JkdToolkit\Services\CustomizerService::class)
                    ? $container->make(\JkdToolkit\Services\CustomizerService::class)->topLevelPages()
                    : [];
                return $data;
            },
            10,
            1,
        );

        // ----- Promo dismissals --------------------------------------
        // One per-user list of dismissed surface keys, shipped to the SPA as
        // window.__JKD_TOOLKIT__.dismissed. The REST endpoint below is the
        // write; each surface hides itself client-side once its key is listed.

        $container->singleton(
            \JkdToolkit\Admin\DismissalService::class,
            static fn() => new \JkdToolkit\Admin\DismissalService(),
        );

        $container->singleton(
            \JkdToolkit\Admin\DismissalRestController::class,
            static fn() => new \JkdToolkit\Admin\DismissalRestController(
                $container->make(\JkdToolkit\Admin\DismissalService::class),
            )
        );

        $container->make(\JkdToolkit\Api\RestRouteRegistry::class)->add(
            static function (string $ns) use ($container): void {
                $controller = $container->make(\JkdToolkit\Admin\DismissalRestController::class);

                register_rest_route($ns, '/dismissals', [
                    'methods'             => 'POST',
                    'callback'            => [$controller, 'dismiss'],
                    'permission_callback' => [$controller, 'checkNonce'],
                ]);
            }
        );
    },
    10,
    2,
);

// Uninstall: drop the per-user dismissed-surfaces list for every user.
add_action(
    'jkd-toolkit/register_uninstall',
    static function (\JkdToolkit\Core\UninstallRegistry $registry): void {
        $registry->add('dismissals', static function (): void {
            if (function_exists('delete_metadata')) {
                delete_metadata('user', 0, \JkdToolkit\Admin\DismissalService::META_KEY, '', true);
            }
        });
    },
    10,
    2,
);
