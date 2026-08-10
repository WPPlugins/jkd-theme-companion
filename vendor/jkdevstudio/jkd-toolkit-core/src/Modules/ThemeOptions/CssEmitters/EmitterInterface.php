<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions\CssEmitters;

use JkdToolkit\Modules\ThemeOptions\ControlDefinition;

/**
 * Emits CSS for a single control as a nested map keyed by media query then selector then property.
 *
 * Return shape:
 *   [
 *     ''                     => [':root'        => ['--jkd-x' => '12']],         // base (no media)
 *     '(max-width: 1024px)'  => [':root'        => ['--jkd-x' => '10']],         // tablet
 *     '(max-width: 640px)'   => [':root'        => ['--jkd-x' => '8']],          // mobile
 *   ]
 *
 * The outer key is the media query expression (without `@media` prefix); empty string means base.
 */
interface EmitterInterface
{
    /**
     * @return array<string, array<string, array<string, string>>>
     */
    public function emit(ControlDefinition $def, mixed $value): array;
}
