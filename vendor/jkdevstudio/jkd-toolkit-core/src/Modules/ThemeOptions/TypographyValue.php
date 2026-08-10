<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions;

/**
 * Shared value model for the `typography` composite control - the single source
 * of truth for its subfield set, built-in fallbacks, and per-subfield default
 * resolution. Used by the emitter (CSS), the sanitizer (storage), and the public
 * reader (`jkd_toolkit_option`) so all three agree on shape + defaults.
 *
 * Resolution per subfield (exact, never a blanket spread):
 *   stored[field] -> control default[field] -> built-in FALLBACK[field]
 *
 * Subfields: the 5 base fields are the default set; `text_transform` + `font_style`
 * are opt-in (only active when listed in `extra.fields`).
 */
final class TypographyValue
{
    /** Every subfield this control can carry. */
    public const SUPPORTED = ['family', 'size', 'weight', 'line_height', 'letter_spacing', 'text_transform', 'font_style'];

    /** The default subfield set when `extra.fields` is omitted. */
    public const BASE = ['family', 'size', 'weight', 'line_height', 'letter_spacing'];

    /** Built-in per-subfield fallbacks (last resort behind the control default). */
    public const FALLBACKS = [
        'family'         => '',
        'size'           => 16,
        'weight'         => '400',
        'line_height'    => 1.5,
        'letter_spacing' => 0,
        'text_transform' => 'none',
        'font_style'     => 'normal',
    ];

    public const TEXT_TRANSFORMS = ['none', 'capitalize', 'uppercase', 'lowercase'];
    public const FONT_STYLES     = ['normal', 'italic', 'oblique'];

    /** Numeric subfields that carry a CSS unit. */
    public const NUMERIC = ['size', 'line_height', 'letter_spacing'];

    /** Numeric axis -> the value key that stores its chosen unit. */
    public const UNIT_FIELD = [
        'size'           => 'size_unit',
        'line_height'    => 'line_height_unit',
        'letter_spacing' => 'letter_spacing_unit',
    ];

    /**
     * Allowed units per numeric axis (the unit picker's options + the validation
     * whitelist). An empty string means "unitless" (line-height as a multiplier).
     */
    public const ALLOWED_UNITS = [
        'size'           => ['px', 'rem', 'em', '%', 'vw'],
        'line_height'    => ['', 'px', 'rem', 'em'],
        'letter_spacing' => ['px', 'em', 'rem'],
    ];

    /** Built-in default unit per numeric axis (last resort behind `extra.units`). */
    public const DEFAULT_UNITS = [
        'size'           => 'px',
        'line_height'    => '',
        'letter_spacing' => 'em',
    ];

    /**
     * CSS keyword values a numeric axis may carry INSTEAD of a number (e.g. a
     * line-height of `normal`, a letter-spacing of `normal`). A keyword is stored
     * verbatim and emitted WITHOUT a unit. Lets a control declare a keyword default
     * (`'line_height' => 'normal'`) and the user pick a keyword base value.
     */
    public const KEYWORDS = [
        'size'           => ['auto', 'inherit', 'initial', 'unset', 'revert'],
        'line_height'    => ['normal', 'inherit', 'initial', 'unset', 'revert'],
        'letter_spacing' => ['normal', 'inherit', 'initial', 'unset', 'revert'],
    ];

    /**
     * The keyword for a numeric axis if $value is one of its allowed keywords
     * (case-insensitive), else null. Numbers and numeric strings are never keywords.
     */
    public static function keyword(string $axis, mixed $value): ?string
    {
        if (!is_string($value) || is_numeric($value)) {
            return null;
        }
        $candidate = strtolower(trim($value));
        return in_array($candidate, self::KEYWORDS[$axis] ?? [], true) ? $candidate : null;
    }

    private const STRING_FIELDS = ['family', 'weight', 'text_transform', 'font_style'];

