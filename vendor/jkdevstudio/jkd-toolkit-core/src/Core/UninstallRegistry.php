<?php

declare(strict_types=1);

namespace JkdToolkit\Core;

/**
 * Keyed registry of per-module uninstall callbacks.
 *
 * During Bootstrap::uninstall() each package's bootstrap.php attaches an
 * `add_action('jkd-toolkit/register_uninstall', ...)` callback that pushes its
 * cleanup closure into this registry. After all packages have registered,
 * Bootstrap fires the callbacks in registration order.
 *
 * Keyed (instead of an append-only list) so a module loaded twice cannot
 * register two cleanup callbacks under the same key - the second
 * registration silently overwrites the first.
 *
 * Failure semantics: uninstall MUST be resilient. One module's cleanup
 * failure cannot block another module's cleanup, otherwise the user is
 * left with partial state and no way to retry. Exceptions are caught
 * inside fire(); when WP_DEBUG is on they get logged via error_log so
 * developers see them in their dev sandbox.
 */
final class UninstallRegistry
{
    /** @var array<string, callable> */
    private array $callbacks = [];

    /**
     * Register a cleanup callback under $key. Re-registration overwrites.
     */
    public function add(string $key, callable $callback): void
    {
        $this->callbacks[$key] = $callback;
    }

    /**
     * Invoke every registered callback in registration order. Each
     * callback's exceptions are swallowed so one failure does not block
     * the others - WP uninstall context has no UI to surface errors.
     */
    public function fire(): void
    {
        foreach ($this->callbacks as $key => $callback) {
            try {
                $callback();
            } catch (\Throwable $e) {
                if (defined('WP_DEBUG') && WP_DEBUG && function_exists('error_log')) {
                    // phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log -- debug-only diagnostic, WP_DEBUG-guarded.
                    error_log(sprintf(
                        '[JkdToolkit uninstall] %s callback failed: %s',
                        $key,
                        $e->getMessage()
                    ));
                }
            }
        }
    }

    /** @return list<string> registered keys, in insertion order */
    public function keys(): array
    {
        return array_keys($this->callbacks);
    }

    public function has(string $key): bool
    {
        return isset($this->callbacks[$key]);
    }
}
