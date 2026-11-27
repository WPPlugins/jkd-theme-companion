<?php

declare(strict_types=1);

namespace JkdToolkit\Controls\Sanitizers;

use JkdToolkit\Controls\ControlDefinition;

/**
 * Sanitizer for `font_picker` control values.
 *
 * Storage shape:
 *   ['family' => string, 'source' => string, 'variant' => string, 'subsets' => list<string>,
 *    'category' => string (optional), 'fallback' => string (optional)]
 *
 * Configuration via `$def->extra`:
 *   - sources (list<string>) - restrict which sources are allowed
 */
class FontPickerSanitizer implements SanitizerInterface
{
    /** Font providers a pick may name. FontFamily::VALID_SOURCES points here. */
    public const SOURCES = ['google', 'typekit', 'custom', 'system', 'wordpress'];

    private const CATEGORIES = ['serif', 'sans-serif', 'monospace', 'cursive', 'handwriting', 'display'];

    /** Regex for valid variant strings: 100..900 optionally followed by 'italic', or 'regular'/'italic'. */
    private const VARIANT_PATTERN = '/^(\d{3})(italic)?$|^(regular|italic)$/';

    public function sanitize(mixed $value, ControlDefinition $def): array
    {
        // The Customizer and the Custom Fields metabox post a pick as JSON from a
        // hidden input.
        if (is_string($value)) {
            $value = json_decode($value, true);
        }
        if (!is_array($value)) {
            $value = [];
        }

        $defaults = is_array($def->default) ? $def->default : [];
        $allowedSources = $this->resolveAllowedSources($def);

        $out = [
            'family'  => $this->sanitizeFamily($value, $defaults),
            'source'  => $this->sanitizeSource($value, $defaults, $allowedSources),
            'variant' => $this->sanitizeVariant($value, $defaults),
            'subsets' => $this->sanitizeSubsets($value),
        ];

        // The generic keyword the stack ends with; kept only when it is a known word.
        foreach (['category' => self::CATEGORIES, 'fallback' => \JkdToolkit\Controls\CssEmitters\FontPickerEmitter::GENERICS] as $key => $allowed) {
            $word = is_string($value[$key] ?? null) ? strtolower(trim($value[$key])) : '';
            if (in_array($word, $allowed, true)) {
                $out[$key] = $word;
            }
        }

        return $out;
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        if (is_string($value)) {
            $value = json_decode($value, true);
        }
        if (!is_array($value)) {
            return 'must be a font_picker object';
        }

        if (isset($value['source']) && !in_array($value['source'], self::SOURCES, true)) {
            return 'source: must be one of ' . implode(', ', self::SOURCES);
        }

        $allowedSources = $this->resolveAllowedSources($def);
        if ($allowedSources !== [] && isset($value['source']) && !in_array($value['source'], $allowedSources, true)) {
            return 'source: must be one of ' . implode(', ', $allowedSources);
        }

        return null;
    }

    private function sanitizeFamily(array $value, array $defaults): string
    {
        // The family is printed into a font-family declaration and a stylesheet URL.
        $family = $value['family'] ?? $defaults['family'] ?? '';
        return is_string($family) ? sanitize_text_field($family) : '';
    }

    private function sanitizeSource(array $value, array $defaults, array $allowedSources): string
    {
        $source = $value['source'] ?? $defaults['source'] ?? 'system';
        if (!is_string($source)) {
            $source = 'system';
        }

        if (!in_array($source, self::SOURCES, true)) {
            $source = is_string($defaults['source'] ?? null)
                && in_array($defaults['source'], self::SOURCES, true)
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
            $s = (string) preg_replace('/[^a-z0-9\-]/', '', strtolower($s));
            if ($s === '' || isset($seen[$s])) {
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
            if (in_array($s, self::SOURCES, true)) {
                $valid[] = $s;
            }
        }
        return $valid;
    }
}