    /**
     * The OUTPUT subfield set - what the control stores / emits / the reader
     * returns. The base 5 are ALWAYS present; `text_transform` / `font_style` are
     * added only when listed in `extra.fields` (opt-in). `extra.fields` restricting
     * the base fields affects only which are EDITABLE ({@see editable()}), not the
     * stored set (unlisted base fields still persist at their default).
     *
     * @return list<string>
     */
    public static function fields(ControlDefinition $def): array
    {
        $listed = is_array($def->extra['fields'] ?? null) ? array_map('strval', $def->extra['fields']) : null;

        $extras = [];
        foreach (['text_transform', 'font_style'] as $opt) {
            if ($listed !== null && in_array($opt, $listed, true)) {
                $extras[] = $opt;
            }
        }

        return array_merge(self::BASE, $extras);
    }

    /**
     * The EDITABLE subfields (rendered in the UI / read from input on save):
     * `extra.fields` filtered to SUPPORTED, else all BASE. Non-editable output
     * fields fall back to their default on save.
     *
     * @return list<string>
     */
    public static function editable(ControlDefinition $def): array
    {
        $fields = $def->extra['fields'] ?? null;
        if (!is_array($fields)) {
            return self::BASE;
        }
        $clean = array_values(array_intersect(self::SUPPORTED, array_map('strval', $fields)));
        return $clean === [] ? self::BASE : $clean;
    }

    /**
     * Resolve a (possibly partial / missing) stored value into the complete
     * per-subfield array for the control's active fields, defaults resolved.
     *
     * @return array<string, string|int|float>
     */
    public static function resolve(mixed $stored, ControlDefinition $def): array
    {
        $stored  = is_array($stored) ? $stored : [];
        $default = self::defaultShape($def);
        $out     = [];

        foreach (self::fields($def) as $field) {
            $value = $stored[$field] ?? $default[$field] ?? self::FALLBACKS[$field];

            if (in_array($field, self::STRING_FIELDS, true)) {
                $out[$field] = is_string($value) || is_int($value) ? (string) $value : (string) self::FALLBACKS[$field];
                continue;
            }

            // A numeric axis may hold a CSS keyword (normal / auto / ...) instead
            // of a number; keep it verbatim so the emitter outputs it unit-less.
            $keyword = self::keyword($field, $value);
            $out[$field] = $keyword ?? self::numeric($value);
        }

        return $out;
    }

    /**
     * Flatten the control `default` to a per-subfield map. For a responsive
     * control whose default is `{desktop, tablet, mobile}`, the `desktop` leg is
     * the subfield-default source.
     *
     * @return array<string, mixed>
     */
    public static function defaultShape(ControlDefinition $def): array
    {
        $default = is_array($def->default) ? $def->default : [];

        if (isset($default['desktop']) && is_array($default['desktop'])) {
            return $default['desktop'];
        }

        return $default;
    }

    /**
     * Resolve the CSS unit for a numeric axis: the value's own `<axis>_unit`
     * (when a valid choice for that axis) wins, else the per-axis `extra.units`
     * default, else the built-in DEFAULT_UNITS. Lets the user switch units per
     * parameter while keeping a safe fallback for unconfigured fields.
     */
    public static function unit(string $axis, mixed $stored, ControlDefinition $def): string
    {
        // 1. The user's value-level choice - validated against the axis whitelist
        //    (it comes from the UI / an imported file, so it is untrusted).
        if (is_array($stored)) {
            $allowed = self::ALLOWED_UNITS[$axis] ?? [];
            $field   = self::UNIT_FIELD[$axis] ?? '';
            $u       = $stored[$field] ?? null;
            if (is_string($u) && in_array($u, $allowed, true)) {
                return $u;
            }
        }

        // 2. The theme author's `extra.units` default - trusted verbatim (set at
        //    registration; the author may legitimately use any CSS unit).
        $extra = is_array($def->extra['units'] ?? null) ? $def->extra['units'] : [];
        if (isset($extra[$axis]) && is_string($extra[$axis]) && $extra[$axis] !== '') {
            return (string) $extra[$axis];
        }
        if (array_key_exists($axis, $extra) && $extra[$axis] === '') {
            return ''; // explicit unitless from the author
        }

        // 3. Built-in default.
        return self::DEFAULT_UNITS[$axis] ?? '';
    }

    private static function numeric(mixed $v): int|float
    {
        if (is_int($v) || is_float($v)) {
            return $v;
        }
        return is_numeric($v) ? (float) $v : 0;
    }
}
