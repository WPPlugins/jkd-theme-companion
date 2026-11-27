<?php

declare(strict_types=1);

namespace JkdToolkit\Cli;

use JkdToolkit\Core\HookManager;

/**
 * Registry where each module pushes a callback that registers its WP-CLI
 * commands (`WP_CLI::add_command('jkd-toolkit <noun>', ...)`). Mirrors
 * {@see \JkdToolkit\Api\RestRouteRegistry}. The whole seam no-ops outside a WP-CLI
 * run, so modules push their commands unconditionally.
 *
 * WP-CLI is NOT free from the Abilities API - these commands are thin
 * hand-written adapters over the SAME service methods the abilities delegate to.
 */
class CliRegistry
{
    /** @var array<callable> */
    private array $callbacks = [];

    /**
     * Add a command-registration callback:
     *   function (): void { WP_CLI::add_command('jkd-toolkit foo', $handler); }
     */
    public function add(callable $callback): void
    {
        $this->callbacks[] = $callback;
    }

    /**
     * Hook the registry to `cli_init`. Called from core-app's bootstrap.php at
     * `jkd-toolkit/register_modules` priority 90; no-ops when not running under WP-CLI.
     */
    public function register(HookManager $hooks): void
    {
        if (!defined('WP_CLI') || !WP_CLI) {
            return;
        }
        $hooks->action('cli_init', [$this, 'fire']);
    }

    /** Invoke every registered command callback in registration order. */
    public function fire(): void
    {
        foreach ($this->callbacks as $callback) {
            $callback();
        }
    }

    public function count(): int
    {
        return count($this->callbacks);
    }
}
