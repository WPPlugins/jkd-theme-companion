<?php

declare(strict_types=1);

namespace JkdToolkit\Controls\Sanitizers;

use JkdToolkit\Controls\ControlDefinition;

/**
 * Per-type sanitizer for control values, shared by every settings store.
 *
 * Implementations must be pure functions: they MUST NOT touch storage, hooks, or
 * global state. They receive a raw value and the control definition, and return
 * a normalized value safe for persistence.
 */
interface SanitizerInterface
{
    public function sanitize(mixed $value, ControlDefinition $def): mixed;

    /**
     * Validate type/shape for the programmatic writers and imports. Return null
     * when valid, otherwise an error message describing what failed.
     */
    public function typeCheck(mixed $value, ControlDefinition $def): ?string;
}
