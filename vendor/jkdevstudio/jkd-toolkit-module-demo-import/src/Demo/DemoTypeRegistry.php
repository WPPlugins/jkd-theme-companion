<?php

declare(strict_types=1);

namespace JkdToolkit\Demo;

/**
 * Active demo-import content types. This module registers `demos`; optional add-on
 * packages register their own type into this shared registry. The catalogue,
 * the pack engine and the SPA expose only the registered types.
 *
 * Bound as a container singleton; add-on bootstraps resolve it and call
 * register() at `jkd-toolkit/register_modules` time, before any catalogue read.
 */
final class DemoTypeRegistry
{
    /** @var array<string, bool> type => whether it accepts required_plugins/integrations. */
    private array $types = [];

    /**
     * Register a content type. `$acceptsPlugins` is true only for types that
     * may carry `required_plugins` / `required_integrations` (demos + pages).
     */
    public function register(string $type, bool $acceptsPlugins = false): void
    {
        $this->types[$type] = $acceptsPlugins;
    }

    /** @return list<string> */
    public function types(): array
    {
        return array_keys($this->types);
    }

    public function has(string $type): bool
    {
        return isset($this->types[$type]);
    }

    public function acceptsPlugins(string $type): bool
    {
        return $this->types[$type] ?? false;
    }
}
