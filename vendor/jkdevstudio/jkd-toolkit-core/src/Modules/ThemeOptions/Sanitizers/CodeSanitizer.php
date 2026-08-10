<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions\Sanitizers;

use JkdToolkit\Modules\ThemeOptions\ControlDefinition;

/**
 * Sanitizer for `code` controls (CSS/HTML snippets).
 *
 * Storage shape: raw text string (preserved as-is - no kses, no trim).
 *
 * Themes are responsible for the trust boundary: the value is typically
 * emitted on the frontend as a `<style>` or `<script>`-style block, so
 * the surrounding theme code must escape or constrain context appropriately.
 */
class CodeSanitizer implements SanitizerInterface
{
    public function sanitize(mixed $value, ControlDefinition $def): string
    {
        if (!is_string($value)) {
            return is_string($def->default) ? $def->default : '';
        }
        return $value;
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        return is_string($value) ? null : 'must be a code string';
    }
}
