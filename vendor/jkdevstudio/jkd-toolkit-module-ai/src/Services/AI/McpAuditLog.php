<?php

declare(strict_types=1);

namespace JkdToolkit\Services\AI;

/**
 * A bounded record of what AI clients actually did on this site.
 *
 * Every tool call arrives here, whether it came over MCP or over the core
 * Abilities REST route, so one list answers "what did the assistant change, and
 * when". Without it a client can rewrite theme options, flip integrations and
 * delete fonts leaving no trace at all - the adapter's own observability handlers
 * either do nothing or write to the WP debug log, which is not somewhere a theme
 * user will ever look.
 *
 * Storage is its OWN `<slug>_mcp_audit` option, not the shared settings row: the
 * settings row is read on nearly every request, and an append-only list has no
 * business growing inside it. Autoload is off for the same reason.
 *
 * Newest entry first, capped at {@see LIMIT} - this is a recent-activity list, not
 * an archive. Anyone who needs retention should ship entries somewhere real via the
 * `jkd-toolkit/mcp/audit_entry` action.
 */
final class McpAuditLog
{
    public const LIMIT = 100;

    public function __construct(private readonly string $slug) {}

    private function key(): string
    {
        return $this->slug . '_mcp_audit';
    }

    /**
     * Append one call.
     *
     * @param string      $tool     Ability id, e.g. `jkd-toolkit/theme-options-save`.
     * @param string      $status   `success` | `error` | `blocked`.
     * @param string      $surface  `mcp` | `rest`.
     * @param string|null $detail   Short reason, for errors and blocks.
     */
    public function record(string $tool, string $status, string $surface, ?string $detail = null): void
    {
        $entry = [
            'tool'    => $tool,
            'status'  => $status,
            'surface' => $surface,
            'detail'  => $detail,
            'user'    => $this->currentUserLogin(),
            'time'    => function_exists('current_time') ? (int) current_time('timestamp', true) : time(),
        ];

        $entries = $this->entries();
        array_unshift($entries, $entry);
        $entries = array_slice($entries, 0, self::LIMIT);

        update_option($this->key(), $entries, false);

        if (function_exists('do_action')) {
            /**
             * Fires for every recorded AI tool call, so a site can forward the
             * entry to real log storage instead of relying on the capped list.
             *
             * @param array<string,mixed> $entry
             */
            do_action('jkd-toolkit/mcp/audit_entry', $entry);
        }
    }

    /**
     * Newest first.
     *
     * @return list<array{tool: string, status: string, surface: string, detail: string|null, user: string, time: int}>
     */
    public function entries(): array
    {
        $stored = get_option($this->key(), []);
        if (!is_array($stored)) {
            return [];
        }

        $out = [];
        foreach ($stored as $entry) {
            if (!is_array($entry) || !isset($entry['tool'])) {
                continue;
            }
            $out[] = [
                'tool'    => (string) $entry['tool'],
                'status'  => (string) ($entry['status'] ?? 'success'),
                'surface' => (string) ($entry['surface'] ?? 'mcp'),
                'detail'  => isset($entry['detail']) && $entry['detail'] !== null ? (string) $entry['detail'] : null,
                'user'    => (string) ($entry['user'] ?? ''),
                'time'    => (int) ($entry['time'] ?? 0),
            ];
        }
        return $out;
    }

    public function clear(): void
    {
        delete_option($this->key());
    }

    private function currentUserLogin(): string
    {
        if (!function_exists('wp_get_current_user')) {
            return '';
        }
        $user = wp_get_current_user();
        return isset($user->user_login) ? (string) $user->user_login : '';
    }
}
