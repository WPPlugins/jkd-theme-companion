<?php

declare(strict_types=1);

namespace JkdToolkit\Controls\CssEmitters;

use JkdToolkit\Controls\Breakpoints;
use JkdToolkit\Controls\ControlDefinition;
use JkdToolkit\Controls\ResponsiveDefaults;

/**
 * CSS emitter for `font_picker` controls.
 *
 * Stored value shape (FontSelection):
 *   ['family' => string, 'source' => string, 'variant' => string, 'subsets' => list<string>,
 *    'category' => string (optional), 'fallback' => string (optional)]
 *
 * The generic family keyword after the quoted name follows fallbackFor().
 *
 * Variant format: '<weight>' (e.g. '400') or '<weight>italic' (e.g. '700italic').
 *
 * Without a css_token, emits 3 per-subfield custom properties on the default
 * selector (`$def->selector` or `:root`):
 *
 *   --jkd-{id}-family    quoted family name with sensible generic fallback
 *   --jkd-{id}-weight    numeric weight, e.g. 400
 *   --jkd-{id}-style     'normal' | 'italic'
 *
 * Output bindings support placeholder interpolation in `value_pattern`:
 *   {family}, {weight}, {style}, {variant}, {source}
 *
 * Convenience auto-emit: when `output[]` is empty AND `$def->selector` is set,
 * standard font CSS (font-family, font-weight, font-style) is emitted on the
 * selector.
 *
 * Responsive support: when `$def->responsive === true` and the value carries
 * per-breakpoint keys, one media block per breakpoint is emitted.
 */
class FontPickerEmitter implements EmitterInterface
{
    public const GENERICS = ['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui'];

    /**
     * Generic family keyword for a stored value: an explicit `fallback` key wins,
     * else the font's `category` (handwriting maps to cursive), else sans-serif.
     */
    public static function fallbackFor(mixed $value): string
    {
        if (!is_array($value)) {
            return 'sans-serif';
        }

        $fallback = is_string($value['fallback'] ?? null) ? strtolower(trim($value['fallback'])) : '';
        if (in_array($fallback, self::GENERICS, true)) {
            return $fallback;
        }

        $category = is_string($value['category'] ?? null) ? strtolower(trim($value['category'])) : '';
        if ($category === 'handwriting') {
            return 'cursive';
        }

        return in_array($category, ['serif', 'sans-serif', 'monospace', 'cursive'], true) ? $category : 'sans-serif';
    }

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

        // Raw family is used ONLY for {family} placeholder substitution in
        // value_pattern bindings. The emitted `--jkd-{id}-family` custom property
        // is a ready-to-use font-family value (quoted + generic fallback), so
        // `font-family: var(--jkd-{id}-family)` works directly - including
        // multi-word families - with no theme-side re-quoting.
        $familyRaw = $shape['family'];
        $familyVar = $this->autoQuoteFamily($familyRaw, $shape['fallback']);

        // Declarative css_token: write the resolved font-family value (quoted +
        // generic fallback) straight onto the theme's own token on `scope`,
        // removing the need for a theme-side value->token mapping. Explicit
        // output bindings still apply for weight/style or extra targets.
        if ($def->cssToken !== null && $def->cssToken !== '') {
            $scopeSelector = $def->scopeSelector();
            $selectors = [
                $scopeSelector => [
                    $def->cssToken => $this->autoQuoteFamily($familyRaw, $shape['fallback']),
                ],
            ];

            foreach ($def->output as $binding) {
                if (!isset($binding['property'])) {
                    continue;
                }
                $selector = (string) ($binding['selector'] ?? $scopeSelector);
                $property = (string) $binding['property'];
                $pattern  = (string) ($binding['value_pattern'] ?? '{family}');
                $selectors[$selector][$property] = $this->applyPattern($pattern, $shape);
            }

            return $selectors;
        }

        $properties = [
            $varBase . '-family' => $familyVar,
            $varBase . '-weight' => (string) $shape['weight'],
            $varBase . '-style'  => $shape['style'],
        ];

        $selectors = [$defaultSelector => $properties];

        if ($def->output === [] && $def->selector !== null) {
            // Auto-emit standard font CSS on the selector too.
            $selectors[$defaultSelector]['font-family'] = $familyVar;
            $selectors[$defaultSelector]['font-weight'] = (string) $shape['weight'];
            $selectors[$defaultSelector]['font-style']  = $shape['style'];
        } else {
            foreach ($def->output as $binding) {
                if (!isset($binding['property'])) {
                    continue;
                }
                $selector = (string) ($binding['selector'] ?? $defaultSelector);
                $property = (string) $binding['property'];
                $pattern  = (string) ($binding['value_pattern'] ?? '{family}');
                $selectors[$selector][$property] = $this->applyPattern($pattern, $shape);
            }
        }

        return $selectors;
    }

    /**
     * @param  array{family:string, source:string, weight:int, style:string, variant:string, fallback:string} $shape
     */
    private function applyPattern(string $pattern, array $shape): string
    {
        return strtr($pattern, [
            '{family}'  => $shape['family'],
            '{weight}'  => (string) $shape['weight'],
            '{style}'   => $shape['style'],
            '{variant}' => $shape['variant'],
            '{source}'  => $shape['source'],
        ]);
    }

    /**
     * Quote the family and append the generic fallback. Used for the
     * `--jkd-{id}-family` property, the css_token value and the auto-emitted
     * `font-family`.
     */
    private function autoQuoteFamily(string $family, string $fallback): string
    {
        if ($family === '') {
            return $fallback;
        }
        return "'" . str_replace("'", '', $family) . "', " . $fallback;
    }

    /**
     * @return array{family:string, source:string, weight:int, style:string, variant:string, fallback:string}
     */
    private function coerceShape(mixed $value): array
    {
        $fallback = self::fallbackFor($value);
        $value   = is_array($value) ? $value : [];
        $family  = is_string($value['family'] ?? null) ? trim((string) $value['family']) : '';
        $source  = is_string($value['source'] ?? null) ? (string) $value['source'] : 'system';
        $variant = is_string($value['variant'] ?? null) || is_int($value['variant'] ?? null)
            ? (string) $value['variant']
            : '400';

        [$weight, $style] = $this->parseVariant($variant);

        return [
            'family'  => $family,
            'source'  => $source,
            'weight'  => $weight,
            'style'   => $style,
            'variant' => $variant,
            'fallback' => $fallback,
        ];
    }

    /**
     * @return array{0:int, 1:string}
     */
    private function parseVariant(string $variant): array
    {
        if ($variant === 'regular') {
            return [400, 'normal'];
        }
        if ($variant === 'italic') {
            return [400, 'italic'];
        }
        if (preg_match('/^(\d{3})italic$/', $variant, $m)) {
            return [(int) $m[1], 'italic'];
        }
        if (preg_match('/^(\d{3})$/', $variant, $m)) {
            return [(int) $m[1], 'normal'];
        }
        return [400, 'normal'];
    }


    private function isResponsiveValue(mixed $value): bool
    {
        return is_array($value) && Breakpoints::isResponsiveShape($value);
    }
}
