<?php
/**
 * module-lite-bridge bootstrap.
 *
 * Backend-only extension host that contributes cross-cutting glue through
 * public extension points (filters/actions). It owns no feature of its own and
 * currently only binds its presence marker (slug `lite_bridge`).
 */

declare(strict_types=1);

if (!defined('ABSPATH')) {
    return;
}
if (!\JkdToolkit\Bootstrap::beginModule('lite-bridge')) {
    return;
}

add_action(
    'jkd-toolkit/register_modules',
    static function ($manager, $container): void {
        // Container marker - presence drives the `lite_bridge` slug in
        // AvailableModulesRegistry.
        $container->singleton(
            \JkdToolkit\Modules\LiteBridge\LiteBridgeModule::class,
            static fn() => new \JkdToolkit\Modules\LiteBridge\LiteBridgeModule()
        );
    },
    10,
    2,
);
