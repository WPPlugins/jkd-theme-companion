<?php

declare(strict_types=1);

namespace JkdToolkit\Controls\Sanitizers;

use JkdToolkit\Controls\ControlDefinition;

/**
 * Email sanitizer - accepts a string, normalizes via sanitize_email(),
 * validates with is_email(). Empty string passes through (means "unset").
 */
class EmailSanitizer implements SanitizerInterface
{
    public function sanitize(mixed $value, ControlDefinition $def): string
    {
        if (!is_string($value)) {
            return is_string($def->default) ? $def->default : '';
        }
        $value = sanitize_email($value);
        if ($value === '') {
            return '';
        }
        if (is_email($value) === false) {
            return is_string($def->default) ? $def->default : '';
        }
        return $value;
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        if (!is_string($value)) {
            return 'must be a string email address';
        }
        if ($value === '') {
            return null;
        }
        return is_email($value) === false ? 'is not a valid email address' : null;
    }
}
