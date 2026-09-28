<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions\Sanitizers;

use JkdToolkit\Modules\ThemeOptions\Breakpoints;
use JkdToolkit\Modules\ThemeOptions\ControlDefinition;
use JkdToolkit\Modules\ThemeOptions\ResponsiveDefaults;
use JkdToolkit\Modules\ThemeOptions\TypographyValue;

/**
 * Wraps an inner per-type sanitizer to handle responsive values.
 *
 * Value shape: one key per breakpoint the control authors ({@see Breakpoints}).
 * Missing breakpoints fall through via {@see ResponsiveDefaults}: a stored
 * breakpoint wins, else the control's per-breakpoint default, else the next
 * wider breakpoint. The control default may be a scalar OR a per-breakpoint map.
 *
 * Only the legs the user set are stored (plus the widest, always). An unset leg
 * stays unset so it keeps following the wider one: set 15 on Desktop and Tablet /
 * Mobile read 15 until they are changed by hand. Storing the resolved map would
 * pin every leg to whatever it resolved to at the first save.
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
            if ($breakpoint === $breakpoints[0] || array_key_exists($breakpoint, $value)) {
                $sanitized[$breakpoint] = $inner($bpValue, $def);
            }
        }

        return $this->shareSubfields($sanitized, $def);
    }

    /**
     * Copy a composite control's SHARED subfields from the base (widest) leg into
     * every other leg, so storage says once what the value means once. Without it
     * a shared axis keeps whatever each leg happened to inherit from the control
     * default, and the two disagree the moment the base leg is edited.
     *
     * Only `typography` declares shared subfields today (family always, plus
     * `extra.shared_fields`); every other type passes through untouched.
     *
     * @param  array<string, mixed> $legs
     * @return array<string, mixed>
     */
    private function shareSubfields(array $legs, ControlDefinition $def): array
    {
        if ($def->type !== 'typography' || $legs === []) {
            return $legs;
        }

        $base = reset($legs);
        if (!is_array($base)) {
            return $legs;
        }

        foreach (TypographyValue::sharedFields($def) as $field) {
            if (!array_key_exists($field, $base)) {
                continue;
            }
            foreach ($legs as $breakpoint => $leg) {
                if (is_array($leg)) {
                    $legs[$breakpoint][$field] = $base[$field];
                }
            }
        }

        return $legs;
    }

    /**
     * @param  array<mixed> $value
     */
    public function hasResponsiveShape(array $value): bool
    {
        return Breakpoints::isResponsiveShape($value);
    }
}
