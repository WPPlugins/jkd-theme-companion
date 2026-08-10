<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\AI;

use JkdToolkit\Services\AI\McpAuditLog;
use WP\MCP\Infrastructure\Observability\Contracts\McpObservabilityHandlerInterface;

/**
 * Feeds the adapter's `mcp.request` events into {@see McpAuditLog}.
 *
 * The adapter instantiates observability handlers from a bare class-string with no
 * constructor arguments, so the log is handed over statically from bootstrap
 * ({@see setLog()}) rather than injected. That is the adapter's contract, not a
 * preference.
 *
 * Only `tools/call` is recorded. Handshakes, `tools/list` and pings are chatter -
 * logging them would push the real actions out of a capped list within one session.
 */
final class McpAuditObservabilityHandler implements McpObservabilityHandlerInterface
{
    private static ?McpAuditLog $log = null;

    public static function setLog(?McpAuditLog $log): void
    {
        self::$log = $log;
    }

    /**
     * @param array<string,mixed> $tags
     */
    public function record_event(string $event, array $tags = [], ?float $duration_ms = null): void
    {
        if (self::$log === null || $event !== 'mcp.request') {
            return;
        }
        if (($tags['method'] ?? '') !== 'tools/call') {
            return;
        }

        $tool = isset($tags['tool_name']) ? (string) $tags['tool_name'] : '';
        if ($tool === '') {
            return;
        }

        $status = ($tags['status'] ?? '') === 'error' ? 'error' : 'success';
        $detail = isset($tags['failure_reason']) ? (string) $tags['failure_reason'] : null;

        self::$log->record(self::abilityId($tool), $status, 'mcp', $status === 'error' ? $detail : null);
    }

    /**
     * MCP tool names cannot contain a slash, so the adapter rewrites
     * `jkd-toolkit/get-status` to `jkd-toolkit-get-status`. Turn it back, so the
     * audit list and the tool matrix speak the same ids.
     */
    public static function abilityId(string $toolName): string
    {
        return str_starts_with($toolName, 'jkd-toolkit-')
            ? 'jkd-toolkit/' . substr($toolName, strlen('jkd-toolkit-'))
            : $toolName;
    }
}
