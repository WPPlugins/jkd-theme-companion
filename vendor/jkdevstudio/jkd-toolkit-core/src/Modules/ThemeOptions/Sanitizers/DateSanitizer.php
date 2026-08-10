<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions\Sanitizers;

use JkdToolkit\Modules\ThemeOptions\ControlDefinition;

/**
 * Sanitizer for `date` controls.
 *
 * Storage shape: ISO-8601 string.
 *   - mode `date` (default): `YYYY-MM-DD`
 *   - mode `datetime`:        `YYYY-MM-DDTHH:mm` (HTML5 datetime-local format)
 *
 * Empty string is allowed (means "no date").
 *
 * Mode is configured via `$def->extra['mode']`.
 */
class DateSanitizer implements SanitizerInterface
{
    private const DATE_PATTERN     = '/^\d{4}-\d{2}-\d{2}$/';
    private const DATETIME_PATTERN = '/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/';

    public function sanitize(mixed $value, ControlDefinition $def): string
    {
        if (!is_string($value) || $value === '') {
            return $this->coerceDefault($def);
        }

        $pattern = $this->mode($def) === 'datetime' ? self::DATETIME_PATTERN : self::DATE_PATTERN;

        if (preg_match($pattern, $value)) {
            // Defensive: also confirm the date components actually parse
            $stamp = strtotime($value);
            if ($stamp !== false) {
                return $value;
            }
        }

        return $this->coerceDefault($def);
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        if (!is_string($value)) {
            return 'must be an ISO-8601 string';
        }

        if ($value === '') {
            return null;
        }

        $mode    = $this->mode($def);
        $pattern = $mode === 'datetime' ? self::DATETIME_PATTERN : self::DATE_PATTERN;

        if (!preg_match($pattern, $value)) {
            return $mode === 'datetime'
                ? 'must match YYYY-MM-DDTHH:mm'
                : 'must match YYYY-MM-DD';
        }

        if (strtotime($value) === false) {
            return 'is not a real calendar date';
        }

        return null;
    }

    private function mode(ControlDefinition $def): string
    {
        $explicit = $def->extra['mode'] ?? null;
        if ($explicit !== null) {
            return $explicit === 'datetime' ? 'datetime' : 'date';
        }
        if (!empty($def->extra['with_time'])) {
            return 'datetime';
        }
        return 'date';
    }

    private function coerceDefault(ControlDefinition $def): string
    {
        return is_string($def->default) ? $def->default : '';
    }
}
