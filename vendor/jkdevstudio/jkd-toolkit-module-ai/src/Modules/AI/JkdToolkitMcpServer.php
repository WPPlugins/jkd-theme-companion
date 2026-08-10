<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\AI;

use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Services\AI\McpSettingsStorage;

/**
 * Stands up the JkdToolkit MCP server via the WordPress MCP Adapter
 * (`wordpress/mcp-adapter`), exposing the JkdToolkit abilities as MCP tools at
 * `/wp-json/jkd-toolkit/mcp`.
 *
 * The exposed surface is an EXPLICIT list (abilities are never auto-exposed), so
 * adding a new ability to MCP stays a deliberate edit.
 *
 * Auth: WordPress Application Passwords for the remote client, plus a transport
 * permission gate requiring `manage_options` (the adapter default is the weak
 * `read` cap - we override it). Each ability also enforces its own
 * `manage_options` permission_callback, so writes are double-gated.
 *
 * Transport is HTTP streamable (the only transport the adapter ships).
 * Registration is driven from bootstrap.php on `mcp_adapter_init`, only when the
 * adapter class is present. The method only runs when the adapter fired this
 * hook, so referencing the adapter's classes here is safe even though it is an
 * optional dependency.
 */
final class JkdToolkitMcpServer
{
    /**
     * Abilities exposed as MCP tools. Ids that are not actually registered in a
     * given build are filtered out by {@see exposedTools()} (the adapter would
     * otherwise log "ability does not exist" on every request).
     */
    private const ABILITIES = [
        'jkd-toolkit/get-status',
        'jkd-toolkit/theme-options-get',
        'jkd-toolkit/theme-options-save',
        'jkd-toolkit/custom-field-get',
        'jkd-toolkit/custom-field-save',
        'jkd-toolkit/customizer-get',
        'jkd-toolkit/customizer-save',
        'jkd-toolkit/integrations-list',
        'jkd-toolkit/integrations-toggle',
        'jkd-toolkit/integrations-install',
        'jkd-toolkit/integrations-remove',
        'jkd-toolkit/license-status',
        'jkd-toolkit/updates-status',
        'jkd-toolkit/backup-export',
        'jkd-toolkit/diagnostics-run',
        'jkd-toolkit/changelog-get',
        'jkd-toolkit/announcements-get',
        'jkd-toolkit/notifications-get',
        'jkd-toolkit/fonts-list',
        'jkd-toolkit/fonts-add',
        'jkd-toolkit/fonts-remove',
        'jkd-toolkit/style-kits-list',
        'jkd-toolkit/style-kits-apply',
        'jkd-toolkit/blocks-schema-get',
        'jkd-toolkit/custom-field-groups-list',
        'jkd-toolkit/child-theme-preflight',
        'jkd-toolkit/child-theme-generate',
        'jkd-toolkit/backup-import',
        'jkd-toolkit/caches-invalidate',
        'jkd-toolkit/notifications-read',
        'jkd-toolkit/notifications-dismiss',
        'jkd-toolkit/i18n-status',
    ];

    /**
     * The subset exposed when unlicensed - the free/base (theme + JKD Theme
     * Companion) surface. The registered-ability filter in exposedTools() already
     * drops the Pro-only abilities (their modules are absent), but we also
     * intersect explicitly so an unlicensed build can never expose more than
     * these, regardless of what else happens to register.
     */
    private const LITE_ABILITIES = [
        'jkd-toolkit/get-status',
        'jkd-toolkit/customizer-get',
        'jkd-toolkit/customizer-save',
        'jkd-toolkit/integrations-list',
        'jkd-toolkit/integrations-toggle',
        'jkd-toolkit/integrations-install',
        'jkd-toolkit/integrations-remove',
        'jkd-toolkit/backup-export',
        'jkd-toolkit/changelog-get',
        'jkd-toolkit/announcements-get',
        'jkd-toolkit/notifications-get',
        'jkd-toolkit/fonts-list',
        'jkd-toolkit/fonts-add',
        'jkd-toolkit/fonts-remove',
        'jkd-toolkit/backup-import',
        'jkd-toolkit/caches-invalidate',
        'jkd-toolkit/notifications-read',
        'jkd-toolkit/notifications-dismiss',
        'jkd-toolkit/i18n-status',
    ];

