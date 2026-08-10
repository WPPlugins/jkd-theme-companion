<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions\CssEmitters;

use JkdToolkit\Modules\ThemeOptions\Breakpoints;
use JkdToolkit\Modules\ThemeOptions\ControlDefinition;
use JkdToolkit\Modules\ThemeOptions\ResponsiveDefaults;

/**
 * CSS emitter for `dimensions` controls.
 *
 * For value `{top: 16, right: 24, bottom: 16, left: 24, unit: 'px'}` the
 * emitter produces:
 *
 *   :root {
 *     --jkd-{id}-top:    16px;
 *     --jkd-{id}-right:  24px;
 *     --jkd-{id}-bottom: 16px;
 *     --jkd-{id}-left:   24px;
 *     --jkd-{id}:        16px 24px 16px 24px;
 *   }
 *
 * Each output[] binding receives the shorthand string and respects the
 * standard {selector, media} fields on the binding.
 *
 * Responsive support: when `$def->responsive === true` and the value carries
 * per-breakpoint keys, one media block per breakpoint is emitted.
 */
class DimensionsEmitter implements EmitterInterface
{
    public function emit(ControlDefinition $def, mixed $value): array
    {
        if ($def->responsive && $this->isResponsiveValue($value)) {
            $bp = ResponsiveDefaults::mediaBlocks($value, $def);
            $emissions = [];
            foreach ($bp as $media => $bpValue) {
                $emissions[$media] = $this->emitForValue($def, $bpValue);
            }
            return $emissions;
        }

        return ['' => $this->emitForValue($def, $value)];
    }

    /**
     * @return array<string, array<string, string>>
     */
    private function emitForValue(ControlDefinition $def, mixed $value): array
    {
        $defaultSelector = $def->selector ?? ':root';
        $varBase         = '--jkd-' . str_replace('_', '-', $def->id);
        $shape           = $this->coerceShape($value);
        $unit            = $shape['unit'];

        $shorthand = sprintf(
            '%s%s %s%s %s%s %s%s',
            $this->numToString($shape['top']),    $unit,
            $this->numToString($shape['right']),  $unit,
            $this->numToString($shape['bottom']), $unit,
            $this->numToString($shape['left']),   $unit,
        );

        $properties = [
            $varBase . '-top'    => $this->numToString($shape['top'])    . $unit,
            $varBase . '-right'  => $this->numToString($shape['right'])  . $unit,
            $varBase . '-bottom' => $this->numToString($shape['bottom']) . $unit,
            $varBase . '-left'   => $this->numToString($shape['left'])   . $unit,
            $varBase             => $shorthand,
        ];

        $selectors = [$defaultSelector => $properties];

        foreach ($def->output as $binding) {
            if (!isset($binding['property'])) {
                continue;
            }
            $selector = (string) ($binding['selector'] ?? $defaultSelector);
            $property = (string) $binding['property'];
            $selectors[$selector][$property] = $shorthand;
        }

        return $selectors;
    }

    /**
     * @return array{top:float|int, right:float|int, bottom:float|int, left:float|int, unit:string}
     */
    private function coerceShape(mixed $value): array
    {
        $value = is_array($value) ? $value : [];
        return [
            'top'    => $this->numericOrZero($value['top']    ?? 0),
            'right'  => $this->numericOrZero($value['right']  ?? 0),
            'bottom' => $this->numericOrZero($value['bottom'] ?? 0),
            'left'   => $this->numericOrZero($value['left']   ?? 0),
            'unit'   => is_string($value['unit'] ?? null) && $value['unit'] !== '' ? (string) $value['unit'] : 'px',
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
