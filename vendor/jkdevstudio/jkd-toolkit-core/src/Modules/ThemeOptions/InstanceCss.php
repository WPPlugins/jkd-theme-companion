<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions;

/**
 * Emits a control's CSS scoped to ONE element instead of to the site.
 *
 * The whole token engine assumes a value belongs to the site: `scope` is a single
 * global selector, and `--jkd-{id}` lands on `:root`. That holds for a Theme
 * Option, and breaks the moment the same field is authored per block instance -
 * ten cards on a page mean ten different values for one token. The usual answer,
 * an inline `style` attribute, cannot carry a media query, so a per-instance
 * RESPONSIVE value could be stored and never emitted, and every consumer wrote
 * the breakpoints out by hand. (Which is how a hand-written query ends up at
 * 767px against a framework that authors at 640px.)
 *
 * This runs the SAME emitters with every selector rewritten to the instance, and
 * hands back the rules for the caller to print next to the element:
 *
 *     $selector = '#' . $id;
 *     $css      = InstanceCss::render($defs, $values, $selector);
 *
 * Scoping rule - one sentence, because a second one is where surprises live:
 *
 *   - `{instance}` anywhere in a `selector` or `scope` is replaced by the passed
 *     selector, so `'{instance}.is-open'` and `'{instance} > .row'` mean what they
 *     look like;
 *   - a selector WITHOUT the placeholder is scoped INSIDE the instance
 *     (`'.card__title'` -> `'#x .card__title'`), which is what a block field's
 *     selector already meant;
 *   - a control with no selector at all writes its `--jkd-{id}` on the instance,
 *     not on `:root`.
 *
 * A `css_token` follows the same rule via `scope`, so a token declared for the
 * site does not silently keep writing to `:root` from inside a block.
 */
final class InstanceCss
{
    public const PLACEHOLDER = '{instance}';

    /**
     * @param array<string, ControlDefinition> $definitions Keyed by control id.
     * @param array<string, mixed>             $values      Values keyed by control id.
     */
    public static function render(
        array $definitions,
        array $values,
        string $selector,
        ?CssOutputGenerator $generator = null,
    ): string {
        $selector = trim($selector);
        if ($selector === '' || $definitions === []) {
            return '';
        }

        $scoped = [];
        foreach ($definitions as $id => $def) {
            $scoped[$id] = self::scopeDefinition($def, $selector);
        }

        $generator = $generator ?? new CssOutputGenerator();

        return $generator->format(self::dropRepeats($generator->blocks($scoped, $values)));
    }

    /** Whether the control declares any CSS output - the ScalarEmitter's own rule. */
    private static function isBound(ControlDefinition $def): bool
    {
        return ($def->cssToken !== null && $def->cssToken !== '')
            || ($def->selector !== null && $def->selector !== '')
            || $def->output !== [];
    }

    /**
     * Drop a media declaration that only repeats the base block.
     *
     * An unset narrower leg inherits the wider value, so the emitters write the
     * same declaration again inside each media query. Site-wide that is a few
     * harmless bytes; per instance it is those bytes times every card on the page,
     * for a rule the `max-width` cascade already produced.
     *
     * @param  array<string, array<string, array<string, string>>> $blocks
     * @return array<string, array<string, array<string, string>>>
     */
    private static function dropRepeats(array $blocks): array
    {
        $base = $blocks[CssOutputGenerator::HEAD_HANDLE] ?? [];

        foreach ($blocks as $media => $selectors) {
            if ($media === CssOutputGenerator::HEAD_HANDLE) {
                continue;
            }

            foreach ($selectors as $selector => $properties) {
                foreach ($properties as $property => $value) {
                    if (($base[$selector][$property] ?? null) === $value) {
                        unset($blocks[$media][$selector][$property]);
                    }
                }

                if (($blocks[$media][$selector] ?? []) === []) {
                    unset($blocks[$media][$selector]);
                }
            }

            if (($blocks[$media] ?? []) === []) {
                unset($blocks[$media]);
            }
        }

        return $blocks;
    }

    /**
     * The same rules applied to one definition, exposed for callers that drive the
     * generator themselves (a block collecting several fields into one pass).
     */
    public static function scopeDefinition(ControlDefinition $def, string $selector): ControlDefinition
    {
        // A control that opts into no CSS at all (a heading, a body-copy field)
        // stays that way. Handing it the instance selector would turn every text
        // field on the block into a `--jkd-{id}` printed once per instance - the
        // ScalarEmitter gate exists precisely so a plain setting does not leak into
        // the cascade.
        if (!self::isBound($def)) {
            return $def;
        }

        $overrides = [
            'selector' => self::scopeSelector($def->selector, $selector),
            // `scope` has no null state - 'root' IS the default - so an instance
            // control always takes the instance selector unless it asked for
            // something else with the placeholder.
            'scope'    => self::scopeSelector(
                in_array(strtolower(trim($def->scope)), ['', 'root'], true) ? null : $def->scope,
                $selector,
            ),
        ];

        if ($def->output !== []) {
            $overrides['output'] = array_map(
                static function (array $binding) use ($selector): array {
                    if (!isset($binding['selector'])) {
                        return $binding;
                    }

                    $binding['selector'] = is_array($binding['selector'])
                        ? array_map(
                            static fn($one): string => self::scopeSelector((string) $one, $selector),
                            $binding['selector'],
                        )
                        : self::scopeSelector((string) $binding['selector'], $selector);

                    return $binding;
                },
                $def->output,
            );
        }

        return $def->with($overrides);
    }

    /**
     * One selector, scoped: substitute the placeholder, or nest it under the
     * instance. A comma-separated list is scoped part by part - `'.a, .b'` inside
     * an instance means both, not the first one plus a stray global rule.
     */
    private static function scopeSelector(?string $declared, string $instance): string
    {
        $declared = trim((string) $declared);

        if ($declared === '') {
            return $instance;
        }

        if (str_contains($declared, self::PLACEHOLDER)) {
            return str_replace(self::PLACEHOLDER, $instance, $declared);
        }

        $parts = [];
        foreach (explode(',', $declared) as $part) {
            $part = trim($part);
            if ($part === '') {
                continue;
            }
            $parts[] = str_contains($part, self::PLACEHOLDER)
                ? str_replace(self::PLACEHOLDER, $instance, $part)
                : $instance . ' ' . $part;
        }

        return $parts === [] ? $instance : implode(', ', $parts);
    }
}
