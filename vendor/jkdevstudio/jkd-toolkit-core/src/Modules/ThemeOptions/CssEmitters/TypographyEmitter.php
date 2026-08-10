<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions\CssEmitters;

use JkdToolkit\Modules\ThemeOptions\Breakpoints;
use JkdToolkit\Modules\ThemeOptions\ControlDefinition;
use JkdToolkit\Modules\ThemeOptions\ResponsiveDefaults;
use JkdToolkit\Modules\ThemeOptions\TypographyValue;

/**
 * CSS emitter for the `typography` composite control.
 *
 * For each ACTIVE subfield (the base 5, plus opt-in `text_transform` /
 * `font_style` when listed in `extra.fields`) it emits one custom property,
 * mirroring ScalarEmitter exactly so the composite behaves natively per subfield:
 *
 *   - subfield WITH `extra.css_tokens[subfield]`  -> that token on `$def->scopeSelector()`
 *   - subfield WITHOUT a mapping                  -> `--jkd-{id}-{subfield}` on `$def->selector` (or :root)
 *
 * Numeric subfields get their `extra.units` suffix. Mapped declarations route to
 * `css_file_slug` like any other control (handled by CssOutputGenerator,
 * type-agnostic) - so a consumer only DECLARES the control; no theme-side glue.
 *
 * Per-subfield defaults are resolved by {@see TypographyValue::resolve()}
 * (stored -> control default -> built-in), so a partial stored value inherits the
 * control's own declared defaults rather than blanket constants.
 *
 * Output bindings support placeholders in `value_pattern` for every active
 * subfield ({family}, {size}, {weight}, {line_height}, {letter_spacing},
 * {text_transform}, {font_style}). Convenience auto-emit: when `output[]` is empty
 * AND `$def->selector` is set, the matching CSS font properties are applied on
 * that selector. Responsive: one media block per breakpoint the control authors.
 */
class TypographyEmitter implements EmitterInterface
{
    private const NUMERIC_FIELDS = ['size', 'line_height', 'letter_spacing'];

    /** Subfield -> the CSS property it maps to (for auto-emit). */
    private const CSS_PROP = [
        'family'         => 'font-family',
        'size'           => 'font-size',
        'weight'         => 'font-weight',
        'line_height'    => 'line-height',
        'letter_spacing' => 'letter-spacing',
        'text_transform' => 'text-transform',
        'font_style'     => 'font-style',
    ];

    public function emit(ControlDefinition $def, mixed $value): array
    {
        if ($def->responsive && $this->isResponsiveValue($value)) {
            $bp = ResponsiveDefaults::mediaBlocks($value, $def);
            $emissions = [];
            $isBase    = true;
            foreach ($bp as $media => $bpValue) {
                // font-family is a SINGLE per-element value, not a per-breakpoint
                // one (different fonts per breakpoint is not a real use case), so it
                // is emitted only in the base block. The responsive axes (size,
                // line-height, weight, letter-spacing) still vary per breakpoint.
                $emissions[$media] = $this->emitForValue($def, $bpValue, includeFamily: $isBase);
                $isBase = false;
            }
            return $emissions;
        }

        return ['' => $this->emitForValue($def, $value)];
    }

