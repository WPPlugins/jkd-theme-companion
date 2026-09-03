<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions\CssEmitters;

use JkdToolkit\Modules\ThemeOptions\Breakpoints;
use JkdToolkit\Modules\ThemeOptions\ControlDefinition;
use JkdToolkit\Modules\ThemeOptions\ResponsiveDefaults;

/**
 * Default emitter for scalar control types (text, color, number, range, toggle,
 * image, select, radio, textarea).
 *
 * Emits:
 *   - `--jkd-{id}` custom property on the control's default selector (`$def->selector` or `:root`).
 *   - One CSS declaration per output binding, with optional value_pattern interpolation
 *     (`{value}` placeholder) and units suffix when no pattern is provided.
 *
 * Responsive controls (`$def->responsive === true`) split their value across one media
 * block per breakpoint they author: desktop (base), then each `max-width` in cascade
 * order - see {@see \JkdToolkit\Modules\ThemeOptions\Breakpoints}.
 *
 * A choice control (select / radio / choose) can map each stored choice to the CSS
 * value it stands for via `extra.value_map` - the way a per-breakpoint layout
 * switch becomes real CSS instead of the word `stacked`.
 */
class ScalarEmitter implements EmitterInterface
{
    /**
     * @return array<string, array<string, array<string, string>>>
     */
    public function emit(ControlDefinition $def, mixed $value): array
    {
        // A scalar control emits ONLY when it opts into CSS - a css_token, an
        // explicit selector, or an output[] binding. A plain setting (boolean,
        // text, count, ...) with no binding emits NOTHING, so the stored options
        // row never leaks into `:root` as a wall of `--jkd-*` vars. Opt a bare
        // value in as a CSS var with `selector: ':root'`.
        if (!$this->isBound($def)) {
            return [];
        }

        // The author declared this value as "emit nothing" - the token stays absent and
        // the theme's own CSS wins. Distinct from empty, which would poison it.
        if ($this->isExcluded($def, $value)) {
            return [];
        }

        if ($def->responsive && $this->isResponsiveValue($value)) {
            $breakpoints = ResponsiveDefaults::mediaBlocks($value, $def);
            $emissions   = [];

            // On a responsive control the BREAKPOINT is the media query, so a binding
            // is normally split across the three blocks. A binding that declares its
            // OWN `media` is therefore a conflict - and this used to resolve it by
            // silently discarding the author's media query and writing the
            // declaration into every breakpoint block, which is the worst
            // available answer. Honour it instead: such a binding is emitted ONCE,
            // into the media block it asked for, using the base (desktop) value, and
            // takes no part in the breakpoint split.
            [$split, $pinned] = $this->partitionBindings($def->output);

            foreach ($breakpoints as $media => $bpValue) {
                $emissions[$media] = $this->emitDeclarations($def->with(['output' => $split]), $bpValue);
            }

            foreach ($pinned as $binding) {
                [$media, $selector, $property, $bindingValue] = $this->pinnedDeclaration(
                    $def,
                    $binding,
                    $this->baseBreakpointValue($breakpoints),
                );
                if ($property === null) {
                    continue;
                }
                $emissions[$media][$selector][$property] = $bindingValue;
            }

            return $emissions;
        }

        return $this->emitNonResponsive($def, $value);
    }

    /**
     * Split bindings into those the breakpoints own and those that pin their own media.
     *
     * @param  list<array<string,mixed>> $bindings
     * @return array{0: list<array<string,mixed>>, 1: list<array<string,mixed>>}
     */
    private function partitionBindings(array $bindings): array
    {
        $split  = [];
        $pinned = [];

        foreach ($bindings as $binding) {
            if (($binding['media'] ?? '') !== '') {
                $pinned[] = $binding;
                continue;
            }
            $split[] = $binding;
        }

        return [$split, $pinned];
    }

    /**
     * The widest (unqualified) breakpoint's value - the one a pinned binding reads.
     *
     * @param array<string,mixed> $breakpoints
     */
    private function baseBreakpointValue(array $breakpoints): mixed
    {
        return $breakpoints[''] ?? reset($breakpoints);
    }

