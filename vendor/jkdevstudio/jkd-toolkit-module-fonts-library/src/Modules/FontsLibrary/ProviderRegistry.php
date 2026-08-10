<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary;

use JkdToolkit\Modules\FontsLibrary\Providers\FontProviderInterface;

/**
 * Holds provider instances keyed by slug. The enabled() method filters by
 * the config map injected at construction time (true = enabled, false = disabled,
 * missing = default true).
 */
class ProviderRegistry
{
    /** @var array<string, FontProviderInterface> */
    private array $providers = [];

    /** @param array<string, bool> $enabledMap */
    public function __construct(
        private readonly array $enabledMap = [],
    ) {}

    public function register(FontProviderInterface $provider): void
    {
        $this->providers[$provider->slug()] = $provider;
    }

    public function get(string $slug): ?FontProviderInterface
    {
        return $this->providers[$slug] ?? null;
    }

    /** @return list<FontProviderInterface> */
    public function all(): array
    {
        return array_values($this->providers);
    }

    /** @return list<FontProviderInterface> */
    public function enabled(): array
    {
        $out = [];
        foreach ($this->providers as $slug => $provider) {
            if (($this->enabledMap[$slug] ?? true) === true) {
                $out[] = $provider;
            }
        }
        return $out;
    }
}
