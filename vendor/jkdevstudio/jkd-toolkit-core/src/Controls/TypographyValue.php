<?php

declare(strict_types=1);

namespace JkdToolkit\Controls;

/**
 * Shared value model for the `typography` composite control - the single source
 * of truth for its subfield set, built-in fallbacks, and per-subfield default
 * resolution. Used by the emitter (CSS), the sanitizer (storage), and the readers
 * (Theme Options' `OptionResolver` behind `\JkdToolkit\Theme::option()`, the
 * Customizer) so all three agree on shape + defaults.
 *
 * Resolution per subfield (exact, never a blanket spread):
 *   stored[field] -> control default[field] -> built-in FALLBACK[field]
 *
 * Subfields: the 5 base fields are the default set. `text_transform`, `font_style`,
 * `font_stretch` and `font_variation_settings` are opt-in - `extra.fields` is the
 * EXACT set a control stores, edits and emits.
 */
final class TypographyValue
{
    /** Every subfield this control can carry. */
    public const SUPPORTED = [
        'family',
        'size',
        'weight',
        'line_height',
        'letter_spacing',
        'text_transform',
        'font_style',
        'font_stretch',
        'font_variation_settings',
    ];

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
        'font_stretch'   => 'normal',
        'font_variation_settings' => '',
    ];

    public const TEXT_TRANSFORMS = ['none', 'capitalize', 'uppercase', 'lowercase'];
    public const FONT_STYLES     = ['normal', 'italic', 'oblique'];

    /**
     * Numeric subfields that carry a CSS unit. `font_stretch` is one of them: a
     * percentage IS the variable-font `wdth` axis, so the same number + keyword
     * machinery (and unit picker) covers condensed / expanded faces.
     */
    public const NUMERIC = ['size', 'line_height', 'letter_spacing', 'font_stretch'];

    /** Numeric axis -> the value key that stores its chosen unit. */
    public const UNIT_FIELD = [
        'size'           => 'size_unit',
        'line_height'    => 'line_height_unit',
        'letter_spacing' => 'letter_spacing_unit',
        'font_stretch'   => 'font_stretch_unit',
    ];

    /**
     * Allowed units per numeric axis (the unit picker's options + the validation
     * whitelist). An empty string means "unitless" (line-height as a multiplier).
     */
    public const ALLOWED_UNITS = [
        'size'           => ['px', 'rem', 'em', '%', 'vw'],
        'line_height'    => ['', 'px', 'rem', 'em'],
        'letter_spacing' => ['px', 'em', 'rem'],
        // font-stretch takes a percentage and nothing else; the named widths are
        // keywords, not units.
        'font_stretch'   => ['%'],
    ];

    /** Built-in default unit per numeric axis (last resort behind `extra.units`). */
    public const DEFAULT_UNITS = [
        'size'           => 'px',
        'line_height'    => '',
        'letter_spacing' => 'em',
        'font_stretch'   => '%',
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
        'font_stretch'   => [
            'normal',
            'ultra-condensed',
            'extra-condensed',
            'condensed',
            'semi-condensed',
            'semi-expanded',
            'expanded',
            'extra-expanded',
            'ultra-expanded',
            'inherit',
            'initial',
            'unset',
            'revert',
        ],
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

    private const STRING_FIELDS = ['family', 'weight', 'text_transform', 'font_style', 'font_variation_settings'];

    /**
     * Subfields that are ALWAYS one value for the whole control, never authored
     * per breakpoint. A single typeface per element is the only real use case,
     * and the per-axis units follow their axis rather than the device.
     */
    private const ALWAYS_SHARED = ['family'];

    /**
     * The OUTPUT subfield set - what the control stores / emits / the reader
     * returns. `extra.fields` is the EXACT set (filtered to SUPPORTED, in the
     * canonical order); omitting it gives the base 5.
     *
     * A field left out of `extra.fields` is therefore not stored and emits no CSS
     * at all - declaring `['family', 'size']` no longer parks an unused
     * `--jkd-{id}-line-height` on `:root`.
     *
     * @return list<string>
     */
    public static function fields(ControlDefinition $def): array
    {
        return self::editable($def);
    }

    /**
     * The EDITABLE subfields (rendered in the UI / read from input on save):
     * `extra.fields` filtered to SUPPORTED, else all BASE. Same set as
     * {@see fields()} - a control edits exactly what it stores.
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
     * Subfields that carry ONE value for the whole control instead of one per
     * breakpoint: the family (always) plus whatever the author names in
     * `extra.shared_fields`.
     *
     *     'shared_fields' => ['weight', 'text_transform', 'font_style']
     *
     * A shared subfield is written into every breakpoint leg on save and emitted
     * only in the base block, so setting `uppercase` on Desktop is no longer
     * undone by a `text-transform: none` the narrower legs inherited from the
     * control default. Weight stays per-breakpoint unless the author shares it -
     * heavier headings on wide screens is a real design, not a bug.
     *
     * The unit of every active numeric axis is shared too: a unit belongs to the
     * axis, not to the device.
     *
     * @return list<string>
     */
    public static function sharedFields(ControlDefinition $def): array
    {
        $active = self::fields($def);
        $shared = array_values(array_intersect($active, self::ALWAYS_SHARED));

        $declared = $def->extra['shared_fields'] ?? null;
        if (is_array($declared)) {
            foreach (array_map('strval', $declared) as $field) {
                if (in_array($field, $active, true) && !in_array($field, $shared, true)) {
                    $shared[] = $field;
                }
            }
        }

        foreach (self::NUMERIC as $axis) {
            if (in_array($axis, $active, true)) {
                $shared[] = self::UNIT_FIELD[$axis];
            }
        }

        return $shared;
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
