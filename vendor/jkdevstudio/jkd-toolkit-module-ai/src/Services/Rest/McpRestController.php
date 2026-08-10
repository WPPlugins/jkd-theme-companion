<?php

declare(strict_types=1);

namespace JkdToolkit\Services\Rest;

use JkdToolkit\Api\AbstractRestController;
use JkdToolkit\Services\AI\McpAuditLog;
use JkdToolkit\Services\AI\McpSettingsStorage;
use JkdToolkit\Services\AI\McpStatusService;
use JkdToolkit\Support\Contracts\LicenseGateInterface;
use WP_REST_Request;
use WP_REST_Response;

/**
 * REST endpoints for the MCP card (security hardening + status), separate from
 * the AI provider endpoints so the two surfaces stay independent.
 *
 *  GET  /ai/mcp/status   - adapter presence, master toggle, tools + flags, IP
 *                          allowlist, connected user + app passwords (checkNonce
 *                          so the card renders the state).
 *  POST /ai/mcp/settings - { enabled?, tools?:{id:bool}, ip_allowlist?:[] } (checkLicensed).
 *  POST /ai/mcp/test     - self-check: adapter present + enabled + exposed-tool
 *                          count (checkLicensed).
 *  POST /ai/mcp/audit/clear - empty the activity log (checkNonce).
 */
class McpRestController extends AbstractRestController
{
    public function __construct(
        private readonly McpStatusService $status,
        private readonly McpSettingsStorage $settings,
        ?LicenseGateInterface $licenseGate = null,
        private readonly ?McpAuditLog $audit = null,
    ) {
        parent::__construct($licenseGate);
    }

    public function status(WP_REST_Request $request): WP_REST_Response
    {
        return $this->successResponse($this->status->status());
    }

    public function saveSettings(WP_REST_Request $request): WP_REST_Response
    {
        $params = (array) ($request->get_json_params() ?? []);

        if (array_key_exists('enabled', $params)) {
            $this->settings->setEnabled((bool) $params['enabled']);
        }
        if (isset($params['tools']) && is_array($params['tools'])) {
            $licensed = \JkdToolkit\Modules\AI\JkdToolkitMcpServer::isLicensed();
            $tools    = [];
            foreach ($params['tools'] as $id => $on) {
                $key = sanitize_text_field((string) $id);
                // Anti-bypass: an unlicensed build may not toggle Pro-only tools,
                // even via a hand-crafted request. They are never in the exposed
                // surface anyway, but reject the setting too.
                if (!$licensed && \JkdToolkit\Modules\AI\JkdToolkitMcpServer::isProAbility($key)) {
                    continue;
                }
                $tools[$key] = (bool) $on;
            }
            $this->settings->setTools($tools);
        }
        // The IP allowlist is a Pro-only hardening control - an unlicensed build,
        // which has no License module, may not set it.
        if (isset($params['ip_allowlist'])
            && is_array($params['ip_allowlist'])
            && class_exists(\JkdToolkit\Modules\License\LicenseModule::class)
        ) {
            $ips = array_map(static fn($v): string => sanitize_text_field((string) $v), $params['ip_allowlist']);
            $this->settings->setIpAllowlist($ips);
        }

        return $this->successResponse($this->status->status());
    }

    public function clearAudit(WP_REST_Request $request): WP_REST_Response
    {
        $this->audit?->clear();

        return $this->successResponse($this->status->status());
    }

    public function test(WP_REST_Request $request): WP_REST_Response
    {
        $status = $this->status->status();

        if (!$status['mcp_supported']) {
            return new WP_REST_Response([
                'success' => false,
                'code'    => 'mcp_unavailable',
                'message' => __('The MCP adapter is not installed on this site.', 'jkd-toolkit'),
            ], 503);
        }
        if (!$status['mcp_enabled']) {
            return new WP_REST_Response([
                'success' => false,
                'code'    => 'mcp_disabled',
                'message' => __('The MCP server is turned off.', 'jkd-toolkit'),
            ], 409);
        }

        $count = count(array_filter(
            $status['tools'],
            static fn(array $t): bool => $t['enabled'] && $t['registered'],
        ));

        return $this->successResponse([
            'ok'          => $count > 0,
            'tools_count' => $count,
            'server_url'  => $status['server_url'],
            'message'     => $count > 0
                ? __('MCP server is active and exposing tools.', 'jkd-toolkit')
                : __('MCP is on but no tools are turned on.', 'jkd-toolkit'),
        ]);
    }
}
