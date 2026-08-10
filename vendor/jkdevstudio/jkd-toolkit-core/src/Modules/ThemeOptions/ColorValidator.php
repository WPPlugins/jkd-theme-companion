<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions;

/**
 * Color value validation shared by the Theme Options sanitizers.
 */
final class ColorValidator
{
    /**
     * Strict rgba(r, g, b, a) matcher - 1-3 digit channels, 0|1|0.x alpha.
     * The single source of the rgba grammar used across the color sanitizers.
     */
    public static function isRgba(string $value): bool
    {
        return (bool) preg_match('/^rgba\(\d{1,3},\s*\d{1,3},\s*\d{1,3},\s*(0|1|0?\.\d+)\)$/', $value);
    }

    /**
     * Alpha-hex matcher - #RGBA (4) or #RRGGBBAA (8). WordPress's
     * sanitize_hex_color() only accepts the 3/6-digit forms, so the alpha picker
     * (Coloris emits 8-digit hex when its Hex format tab is active with alpha)
     * needs this companion check.
     */
    public static function isHexAlpha(string $value): bool
    {
        return (bool) preg_match('/^#(?:[A-Fa-f0-9]{4}|[A-Fa-f0-9]{8})$/', $value);
    }
}
