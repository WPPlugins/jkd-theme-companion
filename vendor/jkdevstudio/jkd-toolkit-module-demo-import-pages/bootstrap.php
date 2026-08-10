<?php
/**
 * module-demo-import-pages bootstrap.
 *
 * Add-on that enables the `pages` demo-import content type. Registers the type
 * into the shared {@see \JkdToolkit\Demo\DemoTypeRegistry} and binds a presence
 * marker so the SPA shows the Pages rail item + gallery. The import/export
 * engine lives in the base module-demo-import; this package only enables the type.
 */

declare(strict_types=1);

if (!defined('ABSPATH')) {
    return;
}
if (!\JkdToolkit\Bootstrap::beginModule('demo-import-pages')) {
    return;
}

add_action(
    'jkd-toolkit/register_modules',
    static function ($manager, $container): void {
        // Presence marker for AvailableModulesRegistry (slug `demo_import_pages`).
        $container->singleton(
            \JkdToolkit\Demo\Pages\PagesModule::class,
            static fn() => new \JkdToolkit\Demo\Pages\PagesModule(),
        );

        // Enable the `pages` type (carries required_plugins / required_integrations).
        if ($container->has(\JkdToolkit\Demo\DemoTypeRegistry::class)) {
            $container->make(\JkdToolkit\Demo\DemoTypeRegistry::class)->register('pages', true);
        }
    },
    10,
    2,
);
