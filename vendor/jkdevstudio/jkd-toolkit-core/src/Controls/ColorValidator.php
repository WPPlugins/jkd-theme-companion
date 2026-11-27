<?php

declare(strict_types=1);

namespace JkdToolkit\Controls;

/**
 * Color value validation shared by the color and repeater sanitizers.
 */
final class ColorValidator
{
    /**
     * rgb()/rgba()/hsl()/hsla() in the legacy comma syntax or the CSS 4 space
     * syntax with an optional "/ alpha". Only numbers, percentages and hue units
     * are allowed inside the brackets, so nothing can break out of the value.
     */
    public static function isColorFunction(string $value): bool
    {
        $num  = '\d*\.?\d+';
        $chan = "{$num}%?";
        $hue  = "-?{$num}(?:deg|rad|grad|turn)?";
        $body = static fn (string $first): string => "(?:{$first}(?:,\s*{$chan}){2}(?:,\s*{$chan})?"
            . "|{$first}(?:\s+{$chan}){2}(?:\s*\/\s*{$chan})?)";

        return (bool) preg_match(
            '/^(?:rgba?\(\s*' . $body($chan) . '\s*\)|hsla?\(\s*' . $body($hue) . '\s*\))$/iD',
            $value
        );
    }

    /**
     * Alpha-hex matcher - #RGBA (4) or #RRGGBBAA (8). WordPress's
     * sanitize_hex_color() only accepts the 3/6-digit forms; values saved by the
     * earlier Customizer picker (8-digit hex with alpha) still pass through this.
     */
    public static function isHexAlpha(string $value): bool
    {
        return (bool) preg_match('/^#(?:[A-Fa-f0-9]{4}|[A-Fa-f0-9]{8})$/', $value);
    }
}
