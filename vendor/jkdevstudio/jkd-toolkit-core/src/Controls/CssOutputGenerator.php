<?php

declare(strict_types=1);

namespace JkdToolkit\Controls;

use JkdToolkit\Controls\CssEmitters\EmitterRegistry;

/**
 * Generates a CSS string for all registered control definitions.
 *
 * Core (base-tier) infra: shared by Theme Options (Pro) and the Customizer proxy
 * (base) so both emit `--jkd-*` tokens / output bindings through the SAME engine.
 *
 * Routes each control through its registered EmitterInterface (default: ScalarEmitter)
 * and merges the emissions into a `[ media => [ selector => [ property => value ] ] ]`
 * map, then formats it as CSS with media-query wrapping.
 *
 * Output rules:
 *   - A scalar control emits only when it is bound (css_token, selector or output[]);
 *     without a css_token its variable is `--jkd-{id}` (underscores > dashes).
 *   - Controls with output[] bindings emit additional declarations alongside the var.
 *   - Boolean controls emit `1` / `0`.
 *   - Numeric controls emit integer strings (or float strings when step is decimal).
 */
class CssOutputGenerator
{
    /**
     * Bucket key for controls that have no css_token. The bucket goes out as
     * inline CSS on its own src-less handle (see
     * `ThemeOptionsModule::enqueueHeadCss()`), never as a hand-printed tag.
     */
    public const HEAD_HANDLE = '';

    /**
     * Stylesheet handle css_token controls fall back to when they declare no
     * css_file_slug. Registered as a virtual (src-less) style so its inline
     * CSS prints in the document head with correct cascade order.
     */
    public const DEFAULT_TOKEN_HANDLE = 'jkd-toolkit-theme-options';

    /**
     * Selector the block editor rewrites `:root` / `html` / `body` to inside the
     * canvas ({@see transformStyles() in @wordpress/block-editor}).
     */
    public const EDITOR_CANVAS_SELECTOR = '.editor-styles-wrapper';

    /**
     * Re-target root-scoped tokens so they also land on the editor canvas, at a
     * weight the theme's own stylesheet cannot undercut.
     *
     * Two separate things decide this, and both have bitten:
     *
     * 1. WHICH ELEMENT. A theme's compiled stylesheet reaches the canvas through
     *    add_editor_style() / `block_editor_settings_all`, and the editor rewrites
     *    its `:root` fallbacks to EDITOR_CANVAS_SELECTOR. That element is a
     *    descendant of the canvas `<html>`, so for custom properties it is the
     *    NEARER definition and wins over a `:root` rule outright - no specificity
     *    and no source order can reach it. Our tokens have to land on the SAME
     *    element. `:root` stays in the list for the Site Editor and any
     *    non-iframed canvas.
     * 2. WHICH RULE, once both are on that element. Here the toolkit has no
     *    position to trade on: on the front end `enqueueCss()` runs at
     *    `wp_enqueue_scripts`:999 and is deliberately after the theme sheet, but
     *    the editor decides insertion order itself and puts the theme's styles
     *    AFTER our inline block. At equal specificity the theme's `:root` then
     *    won every token back - a kit accent resolved to the theme default in the
     *    canvas while the front end was correct. Specificity is the only lever we
     *    own here, so each selector is doubled: (0,2,0) beats the (0,1,0) the
     *    editor's own rewrite produces, whatever order they land in.
     *
     * A `:root` inside a SELECTOR LIST counts. The generator writes a control's
     * declared `selector` verbatim, so a token perfectly normally arrives as
     * `:root, [data-color-scheme="dark"] .inverted, .has-black-color` - and while
     * this only matched a lone `:root`, that whole rule silently never reached the
     * canvas at all. Other selectors in the list are left alone: those elements
     * either exist in the canvas already or do not exist there at all, and neither
     * case wants the wrapper bolted on.
     *
     * A theme can name MORE selectors that mean "the root" in its canvas, through
     * the `jkd-toolkit/css/editor_canvas_roots` filter. A palette split by colour
     * scheme is the case this exists for: the light half is written to `:root` and
     * reaches the canvas, the dark half to something like
     * `[data-color-scheme="dark"]`, which the canvas element never carries - so a
     * dark site edited in the block editor drew the theme's compiled defaults while
     * the front end was correct. ONLY the theme knows which half its canvas should
     * render, so it answers with that selector (and with nothing when the site is
     * light).
     */
    public static function forEditorCanvas(string $css): string
    {
        $roots = self::extraCanvasRoots();

        // A rule header: optional indent, the selector list, ` {` at end of line.
        // `@media ... {` matches too and simply carries no `:root` to retarget.
        return (string) preg_replace_callback(
            '/^([ \t]*)([^{}\r\n]+?) \{$/m',
            static function (array $matches) use ($roots): string {
                [$whole, $indent, $selector] = $matches;

                // `(?![\w-])` rather than `\b`, so `:root-scoped` is not a match.
                $weighted = preg_replace('/(?<![\w-]):root(?![\w-])/', ':root:root', $selector, -1, $hits);
                if ($hits === 0 && !self::listsOneOf($selector, $roots)) {
                    return $indent . self::scopeTypeSelectors($selector) . ' {';
                }

                return $indent . $weighted . ',' . "\n"
                    . $indent . self::EDITOR_CANVAS_SELECTOR . self::EDITOR_CANVAS_SELECTOR . ' {';
            },
            $css,
        );
    }

