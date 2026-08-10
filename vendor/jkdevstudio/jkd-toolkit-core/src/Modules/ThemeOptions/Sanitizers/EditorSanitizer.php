<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions\Sanitizers;

use JkdToolkit\Modules\ThemeOptions\ControlDefinition;

/**
 * Sanitizer for `editor` controls (rich-text WYSIWYG).
 *
 * Storage shape: HTML string passed through `wp_kses_post` so only safe tags
 * survive. Falls back to default (or empty string) for non-string input.
 */
class EditorSanitizer implements SanitizerInterface
{
    public function sanitize(mixed $value, ControlDefinition $def): string
    {
        if (!is_string($value)) {
            $value = is_string($def->default) ? $def->default : '';
        }

        if (function_exists('wp_kses_post')) {
            return wp_kses_post($value);
        }

        return $value;
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        return is_string($value) ? null : 'must be an HTML string';
    }
}
