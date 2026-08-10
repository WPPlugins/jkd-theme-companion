<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions\Sanitizers;

use JkdToolkit\Modules\ThemeOptions\ColorValidator;
use JkdToolkit\Modules\ThemeOptions\ControlDefinition;

/**
 * Sanitizer for `repeater` controls - repeatable groups of simplified inner
 * controls (e.g. menu items, social links, ticker entries).
 *
 * Storage shape: `array<int, array<string, mixed>>` (list of rows, each row a
 * `field_id => value` map).
 *
 * Inner controls are restricted to a flat subset (no responsive, no nested
 * repeater): text, textarea, color, image, toggle, select, number, url, date,
 * icon_picker, post_object. Anything else is treated as text.
 *
 * `url` stores a PLAIN string inside a row (not the `{url, is_external, nofollow}`
 * object a top-level url control uses) - every repeater surface (Custom Fields
 * metabox, Customizer rows, SPA rows) renders it as a single input.
 *
 * An inner field MAY carry a `condition` (single/compound, same shape as a
 * top-level control) referencing a SIBLING field id in the same row. Like
 * top-level conditions this is a render-only concern: the SPA hides the field
 * when its condition is unmet, but a hidden field keeps its stored value (this
 * sanitizer stores every declared field regardless), mirroring how hidden
 * top-level controls retain their value on save.
 *
 * Configuration via `$def->extra`:
 *   - fields  (list<{id, type, label?, default?, choices?}>)
 *   - row_min (int) - enforced from the bottom (rows below are dropped) ... actually
 *                     `row_min` is informational; UI enforces it. Sanitizer leaves
 *                     trailing rows alone.
 *   - row_max (int) - sanitizer truncates excess rows.
 *
 * Composition: this sanitizer accepts an injected per-type sanitizer dispatcher
 * (typically `IconPickerSanitizer` for icon_picker; built-ins for the rest).
 */
class RepeaterSanitizer implements SanitizerInterface
{
    /**
     * Hard cap on the number of stored rows. Per-control `extra.row_max` values
     * are clamped to this ceiling regardless of what a theme registers.
     */
    private const HARD_ROW_CAP = 64;

    /**
     * Optional dispatcher for inner control types that need a registered sanitizer
     * (currently `icon_picker` is the only one in the simplified inner set that
     * benefits from it). Built-in scalar types are sanitized inline.
     *
     * @param  ?\Closure(string $type, mixed $value, array $fieldDef): mixed $innerDispatcher
     */
    public function __construct(
        private readonly ?\Closure $innerDispatcher = null,
    ) {}

    public function sanitize(mixed $value, ControlDefinition $def): array
    {
        if (!is_array($value)) {
            return [];
        }

        $fields = $this->resolveFields($def);
        $rowMax = $this->resolveRowMax($def);

        $sanitized = [];
        $count     = 0;

        foreach ($value as $row) {
            if (!is_array($row)) {
                continue;
            }
            if ($rowMax !== null && $count >= $rowMax) {
                break;
            }

            $sanitizedRow = [];
            foreach ($fields as $fieldDef) {
                $fid   = $fieldDef['id'];
                $raw   = $row[$fid] ?? ($fieldDef['default'] ?? '');
                $sanitizedRow[$fid] = $this->sanitizeFieldValue($raw, $fieldDef);
            }

            $sanitized[] = $sanitizedRow;
            $count++;
        }

        return $sanitized;
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        if (!is_array($value)) {
            return 'must be a list of rows';
        }

        foreach ($value as $i => $row) {
            if (!is_array($row)) {
                return "row {$i}: must be an object";
            }
        }

        return null;
    }

    /**
     * @return list<array{id: string, type: string, label?: string, default?: mixed, choices?: array<string, string>, extra?: array<string, mixed>}>
     */
    private function resolveFields(ControlDefinition $def): array
    {
        $raw = $def->extra['fields'] ?? [];
        if (!is_array($raw)) {
            return [];
        }

        $clean = [];
        foreach ($raw as $f) {
            if (!is_array($f) || !isset($f['id'], $f['type'])) {
                continue;
            }
            $clean[] = [
                'id'       => (string) $f['id'],
                'type'     => (string) $f['type'],
                'label'    => isset($f['label']) ? (string) $f['label'] : '',
                'default'  => $f['default'] ?? null,
                'choices'  => is_array($f['choices'] ?? null) ? $f['choices'] : [],
                // Per-field config the inner sanitizers need (a `date` sub-field
                // reads `mode` / `with_time` from here; an `icon_picker` its pack).
                'extra'    => is_array($f['extra'] ?? null) ? $f['extra'] : [],
            ];
        }

        return $clean;
    }

