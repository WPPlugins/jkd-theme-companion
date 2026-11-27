<?php

declare(strict_types=1);

namespace JkdToolkit\Controls\Sanitizers;

use JkdToolkit\Controls\ControlDefinition;
use JkdToolkit\Controls\TypographyValue;

/**
 * Sanitizer for the `typography` composite control.
 *
 * Storage shape: exactly the subfields `extra.fields` lists (the base 5 -
 * {family, size, weight, line_height, letter_spacing} - when it is omitted;
 * text_transform, font_style, font_stretch and font_variation_settings are
 * opt-in), plus an `<axis>_unit` for each numeric axis stored. Configuration via
 * `$def->extra`:
 *   - fields (list<string>) - the exact subfield set (default: the base 5)
 *   - fonts  (array<string, list<string>>) - family => allowed weights map
 *
 * Per-subfield defaults resolve to `$def->default[field]`; a non-editable field
 * keeps its default. Unknown family -> first registered font; unknown weight ->
 * '400' or first allowed; text_transform / font_style -> their allowed enum.
 */
class TypographySanitizer implements SanitizerInterface
{
    public function sanitize(mixed $value, ControlDefinition $def): array
    {
        $value    = is_array($value) ? $value : [];
        $defaults = TypographyValue::defaultShape($def);
        $fonts    = $this->resolveFonts($def);
        $output   = TypographyValue::fields($def);    // what to store
        $editable = TypographyValue::editable($def);  // what reads from input

        $out = [];

        // family
        if (in_array('family', $output, strict: true)) {
            $out['family'] = in_array('family', $editable, strict: true)
                ? $this->sanitizeFamily($value['family'] ?? $defaults['family'] ?? null, $fonts)
                : (string) ($defaults['family'] ?? '');
        }

        // weight (depends on the resolved family)
        if (in_array('weight', $output, strict: true)) {
            $out['weight'] = in_array('weight', $editable, strict: true)
                ? $this->sanitizeWeight($value['weight'] ?? $defaults['weight'] ?? '400', $out['family'] ?? '', $fonts)
                : (string) ($defaults['weight'] ?? '400');
        }

        // numeric subfields (size / line-height / letter-spacing / font-stretch)
        foreach (TypographyValue::NUMERIC as $key) {
            if (!in_array($key, $output, strict: true)) {
                continue;
            }
            $raw = in_array($key, $editable, strict: true)
                ? ($value[$key] ?? $defaults[$key] ?? TypographyValue::FALLBACKS[$key])
                : ($defaults[$key] ?? TypographyValue::FALLBACKS[$key]);
            // A CSS keyword (normal / auto / ...) is stored verbatim; anything else
            // collapses to a clamped number.
            $keyword   = TypographyValue::keyword($key, $raw);
            $out[$key] = $keyword ?? $this->sanitizeNumeric($raw);

            // Persist the chosen per-axis unit alongside its value. TypographyValue::unit
            // validates the user's choice against the axis whitelist and falls back to
            // `extra.units` -> the built-in default, so a stored unit is always valid.
            $out[TypographyValue::UNIT_FIELD[$key]] = TypographyValue::unit($key, $value, $def);
        }

        // opt-in enum subfields
        if (in_array('text_transform', $output, strict: true)) {
            $out['text_transform'] = $this->sanitizeEnum(
                $value['text_transform'] ?? $defaults['text_transform'] ?? null,
                TypographyValue::TEXT_TRANSFORMS,
                'none',
            );
        }
        if (in_array('font_style', $output, strict: true)) {
            $out['font_style'] = $this->sanitizeEnum(
                $value['font_style'] ?? $defaults['font_style'] ?? null,
                TypographyValue::FONT_STYLES,
                'normal',
            );
        }

        // Free-form variable-font axes ('"wdth" 85, "wght" 600'). Anything that is
        // not a quoted 4-character axis tag followed by a number is dropped whole -
        // this string lands in a stylesheet, so a partial clean-up would be worse
        // than none.
        if (in_array('font_variation_settings', $output, strict: true)) {
            $out['font_variation_settings'] = $this->sanitizeVariationSettings(
                $value['font_variation_settings'] ?? $defaults['font_variation_settings'] ?? null,
            );
        }

        return $out;
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        if (!is_array($value)) {
            return 'must be a typography object';
        }

        $fonts = $this->resolveFonts($def);

        if (isset($value['family']) && $fonts !== []) {
            $family   = is_string($value['family']) ? trim($value['family']) : '';
            $isGlobal = $family === '' || strcasecmp($family, 'inherit') === 0;
            if (!$isGlobal && !array_key_exists($family, $fonts)) {
                return 'family: must be one of inherit, ' . implode(', ', array_keys($fonts));
            }
        }

        if (isset($value['weight']) && $fonts !== []) {
            $family = (string) ($value['family'] ?? array_key_first($fonts));
            $allowedWeights = $fonts[$family] ?? [];
            if ($allowedWeights !== [] && !in_array((string) $value['weight'], $allowedWeights, strict: true)) {
                return "weight: must be one of " . implode(', ', $allowedWeights) . " for family \"{$family}\"";
            }
        }

        foreach (TypographyValue::NUMERIC as $key) {
            if (array_key_exists($key, $value)
                && !is_int($value[$key]) && !is_float($value[$key])
                && TypographyValue::keyword($key, $value[$key]) === null) {
                return "{$key}: must be a number or one of: " . implode(', ', TypographyValue::KEYWORDS[$key]);
            }

            $unitField = TypographyValue::UNIT_FIELD[$key];
            if (array_key_exists($unitField, $value)
                && !in_array((string) $value[$unitField], TypographyValue::ALLOWED_UNITS[$key], strict: true)) {
                return "{$unitField}: must be one of " . implode(', ', array_map(
                    static fn(string $u): string => $u === '' ? '(unitless)' : $u,
                    TypographyValue::ALLOWED_UNITS[$key]
                ));
            }
        }

        if (isset($value['text_transform'])
            && !in_array((string) $value['text_transform'], TypographyValue::TEXT_TRANSFORMS, strict: true)) {
            return 'text_transform: must be one of ' . implode(', ', TypographyValue::TEXT_TRANSFORMS);
        }

        if (isset($value['font_style'])
            && !in_array((string) $value['font_style'], TypographyValue::FONT_STYLES, strict: true)) {
            return 'font_style: must be one of ' . implode(', ', TypographyValue::FONT_STYLES);
        }

        if (isset($value['font_variation_settings'])
            && $this->sanitizeVariationSettings($value['font_variation_settings']) === ''
            && trim((string) $value['font_variation_settings']) !== '') {
            return 'font_variation_settings: must be `normal` or axis pairs like \'"wdth" 85, "wght" 600\'';
        }

        return null;
    }

