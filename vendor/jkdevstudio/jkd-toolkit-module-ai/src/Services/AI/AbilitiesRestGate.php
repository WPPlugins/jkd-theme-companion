<?php

declare(strict_types=1);

namespace JkdToolkit\Services\AI;

use JkdToolkit\Modules\AI\JkdToolkitMcpServer;
use WP_Error;
use WP_REST_Request;

/**
 * Applies the MCP hardening settings to the OTHER surface the same abilities are
 * reachable on: the core Abilities REST route
 * (`/wp-json/wp-abilities/v1/abilities/jkd-toolkit/<name>/run`).
 *
 * Every JkdToolkit ability registers with `show_in_rest`, so without this gate an
 * Application Password could run `fonts-remove` straight over that route while the
 * MCP card showed the tool disabled, the master switch off, and the caller's IP
 * outside the allowlist. The card promises those controls stop AI clients reaching
 * the site; this is what makes that true rather than MCP-only.
 *
 * Scope is deliberately narrow: only `jkd-toolkit/*` abilities, and only the
 * execution route. Other plugins' abilities and the generic listing route are left
 * alone - this gate speaks for our tools, not for the core API.
 */
final class AbilitiesRestGate
{
    private const ROUTE_PATTERN = '#^/wp-abilities/v1/abilities/(jkd-toolkit/[a-z0-9-]+)/run$#';

    public function __construct(
        private readonly McpSettingsStorage $settings,
        private readonly ?McpAuditLog $audit = null,
    ) {}

    /**
     * Short-circuits the REST dispatch for a blocked ability. Returning anything
     * non-null from `rest_pre_dispatch` skips the handler entirely.
     *
     * @param mixed $result Prior short-circuit, if another filter already set one.
     */
    public function gate(mixed $result, mixed $server, WP_REST_Request $request): mixed
    {
        if ($result !== null) {
            return $result;
        }

        $abilityId = $this->abilityId((string) $request->get_route());
        if ($abilityId === null) {
            return $result;
        }

        if (!$this->settings->enabled()) {
            return $this->block(
                $abilityId,
                'jkd_toolkit_ai_access_off',
                __('AI access to this site is turned off.', 'jkd-toolkit'),
            );
        }

        if (!$this->settings->toolEnabled($abilityId, JkdToolkitMcpServer::defaultEnabled($abilityId))) {
            return $this->block(
                $abilityId,
                'jkd_toolkit_tool_off',
                __('This action is turned off for AI assistants.', 'jkd-toolkit'),
            );
        }

        $allowlist = $this->settings->ipAllowlist();
        if ($allowlist !== []) {
            $ip = isset($_SERVER['REMOTE_ADDR'])
                ? sanitize_text_field(wp_unslash($_SERVER['REMOTE_ADDR']))
                : '';
            if (!JkdToolkitMcpServer::ipMatches($ip, $allowlist)) {
                return $this->block(
                    $abilityId,
                    'jkd_toolkit_ip_blocked',
                    __('This address is not on the allowed list.', 'jkd-toolkit'),
                );
            }
        }

        // Recorded as it is let through: the abilities route has no observability
        // hook of its own, so this is the only place a call over it can be seen.
        $this->audit?->record($abilityId, 'success', 'rest');

        return $result;
    }

    private function block(string $abilityId, string $code, string $message): WP_Error
    {
        $this->audit?->record($abilityId, 'blocked', 'rest', $code);

        return new WP_Error($code, $message, ['status' => 403]);
    }

    /**
     * The `jkd-toolkit/<name>` ability id a route executes, or null when the route
     * is not one of ours.
     */
    public function abilityId(string $route): ?string
    {
        return preg_match(self::ROUTE_PATTERN, $route, $m) === 1 ? $m[1] : null;
    }
}
