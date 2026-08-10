<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\Sanitizers;

use JkdToolkit\Modules\FontsLibrary\DTO\FontFamily;
use JkdToolkit\Modules\ThemeOptions\ControlDefinition;
use JkdToolkit\Modules\ThemeOptions\Sanitizers\SanitizerInterface;

/**
 * Sanitizer for `font_picker` control values.
 *
 * Storage shape:
 *   ['family' => string, 'source' => string, 'variant' => string, 'subsets' => list<string>]
 *
 * Configuration via `$def->extra`:
 *   - sources (list<string>) - restrict which sources are allowed
 */
class FontPickerSanitizer implements SanitizerInterface
{
    /** Regex for valid variant strings: 100..900 optionally followed by 'italic', or 'regular'/'italic'. */
    private const VARIANT_PATTERN = '/^(\d{3})(italic)?$|^(regular|italic)$/';

    public function sanitize(mixed $value, ControlDefinition $def): array
    {
        if (!is_array($value)) {
            $value = [];
        }

        $defaults = is_array($def->default) ? $def->default : [];
        $allowedSources = $this->resolveAllowedSources($def);

        return [
            'family'  => $this->sanitizeFamily($value, $defaults),
            'source'  => $this->sanitizeSource($value, $defaults, $allowedSources),
            'variant' => $this->sanitizeVariant($value, $defaults),
            'subsets' => $this->sanitizeSubsets($value),
        ];
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        if (!is_array($value)) {
            return 'must be a font_picker object';
        }

        if (isset($value['source']) && !in_array($value['source'], FontFamily::VALID_SOURCES, true)) {
            return 'source: must be one of ' . implode(', ', FontFamily::VALID_SOURCES);
        }

        $allowedSources = $this->resolveAllowedSources($def);
        if ($allowedSources !== [] && isset($value['source']) && !in_array($value['source'], $allowedSources, true)) {
            return 'source: must be one of ' . implode(', ', $allowedSources);
        }

        return null;
    }

    private function sanitizeFamily(array $value, array $defaults): string
    {
        $family = $value['family'] ?? $defaults['family'] ?? '';
        return is_string($family) ? $family : '';
    }

    private function sanitizeSource(array $value, array $defaults, array $allowedSources): string
    {
        $source = $value['source'] ?? $defaults['source'] ?? 'system';
        if (!is_string($source)) {
            $source = 'system';
        }

        if (!in_array($source, FontFamily::VALID_SOURCES, true)) {
            $source = is_string($defaults['source'] ?? null)
                && in_array($defaults['source'], FontFamily::VALID_SOURCES, true)
                ? $defaults['source']
                : 'system';
        }

        if ($allowedSources !== [] && !in_array($source, $allowedSources, true)) {
            $source = $allowedSources[0];
        }

        return $source;
    }

    private function sanitizeVariant(array $value, array $defaults): string
    {
        // `variant` MAY be a comma-separated string ("400,600") OR an array
        // (['400','600']) - one family used at several weights, so all of them load.
        // Format-validate each token (whether the font actually HAS the weight is
        // enforced at install time, where the request is intersected with the
        // catalog); drop invalid, de-dupe, re-join.
        $out = [];
        foreach ($this->flattenList($value['variant'] ?? $defaults['variant'] ?? '400') as $token) {
            $token = strtolower($token);
            if ($token === 'regular') {
                $token = '400';
            }
            if (preg_match(self::VARIANT_PATTERN, $token) && !in_array($token, $out, true)) {
                $out[] = $token;
            }
        }

        return $out === [] ? '400' : implode(',', $out);
    }

    /**
     * `subsets` MAY be a comma-separated string ("latin,latin-ext") OR an array.
     *
     * @return list<string>
     */
    private function sanitizeSubsets(array $value): array
    {
        $out  = [];
        $seen = [];
        foreach ($this->flattenList($value['subsets'] ?? []) as $s) {
            if (isset($seen[$s])) {
                continue;
            }
            $seen[$s] = true;
            $out[] = $s;
        }
        return $out;
    }

    /**
     * Flatten a value that MAY be a comma-separated string OR a list (or a list whose
     * items are themselves comma strings) into trimmed, non-empty tokens.
     *
     * @return list<string>
     */
    private function flattenList(mixed $value): array
    {
        $parts = is_array($value) ? $value : [$value];
        $out   = [];
        foreach ($parts as $part) {
            foreach (explode(',', (string) $part) as $token) {
                $token = trim($token);
                if ($token !== '') {
                    $out[] = $token;
                }
            }
        }
        return $out;
    }

    /**
     * @return list<string>
     */
    private function resolveAllowedSources(ControlDefinition $def): array
    {
        $sources = $def->extra['sources'] ?? null;
        if (!is_array($sources)) {
            return [];
        }
        $valid = [];
        foreach ($sources as $s) {
            $s = (string) $s;
            if (in_array($s, FontFamily::VALID_SOURCES, true)) {
                $valid[] = $s;
            }
        }
        return $valid;
    }
}