    private function resolveRowMax(ControlDefinition $def): ?int
    {
        $max = $def->extra['row_max'] ?? null;
        if (is_int($max) && $max >= 0) {
            return min($max, self::HARD_ROW_CAP);
        }
        return self::HARD_ROW_CAP;
    }

    /**
     * @param  array{id:string, type:string, label?:string, default?:mixed, choices?:array<string, string>, extra?:array<string, mixed>} $fieldDef
     */
    private function sanitizeFieldValue(mixed $value, array $fieldDef): mixed
    {
        if ($this->innerDispatcher !== null) {
            $dispatched = ($this->innerDispatcher)($fieldDef['type'], $value, $fieldDef);
            if ($dispatched !== null) {
                return $dispatched;
            }
        }

        return match ($fieldDef['type']) {
            'text', 'textarea' => sanitize_text_field((string) $value),
            'color'    => $this->sanitizeColor($value, $fieldDef),
            'image'    => absint($value),
            'toggle' => (bool) $value,
            'select', 'radio', 'choose' => $this->sanitizeChoice($value, $fieldDef),
            'number', 'range' => is_numeric($value) ? (float) $value === (float) (int) $value ? (int) $value : (float) $value : 0,
            'url'      => $this->sanitizeUrl($value),
            'date'     => $this->sanitizeDate($value, $fieldDef),
            'post_object' => ($value === '' || $value === null) ? 0 : absint(is_array($value) ? ($value[0] ?? 0) : $value),
            default    => sanitize_text_field((string) $value),
        };
    }

    /**
     * @param  array{default?: mixed} $fieldDef
     */
    private function sanitizeColor(mixed $value, array $fieldDef): string
    {
        $value = (string) $value;

        $hex = sanitize_hex_color($value);
        if ($hex !== null) {
            return $hex;
        }

        if (ColorValidator::isRgba($value)) {
            return $value;
        }

        if (ColorValidator::isHexAlpha($value)) {
            return strtolower($value);
        }

        return is_string($fieldDef['default'] ?? null) ? (string) $fieldDef['default'] : '';
    }

    /**
     * @param  array{choices?: array<string, string>, default?: mixed} $fieldDef
     */
    private function sanitizeChoice(mixed $value, array $fieldDef): mixed
    {
        $choices = $fieldDef['choices'] ?? [];

        // PHP coerces numeric-string array keys to int, so a choices map keyed by
        // post/term IDs (['' => '-', '100' => 'Post A']) ends up with keys ['', 100]
        // (int). The SPA submits the selected value as the string "100", so a strict
        // in_array against the raw keys would never match and the value would reset to
        // the default. Compare as strings so numeric-keyed selects (post / page / term
        // pickers) keep their value; static string-keyed selects are unaffected.
        $keys = array_map('strval', array_keys((array) $choices));
        if (is_scalar($value) && in_array((string) $value, $keys, true)) {
            return (string) $value;
        }

        return $fieldDef['default'] ?? '';
    }

    /**
     * Delegate a `date` sub-field to the shared DateSanitizer so a row date obeys
     * the same ISO-8601 rules (and the same `mode` / `with_time` switch) as a
     * top-level date control.
     *
     * @param  array{default?:mixed, extra?:array<string, mixed>} $fieldDef
     */
    private function sanitizeDate(mixed $value, array $fieldDef): string
    {
        $synthetic = new ControlDefinition(
            id:      'date',
            type:    'date',
            label:   '',
            default: is_string($fieldDef['default'] ?? null) ? $fieldDef['default'] : '',
            extra:   is_array($fieldDef['extra'] ?? null) ? $fieldDef['extra'] : [],
        );

        return (new DateSanitizer())->sanitize($value, $synthetic);
    }

    private function sanitizeUrl(mixed $value): string
    {
        if (is_array($value) && isset($value['url'])) {
            return (string) $value['url'];
        }
        return is_string($value) ? $value : '';
    }
}
