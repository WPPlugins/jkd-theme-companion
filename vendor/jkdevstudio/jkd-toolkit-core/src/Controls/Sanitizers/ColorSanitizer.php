<?php

declare(strict_types=1);

namespace JkdToolkit\Controls\Sanitizers;

use JkdToolkit\Controls\ColorValidator;
use JkdToolkit\Controls\ControlDefinition;

/**
 * `color`: #RGB, #RGBA, #RRGGBB, #RRGGBBAA, rgb() or hsl(). An empty value clears the
 * field; anything else falls back to the declared default.
 */
final class ColorSanitizer implements SanitizerInterface
{
    public function sanitize(mixed $value, ControlDefinition $def): string
    {
        $color = is_string($value) ? trim($value) : '';

        if ($color === '') {
            return '';
        }

        return self::isColor($color) ? self::normalize($color) : (is_string($def->default) ? $def->default : '');
    }

    public function typeCheck(mixed $value, ControlDefinition $def): ?string
    {
        if (!is_string($value)) {
            return 'must be a color string';
        }

        $color = trim($value);

        return $color === '' || self::isColor($color) ? null : 'must be a hex (#rgb, #rgba, #rrggbb, #rrggbbaa), rgb() or hsl() color';
    }

    private static function isColor(string $color): bool
    {
        return preg_match('/^#(?:[A-Fa-f0-9]{3}|[A-Fa-f0-9]{6})$/', $color) === 1
            || ColorValidator::isHexAlpha($color)
            || ColorValidator::isColorFunction($color);
    }

    private static function normalize(string $color): string
    {
        return $color[0] === '#' ? strtolower($color) : $color;
    }
}
