<?php

declare(strict_types=1);

namespace JkdToolkit\Services\AI;

use JkdToolkit\Modules\AI\JkdToolkitMcpServer;

/**
 * Read-only status for the MCP card: adapter presence, master toggle, server
 * URL, the per-tool allowlist (every ability with enabled/registered flags), the
 * IP allowlist, and the current user + their Application Passwords (names +
 * created timestamps only - never the secrets).
 *
 * Provider-independent: nothing here needs an AI provider connector.
 */
final class McpStatusService
{
    public function __construct(
        private readonly McpSettingsStorage $settings,
        private readonly ?McpAuditLog $audit = null,
    ) {}

    /**
     * @return array{
     *   mcp_supported: bool, mcp_enabled: bool, server_url: string,
     *   adapter_source: string, app_password_url: string,
     *   tools: list<array{id: string, label: string, domain: string, op: string, warn: string|null, enabled: bool, registered: bool, pro: bool, locked: bool}>,
     *   ip_allowlist: list<string>,
     *   user: array{login: string, app_passwords: list<array{name: string, created: int}>},
     *   audit: list<array{tool: string, status: string, surface: string, detail: string|null, user: string, time: int}>,
     * }
     */
    public function status(): array
    {
        return [
            // Both halves have to be there. The adapter ships bundled, so its
            // class alone proves nothing - the Abilities API it exposes is core
            // and only lands in WP 6.9, which is the half that actually varies.
            'mcp_supported'    => class_exists(\WP\MCP\Core\McpAdapter::class)
                && function_exists('wp_register_ability'),
            'mcp_enabled'      => $this->settings->enabled(),
            'server_url'       => function_exists('rest_url') ? (string) rest_url('jkd-toolkit/mcp') : '',
            // Hybrid delivery: the adapter ships bundled (Composer), but an
            // active external WP MCP Adapter plugin takes precedence. The UI
            // surfaces which one is in effect (informational - MCP works either
            // way; only 'none' is a hard "unavailable").
            'adapter_source'   => $this->adapterSource(),
            'app_password_url' => function_exists('admin_url')
                ? admin_url('profile.php') . '#application-passwords-section'
                : '',
            'tools'            => $this->tools(),
            'ip_allowlist'     => $this->settings->ipAllowlist(),
            'user'             => $this->currentUser(),
            'audit'            => $this->audit?->entries() ?? [],
        ];
    }

    /**
     * Where the loaded McpAdapter class comes from: the bundled Composer copy,
     * an external plugin (the official WP MCP Adapter), or 'none' when absent.
     */
    private function adapterSource(): string
    {
        if (!class_exists(\WP\MCP\Core\McpAdapter::class)) {
            return 'none';
        }
        try {
            $file = (new \ReflectionClass(\WP\MCP\Core\McpAdapter::class))->getFileName();
        } catch (\Throwable) {
            return 'bundled';
        }
        if (!is_string($file) || $file === '') {
            return 'bundled';
        }
        $file = function_exists('wp_normalize_path') ? wp_normalize_path($file) : str_replace('\\', '/', $file);
        // The bundled copy lives under a Composer vendor tree; an external
        // plugin's copy does not.
        if (str_contains($file, '/vendor/wordpress/mcp-adapter/')) {
            return 'bundled';
        }
        if (defined('WP_PLUGIN_DIR')) {
            $pluginDir = function_exists('wp_normalize_path') ? wp_normalize_path(WP_PLUGIN_DIR) : str_replace('\\', '/', WP_PLUGIN_DIR);
            if (str_starts_with($file, $pluginDir)) {
                return 'plugin';
            }
        }
        return 'bundled';
    }

    /**
     * @return list<array{id: string, label: string, domain: string, op: string, warn: string|null, enabled: bool, registered: bool, pro: bool, locked: bool}>
     */
    private function tools(): array
    {
        $licensed = JkdToolkitMcpServer::isLicensed();
        $out      = [];
        foreach (JkdToolkitMcpServer::abilityIds() as $id) {
            // Check registration with wp_has_ability() (a pure lookup) BEFORE
            // resolving the object - wp_get_ability() emits a "doing it wrong"
            // notice for an unregistered id (it calls get_registered()).
            $registered = function_exists('wp_has_ability') && wp_has_ability($id);
            $ability    = $registered && function_exists('wp_get_ability') ? wp_get_ability($id) : null;
            $label      = $ability !== null && method_exists($ability, 'get_label')
                ? (string) $ability->get_label()
                : $id;

            $pro  = JkdToolkitMcpServer::isProAbility($id);
            $meta = JkdToolkitMcpServer::meta($id);
            $out[] = [
                'id'          => $id,
                'label'       => $label !== '' ? $label : $id,
                // Grouping key + warning flag for the MCP card. The domain is a
                // stable key, not a phrase - the card owns the wording so it can be
                // translated.
                'domain'      => $meta['domain'],
                'op'          => $meta['op'],
                'warn'        => $meta['warn'],
                // Tools that carry a warning default OFF - reflect that here.
                'enabled'     => $this->settings->toolEnabled($id, JkdToolkitMcpServer::defaultEnabled($id)),
                'registered'  => $registered,
                // pro: this tool belongs to the Pro-only surface. locked: it is
                // pro AND unlicensed, so it can never be exposed here (the UI
                // shows it padlocked + disabled).
                'pro'         => $pro,
                'locked'      => $pro && !$licensed,
            ];
        }
        return $out;
    }

    /**
     * @return array{login: string, app_passwords: list<array{name: string, created: int}>}
     */
    private function currentUser(): array
    {
        $login = '';
        if (function_exists('wp_get_current_user')) {
            $user  = wp_get_current_user();
            $login = isset($user->user_login) ? (string) $user->user_login : '';
        }

        return [
            'login'         => $login,
            'app_passwords' => $this->appPasswords(),
        ];
    }

    /**
     * @return list<array{name: string, created: int}>
     */
    private function appPasswords(): array
    {
        if (!class_exists(\WP_Application_Passwords::class) || !function_exists('get_current_user_id')) {
            return [];
        }

        $items = \WP_Application_Passwords::get_user_application_passwords(get_current_user_id());
        $out   = [];
        foreach (is_array($items) ? $items : [] as $item) {
            $out[] = [
                'name'    => (string) ($item['name'] ?? ''),
                'created' => (int) ($item['created'] ?? 0),
            ];
        }
        return $out;
    }
}
