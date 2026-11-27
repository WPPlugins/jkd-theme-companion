<?php

declare(strict_types=1);

namespace JkdToolkit\Controls\Sanitizers;

use JkdToolkit\Controls\ChoiceGate;
use JkdToolkit\Controls\ControlDefinition;

/**
 * Single-pick choice controls (`select`, `radio` and their styled variants):
 * one string key from the control's choices, else the default.
 *
 * Keys compare as strings on both sides: PHP turns a numeric-string array key
 * ('31023', a post id) into an int, which a strict compare would never match.
 */
final class ChoiceSanitizer implements SanitizerInterface
{
    public function sanitize(mixed $value, ControlDefinition $def): mixed
    {
        // A non-scalar can never be a key; without this guard PHP casts an array
        // to the literal "Array".
        $candidate = is_string($value) || is_int($value) ? sanitize_text_field((string) $value) : '';

        // Disabled keys are refused before the dynamic-choices trust: that list is
        // registered statically, so a missing choice source is no reason to accept
        // a key whose precondition the theme says is gone.
        if (ChoiceGate::isDisabled($def, $candidate)) {
            return $def->default;
        }

        // Contextual choices may be unregistered on this request - the value is an
        // opaque key, not something to reset.
        if ($def->hasDynamicChoices()) {
            return $candidate;
        }

        return in_array($candidate, self::allowed($def), true) ? $candidate : $def->default;
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        if (!is_string($value) && !is_int($value)) {
            return 'must be a string';
        }

        if ($def->hasDynamicChoices()) {
            return null;
        }

        if (ChoiceGate::isDisabled($def, (string) $value)) {
            return 'is disabled on this site';
        }

        $allowed = self::allowed($def);

        return in_array((string) $value, $allowed, true) ? null : 'must be one of: ' . implode(', ', $allowed);
    }

    /** @return list<string> */
    private static function allowed(ControlDefinition $def): array
    {
        return array_map('strval', array_keys($def->resolvedChoices()));
    }
}