    /**
     * @return array<string, list<string>>
     */
    private function resolveFonts(ControlDefinition $def): array
    {
        $fonts = $def->extra['fonts'] ?? null;
        if (!is_array($fonts)) {
            return [];
        }

        $clean = [];
        foreach ($fonts as $family => $weights) {
            $family = (string) $family;
            if ($family === '') {
                continue;
            }
            $cleanWeights = is_array($weights)
                ? array_values(array_filter(array_map('strval', $weights), fn(string $w) => $w !== ''))
                : [];
            $clean[$family] = $cleanWeights;
        }

        return $clean;
    }

    /**
     * `normal` (or a global keyword), or a comma-separated list of `"tag" number`
     * pairs. Returns '' for anything else, which the emitter treats as "write no
     * font-variation-settings at all".
     */
    private function sanitizeVariationSettings(mixed $value): string
    {
        $value = is_string($value) ? trim($value) : '';
        if ($value === '') {
            return '';
        }

        if (in_array(strtolower($value), ['normal', 'inherit', 'initial', 'unset', 'revert'], strict: true)) {
            return strtolower($value);
        }

        $pairs = [];
        foreach (explode(',', $value) as $pair) {
            $pair = trim($pair);
            if (!preg_match('/^["\']([A-Za-z0-9]{4})["\']\s+(-?\d+(?:\.\d+)?)$/', $pair, $m)) {
                return '';
            }
            $pairs[] = '"' . $m[1] . '" ' . $m[2];
        }

        return implode(', ', $pairs);
    }

    /**
     * @param list<string> $allowed
     */
    private function sanitizeEnum(mixed $value, array $allowed, string $fallback): string
    {
        $value = is_string($value) ? $value : '';
        return in_array($value, $allowed, strict: true) ? $value : $fallback;
    }

    /**
     * @param  array<string, list<string>> $fonts
     */
    private function sanitizeFamily(mixed $value, array $fonts): string
    {
        $value = is_string($value) ? trim($value) : '';

        // '' or the `inherit` keyword = "use the global / theme font": kept as-is and
        // NEVER coerced to a real family, so the emitter writes no font-family at all.
        if ($value === '') {
            return '';
        }
        if (strcasecmp($value, 'inherit') === 0) {
            return 'inherit';
        }

        if ($fonts === []) {
            return $value;
        }

        if (array_key_exists($value, $fonts)) {
            return $value;
        }

        return (string) array_key_first($fonts);
    }

    /**
     * @param  array<string, list<string>> $fonts
     */
    private function sanitizeWeight(mixed $value, string $family, array $fonts): string
    {
        $value = is_string($value) || is_int($value) ? (string) $value : '400';

        $allowed = $fonts[$family] ?? [];

        if ($allowed === []) {
            return $value;
        }

        if (in_array($value, $allowed, strict: true)) {
            return $value;
        }

        return in_array('400', $allowed, strict: true) ? '400' : $allowed[0];
    }

    private function sanitizeNumeric(mixed $value): int|float
    {
        if (is_int($value) || is_float($value)) {
            return $value;
        }
        if (is_numeric($value)) {
            $f = (float) $value;
            return fmod($f, 1.0) === 0.0 ? (int) $f : $f;
        }
        return 0;
    }
}