    /**
     * One binding that pins its own media query, resolved against the base value.
     *
     * @param  array<string,mixed> $binding
     * @return array{0: string, 1: string, 2: ?string, 3: string}
     */
    private function pinnedDeclaration(ControlDefinition $def, array $binding, mixed $value): array
    {
        if (!isset($binding['property'])) {
            return ['', '', null, ''];
        }

        $cssValue = $this->toCssValue($def, $value);
        [$primarySelector] = $this->primaryDeclaration($def, $value, $cssValue);

        return [
            (string) $binding['media'],
            $this->bindingSelector($binding, $primarySelector),
            (string) $binding['property'],
            $this->applyPattern($binding['value_pattern'] ?? null, $value, $cssValue, $def),
        ];
    }

    /**
     * A binding's selector, which may be declared as a LIST.
     *
     *     'selector' => ['.card', '.panel', '.tile']
     *
     * Otherwise a theme ends up concatenating comma-separated strings by hand in its
     * config, which is exactly the kind of thing a config should not make you do.
     *
     * @param array<string,mixed> $binding
     */
    private function bindingSelector(array $binding, string $fallback): string
    {
        $selector = $binding['selector'] ?? null;
        if ($selector === null) {
            return $fallback;
        }

        if (is_array($selector)) {
            $parts = array_filter(array_map('trim', array_map('strval', $selector)));
            return $parts === [] ? $fallback : implode(', ', array_unique($parts));
        }

        return (string) $selector;
    }

    /** Whether the control opts into CSS output (css_token, selector, or output[]). */
    private function isBound(ControlDefinition $def): bool
    {
        return ($def->cssToken !== null && $def->cssToken !== '')
            || ($def->selector !== null && $def->selector !== '')
            || $def->output !== [];
    }

    /**
     * Values a control declares as "emit nothing".
     *
     * In a token-first engine this is the way a control says "let the theme's own CSS
     * win": `--jkd-x` is simply absent, so every `var(--jkd-x, <fallback>)` consumer
     * uses its fallback. Without it the only expressible states are "a value" and
     * "empty", and empty is not the same thing - it poisons the token.
     *
     * Declared as `exclude` on the control (a scalar or a list):
     *
     *     'exclude' => ['inherit', 'default']
     *
     * (The typography emitter already hard-coded exactly this for `inherit`; this is
     * the same idea, available to every control and named by the author.)
     */
    private function isExcluded(ControlDefinition $def, mixed $value): bool
    {
        $exclude = $def->extra['exclude'] ?? null;
        if ($exclude === null) {
            return false;
        }

        foreach ((array) $exclude as $candidate) {
            if (is_scalar($value) && (string) $candidate === (string) $value) {
                return true;
            }
        }

        return false;
    }

    /**
     * @return array<string, array<string, array<string, string>>>
     */
    private function emitNonResponsive(ControlDefinition $def, mixed $value): array
    {
        $cssValue = $this->toCssValue($def, $value);
        [$primarySelector, $primaryProperty, $primaryValue] = $this->primaryDeclaration($def, $value, $cssValue);

        $emissions = [
            '' => [$primarySelector => [$primaryProperty => $primaryValue]],
        ];

        foreach ($def->output as $binding) {
            if (!isset($binding['property'])) {
                continue;
            }

            $media        = (string) ($binding['media'] ?? '');
            $selector     = $this->bindingSelector($binding, $primarySelector);
            $property     = (string) $binding['property'];
            $bindingValue = $this->applyPattern(
                $binding['value_pattern'] ?? null,
                $value,
                $cssValue,
                $def,
            );

            $emissions[$media][$selector][$property] = $bindingValue;
        }

        return $emissions;
    }

    /**
     * @return array<string, array<string, string>>
     */
    private function emitDeclarations(ControlDefinition $def, mixed $value): array
    {
        $cssValue = $this->toCssValue($def, $value);
        [$primarySelector, $primaryProperty, $primaryValue] = $this->primaryDeclaration($def, $value, $cssValue);

        $selectors = [
            $primarySelector => [$primaryProperty => $primaryValue],
        ];

        foreach ($def->output as $binding) {
            if (!isset($binding['property'])) {
                continue;
            }

            $selector     = $this->bindingSelector($binding, $primarySelector);
            $property     = (string) $binding['property'];
            $bindingValue = $this->applyPattern(
                $binding['value_pattern'] ?? null,
                $value,
                $cssValue,
                $def,
            );

            $selectors[$selector][$property] = $bindingValue;
        }

        return $selectors;
    }

