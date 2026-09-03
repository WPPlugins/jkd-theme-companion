<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions\Sanitizers;

use JkdToolkit\Modules\ThemeOptions\ColorValidator;
use JkdToolkit\Modules\ThemeOptions\ControlDefinition;
use JkdToolkit\Modules\ThemeOptions\SubFieldChoices;

/**
 * Sanitizer for `repeater` controls - repeatable groups of simplified inner
 * controls (e.g. menu items, social links, ticker entries).
 *
 * Storage shape: `array<int, array<string, mixed>>` (list of rows, each row a
 * `field_id => value` map).
 *
 * Inner controls are restricted to a flat subset (no responsive, no nested
 * repeater): text, textarea, color, image, toggle, select, number, url, date,
 * icon_picker, post_object, multi_select (alias: checkbox_group), select2.
 * Anything else is treated as text - which for a value that is an ARRAY means
 * destroying it, so a multi-value type has to be in the set rather than fall
 * through.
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
     * The row key an opt-in stable id is stored under.
     *
     * A row's identity is otherwise its INDEX, so anything bound to a row by index
     * - a generator, a saved selection elsewhere - follows the wrong row the moment
     * one is deleted from the middle. Opt in with `extra.row_uid => true`; existing
     * rows are given a uid on their next save, so nothing has to be migrated.
     */
    public const UID_KEY = '_uid';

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

        $withUid  = !empty($def->extra['row_uid']);
        $seenUids = [];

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

            // The uid comes FIRST so a stored row reads uid-then-fields, and is
            // preserved verbatim when the row already carries one: minting a new
            // one on every save would defeat the entire point.
            if ($withUid) {
                $sanitizedRow[self::UID_KEY] = $this->rowUid($row[self::UID_KEY] ?? null, $seenUids);
                $seenUids[$sanitizedRow[self::UID_KEY]] = true;
            }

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

        // Resolve each sub-field's `choices_callback` BEFORE validation: the save
        // path checks a submitted value against this set, so validating against the
        // frozen registration-time list drops exactly the rows the callback exists
        // to offer.
        $raw = SubFieldChoices::applyAll($raw);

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

    /**
     * A row's stable id: the one it already carries, or a fresh one.
     *
     * A stored uid is kept only when it is well-formed AND not already used in
     * this pass - a duplicated row (copy/paste, an import, a duplicate-row button)
     * would otherwise arrive with a twin's id and the two would be
     * indistinguishable, which is worse than the index it replaces.
     *
     * @param array<string, bool> $seen
     */
    private function rowUid(mixed $stored, array $seen): string
    {
        if (is_string($stored) && preg_match('/^[a-z0-9]{12}$/', $stored) === 1 && !isset($seen[$stored])) {
            return $stored;
        }

        return self::mintUid();
    }

    /**
     * 12 hex-ish characters: enough that a collision inside one control (capped at
     * 64 rows) is not a thing to reason about, short enough to read in a debug
     * dump. `random_bytes` is available on every supported PHP.
     */
    private static function mintUid(): string
    {
        try {
            return substr(bin2hex(random_bytes(8)), 0, 12);
        } catch (\Throwable) {
            // A CSPRNG failure is not a reason to lose the row; uniqueness within
            // one control is all this needs.
            return substr(str_pad(dechex(mt_rand()) . dechex(mt_rand()), 12, '0'), 0, 12);
        }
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
            'multi_select', 'checkbox_group' => $this->sanitizeMultiChoice($value, $fieldDef),
            'select2' => $this->sanitizeSelect2($value, $fieldDef),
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
     * A multi-value sub-field: the submitted list filtered to the option set, in
     * the order the user picked. Delegates to the shared MultiSelectSanitizer so a
     * row obeys the same rules as a top-level control - `choices_callback` results
     * count, disabled keys are subtracted, and numeric-string keys compare as
     * strings (PHP casts `['1' => 'One']` to an int key while the browser submits
     * "1").
     *
     * `checkbox_group` is the Customizer's name for the same value; it stores the
     * same list, so it resolves through the same branch rather than growing a
     * second one that could drift.
     *
     * @param  array{choices?: array<string, string>, default?: mixed, extra?: array<string, mixed>} $fieldDef
     * @return list<string>
     */
    private function sanitizeMultiChoice(mixed $value, array $fieldDef): array
    {
        $synthetic = new ControlDefinition(
            id:      (string) ($fieldDef['id'] ?? 'multi'),
            type:    'multi_select',
            label:   '',
            default: is_array($fieldDef['default'] ?? null) ? $fieldDef['default'] : [],
            choices: is_array($fieldDef['choices'] ?? null) ? $fieldDef['choices'] : [],
            extra:   is_array($fieldDef['extra'] ?? null) ? $fieldDef['extra'] : [],
        );

        return (new MultiSelectSanitizer())->sanitize($value, $synthetic);
    }

    /**
     * A `select2` sub-field: the searchable picker, in a row.
     *
     * Delegates to the shared Select2Sanitizer so a row obeys the same rules as a
     * top-level control - `extra.multiple` decides between a list and one key, a
     * remote (`search_callback`) set is not validated against a static choice map
     * it does not have, and `extra.disabled` is subtracted either way.
     *
     * @param  array{id?:string, choices?: array<string, string>, default?: mixed, extra?: array<string, mixed>} $fieldDef
     */
    private function sanitizeSelect2(mixed $value, array $fieldDef): array|string
    {
        return (new Select2Sanitizer())->sanitize(
            $value,
            SubFieldChoices::toDefinition($fieldDef, 'select2'),
        );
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
