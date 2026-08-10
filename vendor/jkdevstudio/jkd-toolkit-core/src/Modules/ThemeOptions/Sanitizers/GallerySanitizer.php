<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions\Sanitizers;

use JkdToolkit\Modules\ThemeOptions\ControlDefinition;

/**
 * Sanitizer for `gallery` controls - multi-image picker.
 *
 * Storage shape: `list<int>` - ordered list of WP attachment IDs.
 *
 * Behavior:
 *   - Casts each entry to absint, drops zero/negative values.
 *   - Preserves ordering (gallery order matters for carousels/slideshows).
 *   - Truncates at extra.max.
 *   - extra.min is informational; UI enforces it.
 */
class GallerySanitizer implements SanitizerInterface
{
    public function sanitize(mixed $value, ControlDefinition $def): array
    {
        if (!is_array($value)) {
            return [];
        }

        $max = $this->resolveMax($def);

        $out = [];
        foreach ($value as $id) {
            $absId = absint($id);
            if ($absId <= 0) {
                continue;
            }
            $out[] = $absId;

            if ($max !== null && count($out) >= $max) {
                break;
            }
        }

        return $out;
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        if (!is_array($value)) {
            return 'must be a list of attachment IDs';
        }

        foreach ($value as $i => $id) {
            if (!is_int($id) || $id < 0) {
                return "[{$i}]: must be a non-negative integer";
            }
        }

        $min = $this->resolveMin($def);
        if ($min !== null && count($value) < $min) {
            return "must contain at least {$min} image(s)";
        }

        $max = $this->resolveMax($def);
        if ($max !== null && count($value) > $max) {
            return "must contain at most {$max} image(s)";
        }

        return null;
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
