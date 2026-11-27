<?php

declare(strict_types=1);

namespace JkdToolkit\Controls\Sanitizers;

use JkdToolkit\Controls\ControlDefinition;

/**
 * `number` / `range`: numeric, clamped to min/max. A non-integer step keeps a
 * float; otherwise the value is an int (truncated). Non-numeric input falls back to the
 * default (0 when the default is not a number).
 */
final class NumberSanitizer implements SanitizerInterface
{
    public function sanitize(mixed $value, ControlDefinition $def): int|float
    {
        if (!is_numeric($value)) {
            $value = is_numeric($def->default) ? $def->default : 0;
        }

        $number = $def->isFloatStep() ? (float) $value : (int) $value;

        if ($def->min !== null && $number < $def->min) {
            $number = $def->min;
        }
        if ($def->max !== null && $number > $def->max) {
            $number = $def->max;
        }

        return $def->isFloatStep() ? (float) $number : (int) $number;
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        if (is_bool($value) || !is_numeric($value)) {
            return 'must be a number';
        }

        if ($def->min !== null && $value < $def->min) {
            return "must be >= {$def->min}";
        }

        if ($def->max !== null && $value > $def->max) {
            return "must be <= {$def->max}";
        }

        return null;
    }
}