    /**
     * Selectors besides `:root` that this site's canvas should treat as the root.
     *
     * @return list<string>
     */
    private static function extraCanvasRoots(): array
    {
        if (!function_exists('apply_filters')) {
            return [];
        }

        $roots = apply_filters('jkd-toolkit/css/editor_canvas_roots', []);
        $out   = [];
        foreach ((array) $roots as $selector) {
            $selector = is_string($selector) ? trim($selector) : '';
            // `:root` is already handled, and handled better (it is rewritten in
            // place for the non-iframed canvas, not only cloned).
            if ($selector !== '' && $selector !== ':root') {
                $out[] = $selector;
            }
        }

        return $out;
    }

    /** Prefix the parts of a selector list that start with an element name with the canvas wrapper. */
    private static function scopeTypeSelectors(string $selectorList): string
    {
        // A bare element rule (`h2 { font-size }` from a Customizer binding) lands in the
        // admin document itself whenever the editor is not iframed (any screen with a
        // meta box), and resized every h2 of wp-admin. Only parts that START with a tag
        // are scoped: class and attribute parts do not match admin markup, and scoping
        // them could break a canvas ancestor such as `[data-color-scheme] .x` on <html>.
        if ($selectorList === '' || $selectorList[0] === '@' || preg_match('/^\s*(from|to|\d[\d.]*%)\s*(,|$)/i', $selectorList)) {
            return $selectorList;
        }

        $parts = preg_split('/,(?![^()]*\))/', $selectorList) ?: [$selectorList];
        foreach ($parts as $i => $part) {
            $trimmed = ltrim($part);
            if (preg_match('/^([a-z][a-z0-9-]*)(?![\w-])/i', $trimmed, $m) && !in_array(strtolower($m[1]), ['html', 'body'], true)) {
                $parts[$i] = substr($part, 0, strlen($part) - strlen($trimmed)) . self::EDITOR_CANVAS_SELECTOR . ' ' . $trimmed;
            }
        }

        return implode(',', $parts);
    }

    /**
     * Whether a selector LIST names one of $needles as a whole entry.
     *
     * An exact match per comma-separated part, never a substring: `[data-x="d"]`
     * and `[data-x="d"] .inverted` are different elements, and bolting the canvas
     * wrapper onto a rule meant for the second would paint the whole editor. A
     * part split wrongly (a comma inside `:is(...)` or an attribute value) simply
     * fails to match, which leaves the rule untouched - the safe direction.
     *
     * @param list<string> $needles
     */
    private static function listsOneOf(string $selectorList, array $needles): bool
    {
        if ($needles === []) {
            return false;
        }

        foreach (explode(',', $selectorList) as $part) {
            if (in_array(trim($part), $needles, true)) {
                return true;
            }
        }

        return false;
    }