    /**
     * Presentation + safety metadata for each ability id: the domain it groups
     * under (drives the MCP card's grouped matrix), the operation kind (`read` |
     * `write` | `action`), and whether it is destructive.
     *
     * Domains are deliberately coarse. One heading per module produced a list that
     * was mostly headings - a dozen groups, most of them holding a single row - so
     * they collapse into four buckets a theme user can actually reason about:
     * what the site looks like, what is installed on it, keeping it healthy, and
     * reading facts back.
     *
     * Destructive tools default OFF (see {@see defaultEnabled()}) so a delete never
     * happens unless the admin explicitly opts in.
     *
     * `warn` marks a tool that needs a deliberate yes: `deletes` throws data away,
     * `installs` puts code on the site, `overwrites` replaces what is stored with
     * something the caller supplied. All three drive the warning icon in the card
     * AND {@see defaultEnabled()}, so a tool that carries a warning is always
     * opt-in - one flag, not two that can drift apart.
     *
     * @var array<string, array{domain: string, op: string, warn: string|null}>
     */
    private const META = [
        'jkd-toolkit/get-status'           => ['domain' => 'info',        'op' => 'read',   'warn' => null],
        'jkd-toolkit/theme-options-get'    => ['domain' => 'design',      'op' => 'read',   'warn' => null],
        'jkd-toolkit/theme-options-save'   => ['domain' => 'design',      'op' => 'write',  'warn' => null],
        'jkd-toolkit/custom-field-get'     => ['domain' => 'design',      'op' => 'read',   'warn' => null],
        'jkd-toolkit/custom-field-save'    => ['domain' => 'design',      'op' => 'write',  'warn' => null],
        'jkd-toolkit/customizer-get'       => ['domain' => 'design',      'op' => 'read',   'warn' => null],
        'jkd-toolkit/customizer-save'      => ['domain' => 'design',      'op' => 'write',  'warn' => null],
        'jkd-toolkit/fonts-list'           => ['domain' => 'design',      'op' => 'read',   'warn' => null],
        'jkd-toolkit/fonts-add'            => ['domain' => 'design',      'op' => 'write',  'warn' => null],
        'jkd-toolkit/fonts-remove'         => ['domain' => 'design',      'op' => 'action', 'warn' => 'deletes'],
        'jkd-toolkit/integrations-list'    => ['domain' => 'setup',       'op' => 'read',   'warn' => null],
        'jkd-toolkit/integrations-toggle'  => ['domain' => 'setup',       'op' => 'write',  'warn' => null],
        'jkd-toolkit/integrations-install' => ['domain' => 'setup',       'op' => 'action', 'warn' => 'installs'],
        'jkd-toolkit/integrations-remove'  => ['domain' => 'setup',       'op' => 'action', 'warn' => 'deletes'],
        'jkd-toolkit/backup-export'        => ['domain' => 'maintenance', 'op' => 'read',   'warn' => null],
        'jkd-toolkit/diagnostics-run'      => ['domain' => 'maintenance', 'op' => 'action', 'warn' => null],
        'jkd-toolkit/updates-status'       => ['domain' => 'maintenance', 'op' => 'read',   'warn' => null],
        'jkd-toolkit/license-status'       => ['domain' => 'info',        'op' => 'read',   'warn' => null],
        'jkd-toolkit/changelog-get'        => ['domain' => 'info',        'op' => 'read',   'warn' => null],
        'jkd-toolkit/announcements-get'    => ['domain' => 'info',        'op' => 'read',   'warn' => null],
        'jkd-toolkit/notifications-get'    => ['domain' => 'info',        'op' => 'read',   'warn' => null],
        'jkd-toolkit/notifications-read'   => ['domain' => 'info',        'op' => 'write',  'warn' => null],
        'jkd-toolkit/notifications-dismiss'=> ['domain' => 'info',        'op' => 'write',  'warn' => null],
        'jkd-toolkit/i18n-status'          => ['domain' => 'info',        'op' => 'read',   'warn' => null],
        'jkd-toolkit/style-kits-list'      => ['domain' => 'design',      'op' => 'read',   'warn' => null],
        'jkd-toolkit/style-kits-apply'     => ['domain' => 'design',      'op' => 'write',  'warn' => null],
        'jkd-toolkit/blocks-schema-get'    => ['domain' => 'design',      'op' => 'read',   'warn' => null],
        'jkd-toolkit/custom-field-groups-list' => ['domain' => 'design',  'op' => 'read',   'warn' => null],
        'jkd-toolkit/child-theme-preflight'=> ['domain' => 'setup',       'op' => 'read',   'warn' => null],
        'jkd-toolkit/child-theme-generate' => ['domain' => 'setup',       'op' => 'action', 'warn' => 'installs'],
        'jkd-toolkit/backup-import'        => ['domain' => 'maintenance', 'op' => 'action', 'warn' => 'overwrites'],
        'jkd-toolkit/caches-invalidate'    => ['domain' => 'maintenance', 'op' => 'action', 'warn' => null],
    ];

