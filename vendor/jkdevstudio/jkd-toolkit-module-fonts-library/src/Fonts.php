<?php

declare(strict_types=1);

namespace JkdToolkit;

use JkdToolkit\Modules\FontsLibrary\FontLibraryService;

/**
 * Fonts read + install API.
 *
 * Ships with the Fonts Library module, so code that can run without it guards
 * with `class_exists()`. The format readers (css/weight/style) are pure value
 * transforms. install() is a thin facade over the module's catalog-validated
 * service: it returns false when JkdToolkit hasn't booted or the module is
 * switched off.
 */
final class Fonts
{
    /**
     * Install a font family into the site's font library from code.
     *
     * Returns false - never throws - when JkdToolkit hasn't booted, the Fonts
     * Library module is absent/disabled, or the slug is not in the catalog.
     *
     * Empty `$variants` / `$subsets` install every catalog variant/subset.
     *
     * @param list<string> $variants Google-style labels ('400', '700italic'); [] = all.
     * @param list<string> $subsets  Subset names ('latin', 'latin-ext'); [] = all.
     */
    public static function install(string $slug, array $variants = [], array $subsets = []): bool
    {
        if (!Bootstrap::isBooted()) {
            return false;
        }

        $container = Bootstrap::container();
        if ($container === null || !$container->has(FontLibraryService::class)) {
            return false;
        }

        try {
            $container->make(FontLibraryService::class)->add($slug, $variants, $subsets);
            return true;
        } catch (\Throwable $e) {
            return false;
        }
    }

    /**
     * Return the CSS font-family stack for a given font_picker control value.
     *
     * Accepts either the raw FontSelection array shape
     * (['family' => 'Inter', 'source' => 'google', ...]) or a plain family
     * name string. Appends a generic fallback (the value's `fallback` / `category`,
     * else sans-serif unless $fallback is given); not escaped - caller escapes.
     *
     * @param array<string, mixed>|string $value
     */
    public static function css($value, ?string $fallback = null): string
    {
        $fallback ??= \JkdToolkit\Controls\CssEmitters\FontPickerEmitter::fallbackFor($value);

        if (is_string($value)) {
            $family = trim($value);
        } elseif (is_array($value)) {
            $family = trim((string) ($value['family'] ?? ''));
        } else {
            return $fallback;
        }

        if ($family === '') {
            return $fallback;
        }

        // Quote the family name if it contains spaces or special characters.
        $quoted = preg_match('/[^a-zA-Z0-9\-]/', $family) ? "'{$family}'" : $family;

        return "{$quoted}, {$fallback}";
    }

    /**
     * Return the CSS font-weight from a FontSelection value. Normalises
     * 'regular' -> '400' following Google Fonts convention.
     *
     * @param array<string, mixed>|string $value
     */
    public static function weight($value): string
    {
        if (is_array($value)) {
            $variant = (string) ($value['variant'] ?? '400');
        } elseif (is_string($value)) {
            $variant = $value;
        } else {
            return '400';
        }

        if ($variant === 'regular') {
            return '400';
        }

        // Strip 'italic' suffix: '700italic' -> '700'.
        $weight = preg_replace('/italic$/i', '', $variant);
        return $weight !== '' ? (string) $weight : '400';
    }

    /**
     * Return the CSS font-style ('normal' | 'italic') from a FontSelection value.
     *
     * @param array<string, mixed>|string $value
     */
    public static function style($value): string
    {
        if (is_array($value)) {
            $variant = (string) ($value['variant'] ?? '');
        } elseif (is_string($value)) {
            $variant = $value;
        } else {
            return 'normal';
        }

        return str_ends_with(strtolower($variant), 'italic') ? 'italic' : 'normal';
    }
}
