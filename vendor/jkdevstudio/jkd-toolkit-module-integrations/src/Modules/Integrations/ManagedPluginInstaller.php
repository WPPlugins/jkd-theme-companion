<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Integrations;

use JkdToolkit\Modules\PluginInstaller\PluginInstaller;
use JkdToolkit\Services\LoggerInterface;

/**
 * The plugin installer the integrations screens drive: the base installer plus a
 * transient-backed progress trail the SPA polls, and the deactivate / state reads
 * an integrations list needs (state reads go through
 * {@see \JkdToolkit\Support\PluginState}).
 *
 * Progress lives under `jkd_toolkit_plugin_install_<key>` for ten minutes, written
 * as the upgrader advances (phases pending > downloading > extracting > installing >
 * done / failed).
 */
class ManagedPluginInstaller extends PluginInstaller
{
    private const TRANSIENT_PREFIX = 'jkd_toolkit_plugin_install_';
    private const TRANSIENT_TTL    = 600;

    public function __construct(?LoggerInterface $log = null)
    {
        parent::__construct($log, $this->setPhase(...));
    }

    /**
     * Deactivate an installed plugin file. No-op when already inactive.
     */
    public function deactivate(string $pluginFile): void
    {
        $this->loadUpgraderClasses();

        if (function_exists('is_plugin_active') && is_plugin_active($pluginFile)) {
            deactivate_plugins($pluginFile);
        }
    }

    /**
     * Read the current progress entry for an install key, or null.
     *
     * @return array<string, mixed>|null
     */
    public function getProgress(string $key): ?array
    {
        $value = get_transient(self::TRANSIENT_PREFIX . $key);
        return is_array($value) ? $value : null;
    }

    public function clearProgress(string $key): void
    {
        delete_transient(self::TRANSIENT_PREFIX . $key);
    }

    /**
     * @param array<string, mixed> $extra
     */
    public function setPhase(string $key, string $phase, array $extra = []): void
    {
        set_transient(
            self::TRANSIENT_PREFIX . $key,
            [...$extra, 'phase' => $phase, 'updated_at' => time()],
            self::TRANSIENT_TTL,
        );
    }

    /**
     * Public so an orchestrator that fails BEFORE the download (no URL from its
     * source) reports the same way: the `failed` phase, a log entry, the result shape.
     *
     * @return array{success: false, plugin_file: null, error: string, code: string}
     */
    public function fail(string $key, string $code, string $message): array
    {
        return parent::fail($key, $code, $message);
    }
}
