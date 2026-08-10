<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions\Sanitizers;

/**
 * Lookup of per-type SanitizerInterface implementations.
 *
 * ThemeOptionsStorage consults the registry first; if no sanitizer is registered
 * for a control type, storage falls back to its built-in match() handlers
 * (text, color, image, toggle, select, radio, number, range, textarea).
 */
class SanitizerRegistry
{
    /** @var array<string, SanitizerInterface> */
    private array $sanitizers = [];

    public function register(string $type, SanitizerInterface $sanitizer): void
    {
        $this->sanitizers[$type] = $sanitizer;
    }

    public function get(string $type): ?SanitizerInterface
    {
        return $this->sanitizers[$type] ?? null;
    }

    public function has(string $type): bool
    {
        return isset($this->sanitizers[$type]);
    }
}
