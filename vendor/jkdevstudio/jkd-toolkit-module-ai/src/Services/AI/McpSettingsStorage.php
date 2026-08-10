<?php

declare(strict_types=1);

namespace JkdToolkit\Services\AI;

use JkdToolkit\Storage\OptionStorage;

/**
 * Reads/writes the MCP server hardening settings inside the theme's single
 * `<slug>_settings` row (namespace `ai`, sub-path `mcp.*`):
 *
 *   - `mcp.enabled`      master kill-switch (default ON when unset)
 *   - `mcp.tools`        per-ability allowlist map {ability_id: bool}
 *   - `mcp.ip_allowlist` list of allowed IPs / IPv4 CIDRs ([] = no restriction)
 *
 * Defaults preserve today's behavior (server on, every registered ability
 * exposed, no IP gate) - the admin opts INTO restrictions, nothing is silently
 * cut off on upgrade.
 */
final class McpSettingsStorage
{
    private const NAMESPACE = 'ai';

    public function __construct(private readonly OptionStorage $optionStorage) {}

    public function enabled(): bool
    {
        return (bool) $this->optionStorage->get(self::NAMESPACE, 'mcp.enabled', true);
    }

    public function setEnabled(bool $on): void
    {
        $this->optionStorage->set(self::NAMESPACE, 'mcp.enabled', $on);
    }

    /**
     * Whether a given ability is allowed as an MCP tool. When the admin has set no
     * explicit entry, falls back to $default (ON for reads/non-destructive writes,
     * OFF for destructive tools - see JkdToolkitMcpServer::defaultEnabled()).
     */
    public function toolEnabled(string $abilityId, bool $default = true): bool
    {
        $map = $this->tools();
        return array_key_exists($abilityId, $map) ? (bool) $map[$abilityId] : $default;
    }

    /**
     * @return array<string, bool>
     */
    public function tools(): array
    {
        $map = $this->optionStorage->get(self::NAMESPACE, 'mcp.tools', []);
        if (!is_array($map)) {
            return [];
        }

        $clean = [];
        foreach ($map as $id => $on) {
            $clean[(string) $id] = (bool) $on;
        }
        return $clean;
    }

    /**
     * @param array<string, bool> $map
     */
    public function setTools(array $map): void
    {
        $clean = [];
        foreach ($map as $id => $on) {
            $clean[(string) $id] = (bool) $on;
        }
        $this->optionStorage->set(self::NAMESPACE, 'mcp.tools', $clean);
    }

    /**
     * @return list<string>
     */
    public function ipAllowlist(): array
    {
        $list = $this->optionStorage->get(self::NAMESPACE, 'mcp.ip_allowlist', []);
        if (!is_array($list)) {
            return [];
        }
        return array_values(array_filter(array_map(static fn($v): string => trim((string) $v), $list)));
    }

    /**
     * @param list<string> $ips
     */
    public function setIpAllowlist(array $ips): void
    {
        $clean = array_values(array_filter(array_map(static fn($v): string => trim((string) $v), $ips)));
        $this->optionStorage->set(self::NAMESPACE, 'mcp.ip_allowlist', $clean);
    }
}
