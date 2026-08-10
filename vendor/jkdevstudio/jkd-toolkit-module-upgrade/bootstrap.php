<?php
/**
 * module-upgrade bootstrap.
 *
 * Binds UpgradeModule and registers the marketing "Upgrade" WP submenu.
 * Active only when the License module is absent.
 */

declare(strict_types=1);

if (!defined('ABSPATH')) {
    return;
}
if (!\JkdToolkit\Bootstrap::beginModule('upgrade')) {
    return;
}

add_action(
    'jkd-toolkit/register_modules',
    static function ($manager, $container): void {
        // Bind only when the License module is absent.
        if (class_exists(\JkdToolkit\Modules\License\LicenseModule::class)) {
            return;
        }

        $container->singleton(
            \JkdToolkit\Modules\Upgrade\UpgradeModule::class,
            static fn() => new \JkdToolkit\Modules\Upgrade\UpgradeModule(
                $container->make(\JkdToolkit\Config\ConfigManager::class)
            )
        );
    },
    10,
    2,
);

// Own the marketing "Upgrade" WP submenu. Added only when the License module is
// absent, so no show_if closure is needed.
add_filter('jkd-toolkit/admin/subpages', static function (array $subpages, $container = null): array {
    if (class_exists(\JkdToolkit\Modules\License\LicenseModule::class)) {
        return $subpages;
    }
    $subpages['upgrade'] = [
        'menu_title'    => __('Upgrade', 'jkd-toolkit'),
        'page_title'    => __('Upgrade', 'jkd-toolkit'),
        'startup_route' => '/upgrade',
        'order'         => 100,
    ];
    return $subpages;
}, 10, 2);