    /**
     * Abilities ALSO offered as MCP resources.
     *
     * A resource is state a client can read without deciding to call anything -
     * it pulls the theme's schema, fonts and status into context the way an open
     * file would. Every entry has to be a no-argument read, which is the whole
     * distinction from a tool: `theme-options-save` is a decision, `fonts-list`
     * is a fact.
     *
     * These stay in ABILITIES as tools too. A client that only speaks tools loses
     * nothing, and one that speaks resources stops burning a tool call to learn
     * what the site looks like.
     */
    private const RESOURCES = [
        'jkd-toolkit/get-status',
        'jkd-toolkit/theme-options-get',
        'jkd-toolkit/customizer-get',
        'jkd-toolkit/fonts-list',
        'jkd-toolkit/integrations-list',
        'jkd-toolkit/changelog-get',
        'jkd-toolkit/announcements-get',
        'jkd-toolkit/style-kits-list',
        'jkd-toolkit/blocks-schema-get',
        'jkd-toolkit/custom-field-groups-list',
        'jkd-toolkit/i18n-status',
    ];

    public function __construct(
        private readonly McpSettingsStorage $settings,
        private readonly ?ConfigManager $config = null,
    ) {}

    /**
     * What the assistant calls this server. The theme's own name, because that is
     * what the site owner recognises in a client's server list - a generic
     * toolkit name tells them nothing, and someone running two of our themes
     * would see the same entry twice.
     */
    private function serverName(): string
    {
        $name = $this->config?->displayName() ?? '';

        return $name !== '' ? $name : 'JKD Toolkit';
    }

    /**
     * Stamps `mcp.uri` onto our own read abilities so the adapter will accept them
     * as resources.
     *
     * The adapter refuses any ability without that meta key. Setting it in each
     * module's own ability class would push MCP knowledge into base packages that
     * deliberately know nothing about MCP (their job is to declare an ability;
     * which transport exposes it is this module's business). Filtering the
     * registration args keeps the whole mapping here.
     *
     * @param array<string,mixed> $args
     * @return array<string,mixed>
     */
    public function stampResourceMeta(array $args, string $name): array
    {
        if (!in_array($name, self::RESOURCES, true)) {
            return $args;
        }

        $meta                = is_array($args['meta'] ?? null) ? $args['meta'] : [];
        $mcp                 = is_array($meta['mcp'] ?? null) ? $meta['mcp'] : [];
        $mcp['uri']        ??= 'jkd-toolkit://' . substr($name, strlen('jkd-toolkit/'));
        $meta['mcp']         = $mcp;
        $args['meta']        = $meta;

        return $args;
    }

    /**
     * Adds the theme's identity to the handshake: its name, site URL and logo.
     *
     * The adapter only fills in name and version, but the protocol's server info
     * carries a title, a website and icons, and clients show them in their server
     * list. Hooked rather than passed because create_server has no argument for
     * any of it.
     *
     * @param object $result InitializeResult DTO.
     * @param object $server McpServer instance.
     */
    public function decorateHandshake(object $result, object $server): object
    {
        if (!method_exists($result, 'toArray')) {
            return $result;
        }

        $data = $result->toArray();
        if (!isset($data['serverInfo']) || !is_array($data['serverInfo'])) {
            return $result;
        }

        $data['serverInfo']['title'] = $this->serverName();

        if (function_exists('home_url')) {
            $data['serverInfo']['websiteUrl'] = home_url('/');
        }

        $icon = $this->logoUrl();
        if ($icon !== '') {
            $data['serverInfo']['icons'] = [[
                'src'      => $icon,
                'mimeType' => $this->mimeFor($icon),
            ]];
        }

        return \WP\McpSchema\Common\Protocol\DTO\InitializeResult::fromArray($data);
    }