    /**
     * The control's main custom-property declaration.
     *
     * When `css_token` is set the control writes its declared token on the
     * `scope` selector (with units appended for numerics), removing the need
     * for a theme-side value->token mapping. Otherwise it falls back to the
     * implicit `--jkd-{id}` variable on `$def->selector` (or `:root`) - the
     * original v2.0 behaviour, preserved verbatim for backward compatibility.
     *
     * @return array{0:string,1:string,2:string} [selector, property, value]
     */
    private function primaryDeclaration(ControlDefinition $def, mixed $value, string $cssValue): array
    {
        if ($def->cssToken !== null && $def->cssToken !== '') {
            return [
                $def->scopeSelector(),
                $def->cssToken,
                $this->withUnits($cssValue, $value, $def),
            ];
        }

        return [$def->selector ?? ':root', $this->varName($def->id), $cssValue];
    }

    private function withUnits(string $cssValue, mixed $rawValue, ControlDefinition $def): string
    {
        if ($this->mappedValue($def, $rawValue) !== null) {
            return $cssValue;
        }

        if ($def->units !== null && $def->units !== '' && is_numeric($rawValue)) {
            return $cssValue . $def->units;
        }

        return $cssValue;
    }

    private function isResponsiveValue(mixed $value): bool
    {
        return is_array($value) && Breakpoints::isResponsiveShape($value);
    }

    private function applyPattern(
        ?string $pattern,
        mixed $rawValue,
        string $cssValue,
        ControlDefinition $def,
    ): string {
        if ($pattern === null || $pattern === '') {
            if ($def->units !== null && is_numeric($rawValue) && $this->mappedValue($def, $rawValue) === null) {
                return $cssValue . $def->units;
            }
            return $cssValue;
        }

        return str_replace('{value}', $cssValue, $pattern);
    }

    /**
     * The CSS value a stored CHOICE maps to.
     *
     * A choice control stores what the setting means to a person - `inline`,
     * `stacked` - which is not a CSS value, so a responsive select had nothing
     * useful to write into its media blocks. `extra.value_map` names the CSS
     * value each choice stands for:
     *
     *     'value_map' => ['inline' => 'row', 'stacked' => 'column']
     *
     * The theme then reads one token (`flex-direction: var(--jkd-byg-layout)`) and
     * the breakpoints do the rest. A value the map does not list is emitted as-is,
     * so a partial map is safe. The mapped string is the FINAL value: no unit is
     * appended to it.
     */
    private function mappedValue(ControlDefinition $def, mixed $value): ?string
    {
        $map = $def->extra['value_map'] ?? null;
        if (!is_array($map) || !is_scalar($value)) {
            return null;
        }

        $key = is_bool($value) ? ($value ? '1' : '0') : (string) $value;

        return array_key_exists($key, $map) && is_scalar($map[$key]) ? (string) $map[$key] : null;
    }

    private function toCssValue(ControlDefinition $def, mixed $value): string
    {
        $mapped = $this->mappedValue($def, $value);
        if ($mapped !== null) {
            return $mapped;
        }

        return match ($def->type) {
            'toggle' => $value ? '1' : '0',
            'number', 'range'    => $this->numericToString($value, $def),
            default              => $this->stringifyScalar($value),
        };
    }

    private function stringifyScalar(mixed $value): string
    {
        if (is_string($value)) {
            return $value;
        }

        if (is_scalar($value)) {
            return (string) $value;
        }

        return '';
    }

    private function numericToString(mixed $value, ControlDefinition $def): string
    {
        if (!is_scalar($value)) {
            return '0';
        }

        if ($def->isFloatStep()) {
            return $this->formatFloat((float) $value);
        }

        return (string) (int) $value;
    }


    private function formatFloat(float $value): string
    {
        if (fmod($value, 1.0) === 0.0) {
            return (string) (int) $value;
        }

        return rtrim(rtrim(sprintf('%.10F', $value), '0'), '.');
    }

    private function varName(string $id): string
    {
        return '--jkd-' . str_replace('_', '-', $id);
    }
}
