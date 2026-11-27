<?php

declare(strict_types=1);

namespace JkdToolkit\Controls\CssEmitters;

/**
 * Resolves the appropriate EmitterInterface for a given control type.
 *
 * Defaults to ScalarEmitter for unregistered types. The structured types
 * (dimensions, typography, font_picker) get dedicated emitters via register(),
 * wired in core's bootstrap.php.
 */
class EmitterRegistry
{
    /** @var array<string, EmitterInterface> */
    private array $emitters = [];

    private EmitterInterface $default;

    public function __construct(?EmitterInterface $default = null)
    {
        $this->default = $default ?? new ScalarEmitter();
    }

    public function register(string $type, EmitterInterface $emitter): void
    {
        $this->emitters[$type] = $emitter;
    }

    public function get(string $type): EmitterInterface
    {
        return $this->emitters[$type] ?? $this->default;
    }

    public function has(string $type): bool
    {
        return isset($this->emitters[$type]);
    }
}
