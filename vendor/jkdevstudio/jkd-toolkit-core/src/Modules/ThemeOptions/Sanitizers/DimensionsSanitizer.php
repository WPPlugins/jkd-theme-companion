<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions\Sanitizers;

use JkdToolkit\Modules\ThemeOptions\ControlDefinition;

/**
 * Sanitizer for `dimensions` controls.
 *
 * Storage shape:
 *   [
 *     'top'    => float|int,
 *     'right'  => float|int,
 *     'bottom' => float|int,
 *     'left'   => float|int,
 *     'unit'   => 'px' | 'rem' | 'em' | '%',
 *     'linked' => bool,
 *   ]
 *
 * Allowed sides + units controlled via `$def->extra`:
 *   - extra.sides         (list<string>)  - defaults to all 4 sides; subset valid (e.g. ['top','bottom'])
 *   - extra.allowed_units (list<string>)  - defaults to ['px','rem','em','%']
 *
 * Sides not in `extra.sides` are zeroed regardless of input.
 */
class DimensionsSanitizer implements SanitizerInterface
{
    private const ALL_SIDES         = ['top', 'right', 'bottom', 'left'];
    private const DEFAULT_UNITS     = ['px', 'rem', 'em', '%'];

    public function sanitize(mixed $value, ControlDefinition $def): array
    {
        $sides   = $this->resolveSides($def);
        $units   = $this->resolveAllowedUnits($def);
        $default = $this->normalizeShape($def->default ?? [], $sides, $units, $units[0] ?? 'px');

        $input = is_array($value) ? $value : [];

        $out = [];
        foreach (self::ALL_SIDES as $side) {
            if (!in_array($side, $sides, strict: true)) {
                $out[$side] = 0;
                continue;
            }
            $out[$side] = $this->sanitizeSideValue($input[$side] ?? $default[$side] ?? 0);
        }

        $unit = isset($input['unit']) && in_array($input['unit'], $units, strict: true)
            ? (string) $input['unit']
            : ($default['unit'] ?? $units[0] ?? 'px');

        $out['unit']   = $unit;
        $out['linked'] = (bool) ($input['linked'] ?? $default['linked'] ?? false);

        return $out;
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        if (!is_array($value)) {
            return 'must be a dimensions object { top, right, bottom, left, unit, linked }';
        }

        $units = $this->resolveAllowedUnits($def);

        foreach (self::ALL_SIDES as $side) {
            if (!array_key_exists($side, $value)) {
                continue;
            }
            if (!is_int($value[$side]) && !is_float($value[$side])) {
                return "{$side}: must be a number";
            }
        }

        if (array_key_exists('unit', $value) && !in_array($value['unit'], $units, strict: true)) {
            return 'unit: must be one of ' . implode(', ', $units);
        }

        if (array_key_exists('linked', $value) && !is_bool($value['linked'])) {
            return 'linked: must be a boolean';
        }

        return null;
    }

    /**
     * @return list<string>
     */
    private function resolveSides(ControlDefinition $def): array
    {
        $sides = $def->extra['sides'] ?? self::ALL_SIDES;

        if (!is_array($sides)) {
            return self::ALL_SIDES;
        }

        $clean = array_values(array_intersect(self::ALL_SIDES, array_map('strval', $sides)));
        return $clean === [] ? self::ALL_SIDES : $clean;
    }

    /**
     * @return list<string>
     */
    private function resolveAllowedUnits(ControlDefinition $def): array
    {
        $units = $def->extra['allowed_units'] ?? self::DEFAULT_UNITS;

        if (!is_array($units) || $units === []) {
            return self::DEFAULT_UNITS;
        }

        return array_values(array_filter(array_map('strval', $units), fn(string $u) => $u !== ''));
    }

    /**
     * @param  list<string> $sides
     * @param  list<string> $units
     * @return array{top:int|float, right:int|float, bottom:int|float, left:int|float, unit:string, linked:bool}
     */
    private function normalizeShape(mixed $raw, array $sides, array $units, string $defaultUnit): array
    {
        $raw = is_array($raw) ? $raw : [];

        $shape = [
            'top'    => $this->sanitizeSideValue($raw['top'] ?? 0),
            'right'  => $this->sanitizeSideValue($raw['right'] ?? 0),
            'bottom' => $this->sanitizeSideValue($raw['bottom'] ?? 0),
            'left'   => $this->sanitizeSideValue($raw['left'] ?? 0),
            'unit'   => isset($raw['unit']) && in_array($raw['unit'], $units, strict: true)
                ? (string) $raw['unit']
                : $defaultUnit,
            'linked' => (bool) ($raw['linked'] ?? false),
        ];

        foreach (self::ALL_SIDES as $side) {
            if (!in_array($side, $sides, strict: true)) {
                $shape[$side] = 0;
            }
        }

        return $shape;
    }

    private function sanitizeSideValue(mixed $value): int|float
    {
        if (is_int($value) || is_float($value)) {
            return $value;
        }
        if (is_numeric($value)) {
            $float = (float) $value;
            return fmod($float, 1.0) === 0.0 ? (int) $float : $float;
        }
        return 0;
    }
}