    /**
     * The theme's brand mark - the same `thumbnail` the admin sidebar uses, so a
     * client shows the logo the site owner already associates with the theme.
     * Empty when the theme declares none; an icon is optional in the protocol.
     */
    private function logoUrl(): string
    {
        $thumb = (string) ($this->config?->get('thumbnail') ?? '');
        if ($thumb === '') {
            return '';
        }
        if (str_starts_with($thumb, 'http://') || str_starts_with($thumb, 'https://')) {
            return $thumb;
        }

        return function_exists('get_template_directory_uri')
            ? get_template_directory_uri() . '/' . ltrim($thumb, '/')
            : '';
    }

    private function mimeFor(string $url): string
    {
        return match (strtolower(pathinfo(parse_url($url, PHP_URL_PATH) ?: '', PATHINFO_EXTENSION))) {
            'svg'  => 'image/svg+xml',
            'jpg', 'jpeg' => 'image/jpeg',
            'webp' => 'image/webp',
            default => 'image/png',
        };
    }

    /**
     * The resource surface for this build: the no-argument reads, narrowed the
     * same way tools are. A resource the admin turned off as a tool is off here
     * too - one switch per ability, not two.
     *
     * @return array<int,string>
     */
    public function exposedResources(): array
    {
        $exposed = $this->exposedTools();

        return array_values(array_filter(
            self::RESOURCES,
            static fn(string $id): bool => in_array($id, $exposed, true),
        ));
    }

    /**
     * Prompts: the multi-step jobs someone actually asks an assistant for, written
     * down once so every client runs them the same way instead of improvising a
     * tool order. Instantiated here rather than up front because they extend an
     * adapter class, and this method only runs once the adapter has loaded.
     *
     * @return array<int,object>
     */
    public function prompts(): array
    {
        return [
            new Prompts\SetUpThemePrompt(),
            new Prompts\ReviewThemeSettingsPrompt(),
            new Prompts\ExplainUpdatePrompt(),
        ];
    }

    /**
     * The full ability surface, regardless of edition - the MCP card status
     * lists them ALL so an unlicensed build can show the Pro-only tools as locked
     * teasers. The ACTUAL exposed surface (what the MCP server registers) is the
     * narrower {@see exposedTools()}.
     *
     * @return list<string>
     */
    public static function abilityIds(): array
    {
        return self::ABILITIES;
    }

    /** Whether this build is licensed/Pro (the Pro License package is present). */
    public static function isLicensed(): bool
    {
        return class_exists(\JkdToolkit\Modules\License\LicenseModule::class);
    }

    /** Whether an ability is Pro-only (not part of the unlicensed subset). */
    public static function isProAbility(string $id): bool
    {
        return !in_array($id, self::LITE_ABILITIES, true);
    }

    /**
     * Presentation + safety metadata for an ability id: `{ domain, op, warn }`.
     * Unknown ids fall back to the info domain, read op, no warning.
     *
     * @return array{domain: string, op: string, warn: string|null}
     */
    public static function meta(string $id): array
    {
        return self::META[$id] ?? ['domain' => 'info', 'op' => 'read', 'warn' => null];
    }

    /** Whether an ability throws data away. */
    public static function isDestructive(string $id): bool
    {
        return self::meta($id)['warn'] === 'deletes';
    }

    /**
     * The default exposed state when the admin has set no explicit toggle: ON,
     * unless the tool carries a warning. Deleting data and installing third-party
     * code are choices an admin makes, not defaults they inherit.
     */
    public static function defaultEnabled(string $id): bool
    {
        return self::meta($id)['warn'] === null;
    }

    /**
     * The ability surface for THIS build: the full set when licensed, the four
     * safe ids otherwise. Unlicensed = the Pro License module package is not
     * present in the vendor tree.
     *
     * @return list<string>
     */
    private static function surface(): array
    {
        $isPro = class_exists(\JkdToolkit\Modules\License\LicenseModule::class);
        if ($isPro) {
            return self::ABILITIES;
        }
        return array_values(array_intersect(self::ABILITIES, self::LITE_ABILITIES));
    }