    /**
     * @return array<string, array<string, string>>
     */
    private function emitForValue(ControlDefinition $def, mixed $value, bool $includeFamily = true): array
    {
        $shape           = TypographyValue::resolve($value, $def);   // active fields, defaults resolved
        $units           = $this->resolveUnits($def, $value);        // value unit -> extra.units -> default
        $formatted       = $this->formatShape($shape, $units);       // field => CSS-ready string

        // Non-base breakpoint blocks carry only the responsive axes - the family is
        // emitted once in the base block (see emit()).
        if (!$includeFamily) {
            unset($formatted['family']);
        }

        // An empty family - OR the explicit `inherit` keyword - means "use the global
        // font": emit NO font-family declaration (and no family token) so the elements
        // this field controls fall through the CSS cascade to the theme's own font,
        // instead of writing `font-family:;` or forcing `font-family:inherit`.
        if (isset($formatted['family'])) {
            $family = trim($formatted['family']);
            if ($family === '' || strcasecmp($family, 'inherit') === 0) {
                unset($formatted['family']);
            }
        }
        $defaultSelector = $def->selector ?? ':root';
        $tokens          = is_array($def->extra['css_tokens'] ?? null) ? $def->extra['css_tokens'] : [];

        // Per-subfield custom properties, mirroring ScalarEmitter::primaryDeclaration
        // exactly: a subfield WITH a css_tokens entry writes that token on the SCOPE
        // selector; WITHOUT one it writes the implicit --jkd-{id}-{sub} var on the
        // control's selector (or :root). So scope/css_token behave per subfield just
        // like a scalar control's single value.
        $selectors = [];
        foreach ($formatted as $field => $cssValue) {
            $token = $tokens[$field] ?? null;
            if (is_string($token) && $token !== '') {
                $selectors[$def->scopeSelector()][$token] = $cssValue;
            } else {
                $varName = '--jkd-' . str_replace('_', '-', $def->id) . '-' . str_replace('_', '-', $field);
                $selectors[$defaultSelector][$varName] = $cssValue;
            }
        }

        if ($def->output === [] && $def->selector !== null) {
            // Auto-emit the matching CSS font properties on the apply selector.
            foreach ($formatted as $field => $cssValue) {
                $selectors[$def->selector][self::CSS_PROP[$field]] = $cssValue;
            }
        } else {
            foreach ($def->output as $binding) {
                if (!isset($binding['property'])) {
                    continue;
                }
                $selector = (string) ($binding['selector'] ?? $defaultSelector);
                $property = (string) $binding['property'];
                $pattern  = (string) ($binding['value_pattern'] ?? '{family}');
                $selectors[$selector][$property] = $this->applyPattern($pattern, $formatted);
            }
        }

        return $selectors;
    }

    /**
     * Format each active subfield into a CSS-ready string (numeric subfields get
     * their unit suffix; the rest pass through).
     *
     * @param  array<string, string|int|float> $shape
     * @param  array<string, string> $units
     * @return array<string, string>
     */
    private function formatShape(array $shape, array $units): array
    {
        $out = [];
        foreach ($shape as $field => $value) {
            if (in_array($field, self::NUMERIC_FIELDS, true)) {
                // A CSS keyword (normal / auto / ...) is emitted verbatim, with no
                // unit; a real number gets its per-axis unit suffix.
                if (is_string($value) && !is_numeric($value)) {
                    $out[$field] = $value;
                } else {
                    $out[$field] = $this->numToString($this->numericOrZero($value)) . ($units[$field] ?? '');
                }
            } else {
                $out[$field] = (string) $value;
            }
        }
        return $out;
    }

    /**
     * Interpolate `{subfield}` placeholders from the formatted (CSS-ready) shape.
     *
     * @param  array<string, string> $formatted
     */
    private function applyPattern(string $pattern, array $formatted): string
    {
        $map = [];
        foreach ($formatted as $field => $value) {
            $map['{' . $field . '}'] = $value;
        }
        return strtr($pattern, $map);
    }

    /**
     * Per-axis unit, resolved against the stored value first (the user's chosen
     * `<axis>_unit`), then `extra.units`, then the built-in default. `$value` is
     * the per-breakpoint shape for a responsive control.
     *
     * @return array<string, string>
     */
    private function resolveUnits(ControlDefinition $def, mixed $value): array
    {
        return [
            'size'           => TypographyValue::unit('size', $value, $def),
            'line_height'    => TypographyValue::unit('line_height', $value, $def),
            'letter_spacing' => TypographyValue::unit('letter_spacing', $value, $def),
        ];
    }

    private function numericOrZero(mixed $v): int|float
    {
        if (is_int($v) || is_float($v)) {
            return $v;
        }
        return is_numeric($v) ? (float) $v : 0;
    }

    private function numToString(int|float $value): string
    {
        if (is_int($value) || fmod((float) $value, 1.0) === 0.0) {
            return (string) (int) $value;
        }
        return rtrim(rtrim(sprintf('%.10F', $value), '0'), '.');
    }

    private function isResponsiveValue(mixed $value): bool
    {
        return is_array($value) && Breakpoints::isResponsiveShape($value);
    }
}
