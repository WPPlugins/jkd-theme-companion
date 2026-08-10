<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions\Sanitizers;

use JkdToolkit\Modules\ThemeOptions\ChoiceGate;
use JkdToolkit\Modules\ThemeOptions\ControlDefinition;

/**
 * Sanitizer for `choose` controls - semantically identical to a single-select
 * but rendered as an icon button group on the frontend.
 *
 * Storage shape: string (one of `$def->choices` keys, falls back to default).
 */
class ChooseSanitizer implements SanitizerInterface
{
    public function sanitize(mixed $value, ControlDefinition $def): string
    {
        $value   = is_string($value) || is_int($value) ? (string) $value : '';
        $allowed = $this->allowedKeys($def);

        if (in_array($value, $allowed, strict: true)) {
            return $value;
        }

        $default = is_string($def->default) ? $def->default : '';
        return in_array($default, $allowed, strict: true)
            ? $default
            : ((string) ($allowed[0] ?? ''));
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        if (!is_string($value)) {
            return 'must be a string';
        }
        $allowed = $this->allowedKeys($def);
        if (!in_array($value, $allowed, strict: true)) {
            return 'must be one of: ' . implode(', ', $allowed);
        }
        return null;
    }

    /**
     * resolvedChoices(), not the raw `choices`: a control whose option set comes
     * from a lazy `choicesCallback` has an EMPTY static map, and this sanitizer
     * falls back to the FIRST allowed key - so validating against the wrong set
     * does not merely drop the value, it silently writes a different one.
     *
     * PHP casts a numeric array key to int while the submitted value arrives as a
     * string, so both sides are compared as strings.
     *
     * Keys the theme disabled (`extra.disabled`) are subtracted, so a disabled key
     * can neither be stored nor be chosen as the fallback.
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
}
