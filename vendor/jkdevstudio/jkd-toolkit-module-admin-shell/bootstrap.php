<?php
/**
 * module-admin-shell bootstrap.
 *
 * Binds {@see \JkdToolkit\Assets\AssetManager} (Vite-built React shell asset
 * enqueueing + bootstrap data injection) and {@see \JkdToolkit\Admin\AdminPage}
 * (top-level WP admin menu + page shell). Both are registered as
 * non-module hook owners by core's orchestration via
 * `$container->make(...)->register($hooks)`.
 */

declare(strict_types=1);

if (!defined('ABSPATH')) {
    return;
}
if (!\JkdToolkit\Bootstrap::beginModule('admin-shell')) {
    return;
}

// Pro-feature teaser declarations (free edition only). Each Pro feature whose
// package is absent from the free bundle is advertised here as a locked sidebar
// teaser routing to the shared upgrade screen. When the module IS present the
// frontend de-dupes the teaser by matching its id against available_modules.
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
            \JkdToolkit\Admin\LinksResolver::class,
            static fn() => new \JkdToolkit\Admin\LinksResolver(
                $container->make(\JkdToolkit\Config\ConfigManager::class),
                $container->has(\JkdToolkit\Services\ItemInfoService::class)
                    ? $container->make(\JkdToolkit\Services\ItemInfoService::class)
                    : null,
            )
        );

        $container->singleton(
            \JkdToolkit\Assets\AssetManager::class,
            static fn() => new \JkdToolkit\Assets\AssetManager(
                $container->make(\JkdToolkit\Config\ConfigManager::class),
                $container->has(\JkdToolkit\Services\ItemInfoService::class)
                    ? $container->make(\JkdToolkit\Services\ItemInfoService::class)
                    : null,
                $container->has(\JkdToolkit\Modules\ThemeOptions\IconPackRegistry::class)
                    ? $container->make(\JkdToolkit\Modules\ThemeOptions\IconPackRegistry::class)
                    : null,
                $container->make(\JkdToolkit\Admin\LinksResolver::class),
                $container->has(\JkdToolkit\Admin\UpgradeCtaDismissalService::class)
                    ? $container->make(\JkdToolkit\Admin\UpgradeCtaDismissalService::class)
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

        // ----- Upgrade-to-Pro Promo Bar dismissal --------------------
        // Content comes from window.__JKD_TOOLKIT__.upgradeCta (set by
        // AssetManager from upgrade_cta config). The REST endpoint below is the
        // per-user dismissal write; bar visibility is computed client-side.

        $container->singleton(
            \JkdToolkit\Admin\UpgradeCtaDismissalService::class,
            static fn() => new \JkdToolkit\Admin\UpgradeCtaDismissalService(),
        );

        // ----- Native install-prompt notice -------------------------
        // Surfaces the install prompt in WordPress's native notice zone on admin
        // screens outside the SPA. Self-gated: freemium -> install Lite; bundled
        // (license active, no Companion) -> install the Companion.
        $container->singleton(
            \JkdToolkit\Admin\InstallPromptNotice::class,
            static fn() => new \JkdToolkit\Admin\InstallPromptNotice($container),
        );

        add_action('admin_init', static function () use ($container): void {
            $container->make(\JkdToolkit\Admin\InstallPromptNotice::class)->handleDismiss();
        });

        add_action('admin_notices', static function () use ($container): void {
            $container->make(\JkdToolkit\Admin\InstallPromptNotice::class)->render();
        });

        $container->singleton(
            \JkdToolkit\Admin\UpgradeCtaRestController::class,
            static fn() => new \JkdToolkit\Admin\UpgradeCtaRestController(
                $container->make(\JkdToolkit\Admin\UpgradeCtaDismissalService::class),
            )
        );

        $container->make(\JkdToolkit\Api\RestRouteRegistry::class)->add(
            static function (string $ns) use ($container): void {
                $controller = $container->make(\JkdToolkit\Admin\UpgradeCtaRestController::class);

                register_rest_route($ns, '/upgrade-cta/dismiss', [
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