    /**
     * @param object $adapter The McpAdapter instance passed by mcp_adapter_init.
     */
    public function register(object $adapter): void
    {
        // Master kill-switch: when off, the server is never created, so the
        // /wp-json/jkd-toolkit/mcp route does not exist at all.
        if (!$this->settings->enabled()) {
            return;
        }
        if (!method_exists($adapter, 'create_server')) {
            return;
        }

        $adapter->create_server(
            'jkd-toolkit',
            'jkd-toolkit',
            'mcp',
            $this->serverName(),
            __('Theme operations.', 'jkd-toolkit'),
            'v1.0.0',
            [\WP\MCP\Transport\HttpTransport::class],
            // Null error handler: JkdToolkit writes NOTHING to the WP debug log from
            // the MCP surface. The adapter's ErrorLog* handlers would emit an
            // "[MCP Observability] EVENT mcp.server.created" line on every request
            // (and error_log on failures); we stay silent there and record what
            // actually matters - the tool calls - in the audit log instead, where a
            // theme user can see it.
            \WP\MCP\Infrastructure\ErrorHandling\NullMcpErrorHandler::class,
            McpAuditObservabilityHandler::class,
            $this->exposedTools(),
            $this->exposedResources(),
            $this->prompts(),
            $this->permissionCallback(),
        );
    }

    /**
     * The ability ids to expose, filtered to those actually registered in this
     * build (so a base-only / partial-Pro install never references an absent
     * ability). Use `wp_has_ability()` (a pure registry lookup) - NOT
     * `wp_get_ability()`, which calls `WP_Abilities_Registry::get_registered()`
     * and emits a "doing it wrong" notice for any id that is not registered.
     *
     * With no Abilities API at all (WP < 6.9) the surface is EMPTY, not
     * unfiltered: the adapter resolves every tool eagerly through
     * `wp_get_ability()` inside create_server, so handing it ids on a host
     * without that function fatals on every REST request.
     *
     * @return array<int,string>
     */
    public function exposedTools(): array
    {
        if (!function_exists('wp_has_ability')) {
            return [];
        }

        $registered = array_filter(
            self::surface(),
            static fn(string $id): bool => wp_has_ability($id),
        );

        // Per-ability allowlist: a tool the admin disabled is never exposed.
        // Destructive tools default OFF, so they stay out of the surface until the
        // admin explicitly enables them.
        return array_values(array_filter(
            $registered,
            fn(string $id): bool => $this->settings->toolEnabled($id, self::defaultEnabled($id)),
        ));
    }

    /**
     * Transport-level auth gate: only an admin (`manage_options`) may reach the
     * MCP endpoint, AND - when an IP allowlist is configured - only from a listed
     * address. Overrides the adapter's weak `read` default; defense in depth over
     * each ability's own `manage_options` permission_callback.
     */
    public function permissionCallback(): callable
    {
        $allowlist = $this->settings->ipAllowlist();

        return static function () use ($allowlist): bool {
            if (!current_user_can('manage_options')) {
                return false;
            }
            if ($allowlist === []) {
                return true;
            }
            $ip = isset($_SERVER['REMOTE_ADDR'])
                ? sanitize_text_field(wp_unslash($_SERVER['REMOTE_ADDR']))
                : '';
            return self::ipMatches($ip, $allowlist);
        };
    }

    /**
     * Whether $ip matches any entry in the allowlist - an exact address, or an
     * IPv4 CIDR (`10.0.0.0/8`). IPv6 is matched exactly only.
     *
     * @param list<string> $allowlist
     */
    public static function ipMatches(string $ip, array $allowlist): bool
    {
        if ($ip === '') {
            return false;
        }
        foreach ($allowlist as $entry) {
            $entry = trim((string) $entry);
            if ($entry === '') {
                continue;
            }
            if (str_contains($entry, '/')) {
                if (self::cidrMatch($ip, $entry)) {
                    return true;
                }
            } elseif ($entry === $ip) {
                return true;
            }
        }
        return false;
    }

    private static function cidrMatch(string $ip, string $cidr): bool
    {
        [$subnet, $bitsRaw] = array_pad(explode('/', $cidr, 2), 2, '32');
        $ipLong     = ip2long($ip);
        $subnetLong = ip2long($subnet);
        $bits       = (int) $bitsRaw;

        if ($ipLong === false || $subnetLong === false || $bits < 0 || $bits > 32) {
            return false;
        }
        if ($bits === 0) {
            return true;
        }
        $mask = -1 << (32 - $bits);
        return ($ipLong & $mask) === ($subnetLong & $mask);
    }
}
