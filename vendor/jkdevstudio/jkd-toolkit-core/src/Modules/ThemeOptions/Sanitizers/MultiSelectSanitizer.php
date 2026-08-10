<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions\Sanitizers;

use JkdToolkit\Modules\ThemeOptions\ChoiceGate;
use JkdToolkit\Modules\ThemeOptions\ControlDefinition;

/**
 * Sanitizer for `multi_select` controls.
 *
 * Storage shape: `list<string>` - ordered list of selected choice keys.
 *
 * Behavior:
 *   - Filters input to only keys present in `$def->choices`.
 *   - Preserves caller-supplied ordering (so sortable controls round-trip correctly).
 *   - De-duplicates while preserving first occurrence.
 *   - Truncates to `extra.max` when set.
 *   - `extra.min` is informational; sanitizer does not pad to min (UI enforces it).
 */
class MultiSelectSanitizer implements SanitizerInterface
{
    public function sanitize(mixed $value, ControlDefinition $def): array
    {
        if (!is_array($value)) {
            return $this->coerceDefault($def);
        }

        $allowed = $this->allowedKeys($def);
        $max     = $this->resolveMax($def);

        $out  = [];
        $seen = [];

        foreach ($value as $key) {
            if (!is_string($key) && !is_int($key)) {
                continue;
            }
            $key = (string) $key;

            if (!in_array($key, $allowed, strict: true)) {
                continue;
            }

            if (isset($seen[$key])) {
                continue;
            }

            $out[]      = $key;
            $seen[$key] = true;

            if ($max !== null && count($out) >= $max) {
                break;
            }
        }

        return $out;
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        if (!is_array($value)) {
            return 'must be a list of choice keys';
        }

        $allowed = $this->allowedKeys($def);

        foreach ($value as $i => $key) {
            if (!is_string($key) && !is_int($key)) {
                return "[{$i}]: must be a string";
            }
            if (!in_array((string) $key, $allowed, strict: true)) {
                return "[{$i}]: \"{$key}\" is not in choices";
            }
        }

        $min = $this->resolveMin($def);
        if ($min !== null && count($value) < $min) {
            return "must have at least {$min} item(s)";
        }

        $max = $this->resolveMax($def);
        if ($max !== null && count($value) > $max) {
            return "must have at most {$max} item(s)";
        }

        return null;
    }

    /**
     * resolvedChoices(), not the raw `choices`: a control whose option set comes
     * from a lazy `choicesCallback` has an EMPTY static map, and validating against
     * that drops every value the control actually offered.
     *
     * PHP casts a numeric array key to int, so a `['1' => 'One']` choice map
     * yields int keys while the submitted values arrive as strings. Compare as
     * strings on both sides or the strict in_array() drops every value.
     *
     * Keys the theme disabled (`extra.disabled`) are subtracted: an unavailable
     * member is dropped from the list while the rest of the selection survives.
     *
     * @return list<string>
     */
    private function allowedKeys(ControlDefinition $def): array
    {
        return ChoiceGate::withoutDisabled(
            $def,
            array_map('strval', array_keys($def->resolvedChoices())),
        );
    }

    /**
     * @return list<string>
     */
    private function coerceDefault(ControlDefinition $def): array
    {
        $default = $def->default;
        if (!is_array($default)) {
            return [];
        }
        return array_values(array_filter(
            array_map(fn($v) => is_string($v) || is_int($v) ? (string) $v : null, $default),
            fn($v) => $v !== null,
        ));
    }

    private function resolveMin(ControlDefinition $def): ?int
    {
        $v = $def->extra['min'] ?? null;
        return is_int($v) && $v >= 0 ? $v : null;
    }

    private function resolveMax(ControlDefinition $def): ?int
    {
        $v = $def->extra['max'] ?? null;
        return is_int($v) && $v >= 0 ? $v : null;
    }
}