    private EmitterRegistry $registry;

    private ConditionEvaluator $conditions;

    public function __construct(?EmitterRegistry $registry = null, ?ConditionEvaluator $conditions = null)
    {
        $this->registry   = $registry ?? new EmitterRegistry();
        $this->conditions = $conditions ?? new ConditionEvaluator();
    }

    /**
     * Whether a control's CSS should be emitted at all.
     *
     * A control hidden by its own condition has no business writing CSS: the user
     * cannot see or change it, but its stale stored value still lands in the token
     * set and poisons the cascade for everyone downstream. (A "hover colour" control
     * behind a "hover effects: off" toggle would keep emitting `--jkd-hover-color`.)
     *
     * @param array<string,mixed> $values
     */
    private function isActive(ControlDefinition $def, array $values): bool
    {
        return $def->condition === null
            || $this->conditions->evaluate($def->condition, $values);
    }

    /**
     * @param  array<string, ControlDefinition> $definitions Keyed by control ID.
     * @param  array<string, mixed>             $values      Stored control values keyed by ID.
     */
    public function generate(array $definitions, array $values): string
    {
        return $this->formatBlocks($this->blocks($definitions, $values));
    }

    /**
     * The merged `[ media => [ selector => [ property => value ] ] ]` map, before
     * it becomes text. Exposed for callers that need to transform the emissions
     * first - {@see InstanceCss} drops a media declaration that only repeats the
     * base one, which matters when the same CSS is printed once per block instance.
     *
     * @param  array<string, ControlDefinition> $definitions Keyed by control ID.
     * @param  array<string, mixed>             $values      Stored control values keyed by ID.
     * @return array<string, array<string, array<string, string>>>
     */
    public function blocks(array $definitions, array $values): array
    {
        if ($definitions === []) {
            return [];
        }

        /** @var array<string, array<string, array<string, string>>> $blocks */
        $blocks = [];

        foreach ($definitions as $id => $def) {
            if (!$this->isActive($def, $values)) {
                continue;
            }

            // Same gate the theme-side reader applies: a stored choice key the theme
            // has since disabled must not emit a token for an option that no longer
            // resolves.
            $value     = ChoiceGate::gateRead($values[$id] ?? $def->default, $def);
            $emitter   = $this->registry->get($def->type);
            $emissions = $emitter->emit($def, $value);

            foreach ($emissions as $media => $selectors) {
                foreach ($selectors as $selector => $properties) {
                    foreach ($properties as $property => $cssValue) {
                        $blocks[$media][$selector][$property] = $cssValue;
                    }
                }
            }
        }

        return $blocks;
    }

    /**
     * Format a (possibly transformed) emission map as CSS.
     *
     * @param array<string, array<string, array<string, string>>> $blocks
     */
    public function format(array $blocks): string
    {
        return $this->formatBlocks($blocks);
    }

