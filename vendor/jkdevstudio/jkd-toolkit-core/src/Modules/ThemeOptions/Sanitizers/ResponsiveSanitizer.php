<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions\Sanitizers;

use JkdToolkit\Modules\ThemeOptions\Breakpoints;
use JkdToolkit\Modules\ThemeOptions\ControlDefinition;
use JkdToolkit\Modules\ThemeOptions\ResponsiveDefaults;

/**
 * Wraps an inner per-type sanitizer to handle responsive values.
 *
 * Value shape: one key per breakpoint the control authors ({@see Breakpoints}).
 * Missing breakpoints fall through via {@see ResponsiveDefaults}: a stored
 * breakpoint wins, else the control's per-breakpoint default, else the next
 * wider breakpoint. The control default may be a scalar OR a per-breakpoint map.
 *
 * A breakpoint the control does not author is dropped here, so turning an
 * opt-in breakpoint back off cannot leave an orphan leg in storage that the
 * emitters would still write to the cascade.
 *
 * Scalar values (legacy/migration) are gracefully upgraded into every breakpoint
 * with the same value.
 *
 * The wrapper is a meta-helper - it does NOT implement SanitizerInterface itself,
 * because its public API takes a callable (so it can compose with built-in inline
 * sanitizers in Storage as well as registry-based sanitizers).
 */
class ResponsiveSanitizer
{
    /**
     * @param  callable(mixed, ControlDefinition): mixed $inner
     * @return array<string, mixed>
     */
    public function wrap(mixed $value, ControlDefinition $def, callable $inner): array
    {
        $breakpoints = $def->activeBreakpoints() ?: Breakpoints::core();

        if (!is_array($value) || !$this->hasResponsiveShape($value)) {
            $value = array_fill_keys($breakpoints, $value);
        }

        $sanitized = [];
        foreach (ResponsiveDefaults::resolve($value, $def->default, $breakpoints) as $breakpoint => $bpValue) {
            $sanitized[$breakpoint] = $inner($bpValue, $def);
        }

        return $sanitized;
    }

    /**
     * @param  array<mixed> $value
     */
    public function hasResponsiveShape(array $value): bool
    {
        return Breakpoints::isResponsiveShape($value);
    }
}
