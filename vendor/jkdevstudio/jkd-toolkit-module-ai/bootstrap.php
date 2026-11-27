<?php
/**
 * module-ai bootstrap: the AI page shell and the `jkd-toolkit/get-status`
 * ability. The MCP layer lives in module-mcp (Pro only).
 *
 *   - AIModule      -> marker (drives the `ai` slug = the AI page shell).
 *   - StatusAbility -> registers the `jkd-toolkit/get-status` core Ability
 *                      (guarded by function_exists('wp_register_ability')).
 */

declare(strict_types=1);

if (!defined('ABSPATH')) {
    return;
}
if (!\JkdToolkit\Bootstrap::beginModule('ai')) {
    return;
}

add_action(
    'jkd-toolkit/register_modules',
    /**
     * @param \JkdToolkit\Core\ModuleManager $manager
     * @param \JkdToolkit\Core\Container     $container
     */
    static function ($manager, $container): void {
        // Container marker - presence drives the `ai` slug in AvailableModulesRegistry.
        $container->singleton(
            \JkdToolkit\Modules\AI\AIModule::class,
            static fn() => new \JkdToolkit\Modules\AI\AIModule()
        );

        // --- Abilities API: jkd-toolkit/get-status ------------------------------
        // The shared `jkd-toolkit` category + the init-hook wiring are owned by the
        // core-app AbilityRegistry; this module just pushes its ability callback.
        $container->singleton(
            \JkdToolkit\Modules\AI\StatusAbility::class,
            static fn() => new \JkdToolkit\Modules\AI\StatusAbility(
                $container->make(\JkdToolkit\Services\InfoService::class),
            )
        );
        $container->make(\JkdToolkit\Api\AbilityRegistry::class)->add(
            static function () use ($container): void {
                $container->make(\JkdToolkit\Modules\AI\StatusAbility::class)->registerAbility();
            }
        );

        // WP-CLI: wp jkd-toolkit status.
        $container->make(\JkdToolkit\Cli\CliRegistry::class)->add(
            static function () use ($container): void {
                \WP_CLI::add_command(
                    'jkd-toolkit status',
                    new \JkdToolkit\Cli\StatusCli(
                        $container->make(\JkdToolkit\Services\InfoService::class)
                    )
                );
            }
        );
    },
    10,
    2,
);
