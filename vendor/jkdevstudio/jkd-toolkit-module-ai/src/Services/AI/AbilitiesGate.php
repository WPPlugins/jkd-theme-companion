<?php

declare(strict_types=1);

namespace JkdToolkit\Services\AI;

use JkdToolkit\Modules\AI\JkdToolkitMcpServer;
use WP_Error;
use WP_REST_Request;

/**
 * Applies the MCP hardening settings to EVERY path a JkdToolkit ability can be
 * executed on, not only the MCP server.
 *
 * The same abilities are reachable three other ways: the core Abilities REST
 * route (`/wp-json/wp-abilities/v1/abilities/jkd-toolkit/<name>/run`), the AI
 * Client's tool calling (`wp_ai_client_prompt()->using_abilities()`, which runs
 * abilities in-process, no REST involved), and a plain
 * `wp_get_ability(...)->execute()` from any plugin. Without this gate an
 * Application Password could run `fonts-remove` down any of them while the MCP
 * card showed the tool disabled, the master switch off, and the caller's IP
 * outside the allowlist. The card promises those controls stop AI clients
 * reaching the site; this is what makes that true rather than MCP-only.
 *
 * Seam by WordPress version:
 *   - WP 7.1+ `wp_pre_execute_ability` ({@see guardExecution}). Fires inside
 *     `WP_Ability::execute()`, so it covers every caller. Returning anything
 *     other than the sentinel short-circuits execution and the value is handed
 *     back to the caller as-is, which is how our WP_Error keeps its own code and
 *     message. This is the real gate.
 *   - WP 7.0 `rest_pre_dispatch` ({@see gate}). No lifecycle filters exist there,
 *     so REST is the only surface we can guard - the in-process paths stay open
 *     on 7.0 and that is a reason to prefer 7.1, not something to paper over.
 * Exactly one of the two is hooked, so a call is never judged (or audited) twice.
 *
 * Scope is deliberately narrow: only `jkd-toolkit/*` abilities. Other plugins'
 * abilities are left alone - this gate speaks for our tools, not for the core API.
 */
final class AbilitiesGate
{
    private const PREFIX = 'jkd-toolkit/';

    private const ROUTE_PATTERN = '#^/wp-abilities/v1/abilities/(jkd-toolkit/[a-z0-9-]+)/run$#';

    /** The MCP server's own route, as `create_server` names it. */
    private const MCP_ROUTE = 'jkd-toolkit/mcp';

    public function __construct(
        private readonly McpSettingsStorage $settings,
        private readonly ?McpAuditLog $audit = null,
    ) {}

    /**
     * Whether core exposes the ability execution lifecycle filters (WP 7.1+).
     * `WP_Filter_Sentinel` is the class `wp_pre_execute_ability` passes as its
     * default, so its presence is the feature itself rather than a version guess.
     */
    public static function hasLifecycleFilters(): bool
    {
        return class_exists(\WP_Filter_Sentinel::class);
    }

    /**
     * WP 7.1+ seam. Short-circuits `WP_Ability::execute()` for a blocked ability
     * on whatever surface the call arrived from.
     *
     * @param mixed $pre The sentinel to return unchanged when the call is allowed.
     */
    public function guardExecution(mixed $pre, string $abilityId, mixed $input = null, mixed $ability = null): mixed
    {
        if (!str_starts_with($abilityId, self::PREFIX)) {
            return $pre;
        }

        $surface = self::surface();

        $denial = $this->denial($abilityId);
        if ($denial !== null) {
            $this->audit?->record($abilityId, 'blocked', $surface, $denial[0]);

            return new WP_Error($denial[0], $denial[1], ['status' => 403]);
        }

        // Recorded as it is let through, not after it returns: a call that fatals
        // mid-execution is exactly the one worth having a record of. MCP calls are
        // skipped because the adapter's observability handler already records them
        // with their real outcome.
        if ($surface !== 'mcp') {
            $this->audit?->record($abilityId, 'success', $surface);
        }

        return $pre;
    }

    /**
     * WP 7.0 fallback. Short-circuits the REST dispatch for a blocked ability;
     * returning anything non-null from `rest_pre_dispatch` skips the handler.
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

        $denial = $this->denial($abilityId);
        if ($denial !== null) {
            $this->audit?->record($abilityId, 'blocked', 'rest', $denial[0]);

            return new WP_Error($denial[0], $denial[1], ['status' => 403]);
        }

        $this->audit?->record($abilityId, 'success', 'rest');

        return $result;
    }

    /**
     * Why this ability may not run right now, as `[code, message]`, or null when
     * it may. The single place the three hardening controls are evaluated, so both
     * seams answer identically.
     *
     * @return array{0: string, 1: string}|null
     */
    private function denial(string $abilityId): ?array
    {
        if (!$this->settings->enabled()) {
            return [
                'jkd_toolkit_ai_access_off',
                __('AI access to this site is turned off.', 'jkd-toolkit'),
            ];
        }

        if (!$this->settings->toolEnabled($abilityId, JkdToolkitMcpServer::defaultEnabled($abilityId))) {
            return [
                'jkd_toolkit_tool_off',
                __('This action is turned off for AI assistants.', 'jkd-toolkit'),
            ];
        }

        $allowlist = $this->settings->ipAllowlist();
        if ($allowlist !== []) {
            $ip = isset($_SERVER['REMOTE_ADDR'])
                ? sanitize_text_field(wp_unslash($_SERVER['REMOTE_ADDR']))
                : '';
            if (!JkdToolkitMcpServer::ipMatches($ip, $allowlist)) {
                return [
                    'jkd_toolkit_ip_blocked',
                    __('This address is not on the allowed list.', 'jkd-toolkit'),
                ];
            }
        }

        return null;
    }

    /**
     * Which surface the current call arrived on: `mcp`, `rest` (the core
     * Abilities route) or `internal` (AI Client tool calling, or any plugin
     * calling `execute()` directly).
     */
    public static function surface(): string
    {
        $route = isset($GLOBALS['wp']->query_vars['rest_route'])
            ? (string) $GLOBALS['wp']->query_vars['rest_route']
            : '';
        if ($route === '') {
            return 'internal';
        }

        $normalized = '/' . ltrim($route, '/');
        if (str_starts_with($normalized, '/' . self::MCP_ROUTE)) {
            return 'mcp';
        }
        if (preg_match(self::ROUTE_PATTERN, $normalized) === 1) {
            return 'rest';
        }

        return 'internal';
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
