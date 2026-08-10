<?php

declare(strict_types=1);

namespace JkdToolkit\Core;

class Container
{
    /** @var array<string, callable> */
    private array $bindings = [];

    /** @var array<string, mixed> */
    private array $instances = [];

    /** @var array<string> Tracks resolution chain for circular dependency detection */
    private array $resolving = [];

    /**
     * Bind an abstract to a factory closure.
     * Each call to make() invokes the factory and returns a new instance.
     */
    public function bind(string $abstract, callable $factory): void
    {
        $this->bindings[$abstract] = $factory;
    }

    /**
     * Bind an abstract to a factory that runs once and caches the result.
     * Subsequent calls to make() return the same instance.
     */
    public function singleton(string $abstract, callable $factory): void
    {
        $this->bindings[$abstract] = function () use ($abstract, $factory): mixed {
            if (!isset($this->instances[$abstract])) {
                $this->instances[$abstract] = $factory($this);
            }
            return $this->instances[$abstract];
        };
    }

    /**
     * Resolve an abstract from the container.
     *
     * @throws \RuntimeException on circular dependency or missing binding
     */
    public function make(string $abstract): mixed
    {
        if (in_array($abstract, $this->resolving, true)) {
            throw new \RuntimeException(
                esc_html('Circular dependency detected: ' . implode(' -> ', $this->resolving) . ' -> ' . $abstract)
            );
        }

        if (!$this->has($abstract)) {
            throw new \RuntimeException(esc_html("No binding found for: {$abstract}"));
        }

        $this->resolving[] = $abstract;
        try {
            return ($this->bindings[$abstract])($this);
        } finally {
            // Always pop, even when the factory throws. Without finally a failing
            // factory would leave $abstract on the stack, so every later make()
            // of it would misreport a "Circular dependency" instead of resurfacing
            // the real error - turning one transient failure into a permanent one.
            array_pop($this->resolving);
        }
    }

    /**
     * Check whether an abstract has a registered binding.
     */
    public function has(string $abstract): bool
    {
        return isset($this->bindings[$abstract]);
    }
}