    /**
     * Same as generate(), but partitions the output by target stylesheet handle
     * so each bucket can be routed independently:
     *
     *   - self::HEAD_HANDLE ('')  -> controls without css_token; inline CSS on a src-less handle.
     *   - '<theme-handle>'        -> controls whose css_file_slug names a registered style.
     *   - self::DEFAULT_TOKEN_HANDLE -> css_token controls that declared no css_file_slug.
     *
     * @param  array<string, ControlDefinition> $definitions Keyed by control ID.
     * @param  array<string, mixed>             $values      Stored control values keyed by ID.
     * @return array<string, string>            handle => CSS (empty buckets omitted)
     */
    public function generateByHandle(array $definitions, array $values): array
    {
        /** @var array<string, array<string, array<string, array<string, string>>>> $byHandle */
        $byHandle = [];

        foreach ($definitions as $id => $def) {
            if (!$this->isActive($def, $values)) {
                continue;
            }

            // Same gate the theme-side reader applies: a stored choice key the theme
            // has since disabled must not emit a token for an option that no longer
            // resolves.
            $value     = ChoiceGate::gateRead($values[$id] ?? $def->default, $def);
            $emitter   = $this->registry->get($def->type);
            $emissions = $emitter->emit($def, $value);
            $handles   = $this->handlesFor($def);

            foreach ($emissions as $media => $selectors) {
                foreach ($selectors as $selector => $properties) {
                    foreach ($properties as $property => $cssValue) {
                        // A control may target MULTIPLE stylesheets (comma-separated
                        // css_file_slug) - the same declaration attaches to each.
                        foreach ($handles as $handle) {
                            $byHandle[$handle][$media][$selector][$property] = $cssValue;
                        }
                    }
                }
            }
        }

        $out = [];
        foreach ($byHandle as $handle => $blocks) {
            $css = $this->formatBlocks($blocks);
            if ($css !== '') {
                $out[$handle] = $css;
            }
        }

        return $out;
    }

    /**
     * Resolve the target stylesheet handle(s) a control's token CSS attaches to.
     *
     * `css_file_slug` may name a SINGLE handle ('jkd-main') or MULTIPLE handles
     * comma-separated ('jkd-main, jkd-editor') - the same token CSS is then
     * attached to each, so a token can be mirrored into e.g. the front-end sheet
     * AND a block-editor sheet. Always returns at least one handle.
     *
     * @return list<string>
     */
    private function handlesFor(ControlDefinition $def): array
    {
        // A control "uses tokens" when it declares a scalar `css_token` OR a
        // composite per-subfield `extra.css_tokens` map (typography). Either way
        // its declarations route to css_file_slug / the virtual token sheet, just
        // like a scalar css_token control - so css_file_slug works uniformly.
        $hasCssTokens = is_array($def->extra['css_tokens'] ?? null) && $def->extra['css_tokens'] !== [];
        $usesTokens   = ($def->cssToken !== null && $def->cssToken !== '') || $hasCssTokens;

        if (!$usesTokens) {
            return [self::HEAD_HANDLE];
        }

        if ($def->cssFileSlug !== null && $def->cssFileSlug !== '') {
            $handles = array_values(array_filter(
                array_map('trim', explode(',', $def->cssFileSlug)),
                static fn(string $h): bool => $h !== '',
            ));

            if ($handles !== []) {
                return $handles;
            }
        }

        return [self::DEFAULT_TOKEN_HANDLE];
    }

    /**
     * @param  array<string, array<string, array<string, string>>> $blocks
     */
    private function formatBlocks(array $blocks): string
    {
        $base = $blocks[''] ?? [];
        unset($blocks['']);

        $blocks  = $this->orderBreakpointBlocks($blocks);
        $segments = [];

        if ($base !== []) {
            $segments[] = $this->formatSelectors($base);
        }

        foreach ($blocks as $media => $selectors) {
            if ($selectors === []) {
                continue;
            }

            $inner = $this->formatSelectors($selectors);
            $indented = '  ' . str_replace("\n", "\n  ", $inner);

            $segments[] = '@media ' . $media . ' {' . "\n" . $indented . "\n" . '}';
        }

        return implode("\n", $segments);
    }

