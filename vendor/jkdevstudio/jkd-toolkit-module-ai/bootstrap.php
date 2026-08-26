<?php
/**
 * module-ai bootstrap. Owns the MCP + Abilities surface (provider-independent).
 *
 * Wires feature-detected adapters:
 *   - AIModule        -> marker (drives the `ai` slug = the AI page shell).
 *   - StatusAbility   -> registers the `jkd-toolkit/get-status` core Ability
 *                       (guarded by function_exists('wp_register_ability')).
 *   - JkdToolkitMcpServer -> stands up the MCP server on `mcp_adapter_init`
 *                       (guarded by class_exists(WP\MCP\Core\McpAdapter)).
 *   - McpRestController -> GET /ai/mcp/status + POST /ai/mcp/settings|/ai/mcp/test.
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
        $licenseGateOrNull = static fn() => $container->has(\JkdToolkit\Support\Contracts\LicenseGateInterface::class)
            ? $container->make(\JkdToolkit\Support\Contracts\LicenseGateInterface::class)
            : null;

        // Container marker - presence drives the `ai` slug in AvailableModulesRegistry.
        $container->singleton(
            \JkdToolkit\Modules\AI\AIModule::class,
            static fn() => new \JkdToolkit\Modules\AI\AIModule()
        );

        // MCP hardening settings + read-only status (provider-independent).
        $container->singleton(
            \JkdToolkit\Services\AI\McpSettingsStorage::class,
            static fn() => new \JkdToolkit\Services\AI\McpSettingsStorage(
                new \JkdToolkit\Storage\OptionStorage(
                    (string) $container->make(\JkdToolkit\Config\ConfigManager::class)->get('slug'),
                )
            )
        );

        $container->singleton(
            \JkdToolkit\Services\AI\McpStatusService::class,
            static fn() => new \JkdToolkit\Services\AI\McpStatusService(
                $container->make(\JkdToolkit\Services\AI\McpSettingsStorage::class),
                $container->make(\JkdToolkit\Services\AI\McpAuditLog::class),
            )
        );

        // One record of what AI clients did, shared by both surfaces.
        $container->singleton(
            \JkdToolkit\Services\AI\McpAuditLog::class,
            static fn() => new \JkdToolkit\Services\AI\McpAuditLog(
                (string) $container->make(\JkdToolkit\Config\ConfigManager::class)->get('slug'),
            )
        );

        // The same abilities are reachable outside MCP - over the core Abilities
        // REST route, through the AI Client's tool calling, and through a direct
        // wp_get_ability()->execute() - so the hardening settings have to apply
        // there too. Registered independently of the MCP adapter: those paths
        // exist wherever the Abilities API does.
        $container->singleton(
            \JkdToolkit\Services\AI\AbilitiesGate::class,
            static fn() => new \JkdToolkit\Services\AI\AbilitiesGate(
                $container->make(\JkdToolkit\Services\AI\McpSettingsStorage::class),
                $container->make(\JkdToolkit\Services\AI\McpAuditLog::class),
            )
        );
        // Exactly one seam, so a call is never judged or audited twice. WP 7.1's
        // lifecycle filter runs inside WP_Ability::execute() and therefore covers
        // every caller; on WP 7.0 only REST dispatch can be intercepted.
        if (\JkdToolkit\Services\AI\AbilitiesGate::hasLifecycleFilters()) {
            $container->make(\JkdToolkit\Core\HookManager::class)->filter(
                'wp_pre_execute_ability',
                static fn(mixed $pre, string $abilityId, mixed $input = null, mixed $ability = null): mixed
                    => $container->make(\JkdToolkit\Services\AI\AbilitiesGate::class)
                        ->guardExecution($pre, $abilityId, $input, $ability),
                10,
                4,
            );
        } else {
            $container->make(\JkdToolkit\Core\HookManager::class)->filter(
                'rest_pre_dispatch',
                static fn(mixed $result, mixed $server, \WP_REST_Request $request): mixed
                    => $container->make(\JkdToolkit\Services\AI\AbilitiesGate::class)
                        ->gate($result, $server, $request),
                10,
                3,
            );
        }

        $container->singleton(
            \JkdToolkit\Services\Rest\McpRestController::class,
            static fn() => new \JkdToolkit\Services\Rest\McpRestController(
                $container->make(\JkdToolkit\Services\AI\McpStatusService::class),
                $container->make(\JkdToolkit\Services\AI\McpSettingsStorage::class),
                $licenseGateOrNull(),
                $container->make(\JkdToolkit\Services\AI\McpAuditLog::class),
            )
        );

        // --- REST: MCP card status (read) + settings + self-test ------------
        $container->make(\JkdToolkit\Api\RestRouteRegistry::class)->add(
            static function (string $ns) use ($container): void {
                $mcp = $container->make(\JkdToolkit\Services\Rest\McpRestController::class);

                register_rest_route($ns, '/ai/mcp/status', [
                    'methods'             => 'GET',
                    'callback'            => [$mcp, 'status'],
                    'permission_callback' => [$mcp, 'checkNonce'],
                ]);

                // Write routes are capability-only. Pro-only bits are guarded
                // inside: saveSettings ignores the IP allowlist without the
                // License module, and the exposed-tool surface is the safe subset.
                register_rest_route($ns, '/ai/mcp/settings', [
                    'methods'             => 'POST',
                    'callback'            => [$mcp, 'saveSettings'],
                    'permission_callback' => [$mcp, 'checkNonce'],
                ]);

                register_rest_route($ns, '/ai/mcp/audit/clear', [
                    'methods'             => 'POST',
                    'callback'            => [$mcp, 'clearAudit'],
                    'permission_callback' => [$mcp, 'checkNonce'],
                ]);

                register_rest_route($ns, '/ai/mcp/test', [
                    'methods'             => 'POST',
                    'callback'            => [$mcp, 'test'],
                    'permission_callback' => [$mcp, 'checkNonce'],
                ]);
            }
        );

        // --- Abilities API: jkd-toolkit/get-status ------------------------------
        // The shared `jkd-toolkit` category + the init-hook wiring are owned by the
        // core AbilityRegistry; this module just pushes its ability callback.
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

        // --- MCP server (wordpress/mcp-adapter) -----------------------------
        // The adapter only fires `mcp_adapter_init` once McpAdapter::instance()
        // has been called (instance() hooks its init() onto rest_api_init:15 /
        // init:20-CLI). It has no self-bootstrap, so we kick it off here. Our
        // listener is registered first (this runs on after_setup_theme:5, before
        // rest_api_init), so create_server fires.
        //
        // The Abilities API check is not redundant with the adapter check: the
        // adapter ships bundled via Composer, so its class is ALWAYS present,
        // while the Abilities API is core-only (WP 6.9+) and is not a dependency
        // of either. Without it there is nothing to expose - and the adapter
        // resolves tools through `wp_get_ability()`, so standing the server up
        // anyway would fatal on a WP 6.8 host.
        if (class_exists(\WP\MCP\Core\McpAdapter::class) && function_exists('wp_register_ability')) {
            $container->singleton(
                \JkdToolkit\Modules\AI\JkdToolkitMcpServer::class,
                static fn() => new \JkdToolkit\Modules\AI\JkdToolkitMcpServer(
                    $container->make(\JkdToolkit\Services\AI\McpSettingsStorage::class),
                    $container->make(\JkdToolkit\Config\ConfigManager::class),
                )
            );
            // The adapter builds observability handlers from a bare class-string,
            // so the log reaches the handler statically rather than by injection.
            \JkdToolkit\Modules\AI\McpAuditObservabilityHandler::setLog(
                $container->make(\JkdToolkit\Services\AI\McpAuditLog::class),
            );

            $server = $container->make(\JkdToolkit\Modules\AI\JkdToolkitMcpServer::class);

            // The adapter will not accept an ability as a resource unless it
            // carries `meta.mcp.uri`. Stamped from here so base modules stay
            // ignorant of MCP; must run before abilities register.
            add_filter('wp_register_ability_args', [$server, 'stampResourceMeta'], 10, 2);

            // The handshake carries the theme's name, site URL and logo - none of
            // which create_server takes an argument for.
            add_filter('mcp_adapter_initialize_response', [$server, 'decorateHandshake'], 10, 2);

            add_action('mcp_adapter_init', [$server, 'register']);
            \WP\MCP\Core\McpAdapter::instance();
        }
    },
    10,
    2,
);
