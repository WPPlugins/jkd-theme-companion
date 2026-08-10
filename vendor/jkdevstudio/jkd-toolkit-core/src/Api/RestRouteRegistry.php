<?php

declare(strict_types=1);

namespace JkdToolkit\Api;

use JkdToolkit\Core\HookManager;

/**
 * Registry where each module pushes a callback that registers its REST routes.
 *
 * This registry replaces the monolithic Routes::registerRoutes() with this pattern:
 * every module owns its own routes, declares them in its bootstrap.php, and
 * pushes a closure into the registry. On `rest_api_init`, the registry fires
 * every callback in registration order, passing the shared `jkd-toolkit/v1`
 * namespace string so modules do not duplicate it.
 *
 * Keeping registration in callbacks (rather than directly hooking each module
 * to `rest_api_init`) preserves a single boot narrative: the order of
 * registration is the order of bootstrap.php load, which is deterministic and
 * inspectable in one place.
 */
class RestRouteRegistry
{
    public const NAMESPACE = 'jkd-toolkit/v1';

    /**
     * Callbacks receive the REST namespace string as their only argument:
     *   function (string $namespace): void { register_rest_route($namespace, ...); }
     *
     * @var array<callable>
     */
    private array $callbacks = [];

    /**
     * Add a route-registration callback. Order of `add()` calls is preserved
     * and matches the order callbacks fire in `register_rest_route`.
     */
    public function add(callable $callback): void
    {
        $this->callbacks[] = $callback;
    }

    /**
     * Hook the registry to `rest_api_init`. Called from core's orchestration
     * pass; modules never call this themselves.
     */
    public function register(HookManager $hooks): void
    {
        $hooks->action('rest_api_init', [$this, 'fire']);
    }

    /**
     * Invoke every registered callback. Public so tests can drive the
     * registration loop without firing real WP hooks.
     */
    public function fire(): void
    {
        foreach ($this->callbacks as $callback) {
            $callback(self::NAMESPACE);
        }
    }

    /**
     * Introspection helper for diagnostics: number of registered callbacks
     * (one per module that owns REST routes).
     */
    public function count(): int
    {
        return count($this->callbacks);
    }
}
