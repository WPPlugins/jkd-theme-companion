<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions\Sanitizers;

use JkdToolkit\Modules\ThemeOptions\ControlDefinition;

/**
 * Per-type sanitizer for Theme Options control values.
 *
 * Implementations must be pure functions: they MUST NOT touch storage, hooks, or
 * global state. They receive a raw value and the control definition, and return
 * a normalized value safe for persistence.
 */
interface SanitizerInterface
{
    public function sanitize(mixed $value, ControlDefinition $def): mixed;

    /**
     * Validate type/shape for import. Return null when valid, otherwise an error
     * message describing what failed.
     */
    public function typeCheck(mixed $value, ControlDefinition $def): ?string;
}
