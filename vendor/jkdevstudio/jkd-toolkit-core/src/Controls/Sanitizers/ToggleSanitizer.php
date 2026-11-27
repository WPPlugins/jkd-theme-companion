<?php

declare(strict_types=1);

namespace JkdToolkit\Controls\Sanitizers;

use JkdToolkit\Controls\ControlDefinition;

/**
 * `toggle`: a boolean. The string forms other plugins store ('1', '0', 'yes',
 * 'off', ...) map through one word list, so 'false' is not read as true.
 */
final class ToggleSanitizer implements SanitizerInterface
{
    private const TRUE_WORDS  = ['1', 'true', 'yes', 'on'];
    private const FALSE_WORDS = ['', '0', 'false', 'no', 'off'];

    public function sanitize(mixed $value, ControlDefinition $def): bool
    {
        if (is_string($value)) {
            return in_array(strtolower(trim($value)), self::TRUE_WORDS, true);
        }

        return (bool) $value;
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        if (is_bool($value) || $value === 0 || $value === 1) {
            return null;
        }

        if (is_string($value) && in_array(strtolower(trim($value)), [...self::TRUE_WORDS, ...self::FALSE_WORDS], true)) {
            return null;
        }

        return 'must be a boolean';
    }
}