    /**
     * Put the breakpoint media blocks back into cascade order (widest first).
     *
     * Blocks are merged in the order controls emit them, so a control that opts
     * into `laptop` can insert `(max-width: 1280px)` after another control has
     * already inserted `(max-width: 640px)`. Every breakpoint query is a
     * `max-width`, so the later block wins wherever they overlap - the wide one
     * would then override the mobile value ON MOBILE. Sorting them fixes that.
     *
     * Only breakpoint queries move, and only into slots breakpoint queries
     * already occupy: a binding that pinned its OWN `media` keeps its exact
     * position, because that query is the author's and its order is theirs too.
     *
     * @param  array<string, array<string, array<string, string>>> $blocks
     * @return array<string, array<string, array<string, string>>>
     */
    private function orderBreakpointBlocks(array $blocks): array
    {
        $cascade = Breakpoints::mediaQueries();

        $keys  = array_keys($blocks);
        $slots = [];

        foreach ($keys as $index => $media) {
            if (in_array($media, $cascade, true)) {
                $slots[$index] = $media;
            }
        }

        if (count($slots) < 2) {
            return $blocks;
        }

        $sorted = array_values($slots);
        usort(
            $sorted,
            static fn(string $a, string $b): int
                => array_search($a, $cascade, true) <=> array_search($b, $cascade, true),
        );

        foreach (array_keys($slots) as $position => $index) {
            $keys[$index] = $sorted[$position];
        }

        $ordered = [];
        foreach ($keys as $media) {
            $ordered[$media] = $blocks[$media];
        }

        return $ordered;
    }

    /**
     * @param  array<string, array<string, string>> $selectors
     */
    private function formatSelectors(array $selectors): string
    {
        $segments = [];

        foreach ($selectors as $selector => $properties) {
            if ($properties === []) {
                continue;
            }

            $lines = [];
            foreach ($properties as $property => $value) {
                $cssValue = $this->sanitizeCssValue((string) $value);

                // Skip declarations with an empty value: `--token: ;` is not a
                // no-op - it sets the custom property to the empty (guaranteed-invalid)
                // value, so every `var(--token)` consumer falls back to its initial,
                // poisoning the token. An unset/empty control must emit NOTHING and
                // let the theme's own value stand.
                if ($cssValue === '') {
                    continue;
                }

                $lines[] = '  ' . $this->sanitizeCssProperty((string) $property)
                    . ': ' . $cssValue . ';';
            }

            if ($lines === []) {
                continue;
            }

            $segments[] = $selector . ' {' . "\n" . implode("\n", $lines) . "\n" . '}';
        }

        return implode("\n", $segments);
    }

    /**
     * Neutralize CSS-context breakout in a stored control value before it is
     * placed into a `property: value;` declaration.
     *
     * This is the single chokepoint every emitter (Scalar, Typography,
     * FontPicker, Dimensions) and every output path (wp_add_inline_style on a
     * theme handle or on a src-less one) funnel through, so it closes the injection gap
     * for ALL control types - including the free-text ones (`text`, `textarea`,
     * `code`, typography/font family) whose save-time sanitizers legitimately
     * preserve characters like `{ } ; : ( )`.
     *
     * We strip ONLY the characters that let a single value escape its
     * declaration / rule / <style> element: `; { } < >`. A legitimate CSS
     * *value* never contains any of them, so hex colours, numbers+units,
     * rgba()/calc()/var(), url(...) image refs and quoted font stacks all pass
     * through intact - no data corruption (unlike esc_html, which would mangle
     * quotes/ampersands since CSS never decodes HTML entities). `@import` /
     * `expression()` / `javascript:` are additionally neutralized as defence in
     * depth against legacy execution vectors that don't rely on those chars.
     */
    private function sanitizeCssValue(string $value): string
    {
        $value = str_replace([';', '{', '}', '<', '>'], '', $value);
        $value = (string) preg_replace('/(?:expression|javascript|@import|@charset)\s*[:(]?/i', '', $value);

        return trim($value);
    }

    /**
     * Constrain a CSS property name to the only characters a real property
     * (custom property included, e.g. `--jkd-foo`) can contain. Property names
     * are emitter-generated from registrar-defined control ids, so this is
     * defence in depth rather than the primary control.
     */
    private function sanitizeCssProperty(string $property): string
    {
        return (string) preg_replace('/[^A-Za-z0-9\-_]/', '', $property);
    }
}
