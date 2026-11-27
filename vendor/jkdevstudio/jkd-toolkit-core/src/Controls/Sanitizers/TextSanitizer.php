<?php

declare(strict_types=1);

namespace JkdToolkit\Controls\Sanitizers;

use JkdToolkit\Controls\ControlDefinition;

/**
 * `text` (single line) and `textarea` (multi-line, newlines kept). A number
 * counts as text - it has one obvious string form - anything else non-scalar
 * becomes '' instead of PHP's "Array".
 */
final class TextSanitizer implements SanitizerInterface
{
    public function __construct(private readonly bool $multiline = false) {}

    public function sanitize(mixed $value, ControlDefinition $def): string
    {
        $text = is_scalar($value) ? (string) $value : '';

        return $this->multiline ? sanitize_textarea_field($text) : sanitize_text_field($text);
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        return is_string($value) || is_int($value) || is_float($value) ? null : 'must be a string';
    }
}
