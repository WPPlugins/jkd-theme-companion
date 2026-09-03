<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions;

/**
 * The breakpoint set a responsive control can author, and the media query each
 * one emits. Single source of truth for Theme Options, the Customizer control +
 * preview, the sanitizer and every CSS emitter, so a breakpoint never means one
 * thing on save and another in the cascade.
 *
 * Five breakpoints exist; only three are on by default:
 *
 *     desktop          base, no media query
 *     laptop           (max-width: 1280px)   opt-in
 *     tablet           (max-width: 1024px)
 *     tablet_portrait  (max-width: 768px)    opt-in
 *     mobile           (max-width: 640px)
 *
 * `true` is the shorthand for the core three. A LIST is the exact set a control
 * authors - naming `laptop` adds it, and NOT naming `mobile` leaves that tab off
 * entirely, which is how a field that only makes sense on wide screens keeps two
 * tabs instead of five. `desktop` is the base block, so it is always present
 * whether the list names it or not:
 *
 *     'responsive' => true                                  // desktop / tablet / mobile
 *     'responsive' => ['laptop', 'tablet', 'mobile']        // + laptop
 *     'responsive' => ['laptop', 'tablet']                  // no mobile tab
 *     'responsive' => ['laptop']                            // desktop + laptop only
 *
 * The declaration order in MEDIA is the cascade order (widest first). Every
 * query is `max-width`, so a narrower block must come later to win; consumers
 * iterate the resolved list and get that ordering for free.
 */
final class Breakpoints
{
    public const DESKTOP         = 'desktop';
    public const LAPTOP          = 'laptop';
    public const TABLET          = 'tablet';
    public const TABLET_PORTRAIT = 'tablet_portrait';
    public const MOBILE          = 'mobile';

    /**
     * The widest screen each breakpoint still applies to, in pixels. Desktop is
     * the unqualified base block, so it has no ceiling.
     *
     * This is where a breakpoint's number LIVES - {@see MEDIA} is built from it,
     * so the query and the number can never say different things.
     */
    private const WIDTHS = [
        self::LAPTOP          => 1280,
        self::TABLET          => 1024,
        self::TABLET_PORTRAIT => 768,
        self::MOBILE          => 640,
    ];

    /** Cascade order, widest first. Desktop is the unqualified base block. */
    private const MEDIA = [
        self::DESKTOP         => '',
        self::LAPTOP          => '(max-width: ' . self::WIDTHS[self::LAPTOP] . 'px)',
        self::TABLET          => '(max-width: ' . self::WIDTHS[self::TABLET] . 'px)',
        self::TABLET_PORTRAIT => '(max-width: ' . self::WIDTHS[self::TABLET_PORTRAIT] . 'px)',
        self::MOBILE          => '(max-width: ' . self::WIDTHS[self::MOBILE] . 'px)',
    ];

    /** Always present on a responsive control. */
    private const CORE = [self::DESKTOP, self::TABLET, self::MOBILE];

    /**
     * The breakpoints a control authors, in cascade order.
     *
     * Accepts the raw `responsive` declaration: `false` (not responsive), `true`
     * (the core three), or a list, which is the EXACT set - a key left out of it
     * gets no tab, so `['laptop', 'tablet']` drops the mobile tab. `desktop` is
     * the base block and is always added back. Duplicates and unknown keys are
     * ignored; a list of nothing but unknown keys falls back to the core three,
     * so a typo cannot strand a control on desktop alone.
     *
     * @return list<string>
     */
    public static function resolve(mixed $responsive): array
    {
        if ($responsive === false || $responsive === null || $responsive === '' || $responsive === 0) {
            return [];
        }

        if (!is_array($responsive)) {
            return self::CORE;
        }

        $requested = [];
        foreach ($responsive as $key) {
            if (is_string($key) && array_key_exists($key, self::MEDIA)) {
                $requested[] = $key;
            }
        }

        if ($requested === []) {
            return self::CORE;
        }

        return self::order(array_merge([self::DESKTOP], $requested));
    }

    /**
     * The media query for a breakpoint - an empty string for the base block.
     * Unknown keys also resolve to the base block rather than inventing a query.
     */
    public static function media(string $breakpoint): string
    {
        return self::MEDIA[$breakpoint] ?? '';
    }

    /**
     * The breakpoint's width in pixels - the widest screen it still applies to.
     *
     * `null` for `desktop` (the base block has no ceiling) and for an unknown key,
     * so a caller building its own query or comparison gets nothing to work with
     * rather than a plausible wrong number. Theme code that needs the number - a
     * `wp_is_mobile`-style check, an inline `sizes` attribute, a JS handoff - reads
     * it here instead of running a regex over {@see media()}.
     *
     *     Breakpoints::value('tablet');   // 1024
     *     Breakpoints::value('desktop');  // null
     */
    public static function value(string $breakpoint): ?int
    {
        return self::WIDTHS[$breakpoint] ?? null;
    }

    /**
     * Every breakpoint that HAS a width, in cascade order, keyed by breakpoint.
     * The base block is absent - it has no ceiling to report.
     *
     * @return array<string, int>
     */
    public static function widths(): array
    {
        return self::WIDTHS;
    }

    /** The core three, for callers that need the default set directly. */
    public static function core(): array
    {
        return self::CORE;
    }

    /** Every known key, in cascade order. */
    public static function all(): array
    {
        return array_keys(self::MEDIA);
    }

    /**
     * The media queries breakpoints emit, in cascade order - the base block's
     * empty query excluded, so this is exactly the set of `@media` rules whose
     * relative order the generator has to keep.
     *
     * @return list<string>
     */
    public static function mediaQueries(): array
    {
        return array_values(array_filter(self::MEDIA, static fn(string $media): bool => $media !== ''));
    }

    /** Whether a stored array already follows the per-breakpoint shape. */
    public static function isResponsiveShape(array $value): bool
    {
        foreach (self::MEDIA as $breakpoint => $_) {
            if (array_key_exists($breakpoint, $value)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Sort an arbitrary set of keys into cascade order, dropping unknown ones.
     *
     * @param  list<string> $breakpoints
     * @return list<string>
     */
    public static function order(array $breakpoints): array
    {
        $ordered = [];
        foreach (self::MEDIA as $breakpoint => $_) {
            if (in_array($breakpoint, $breakpoints, true)) {
                $ordered[] = $breakpoint;
            }
        }

        return $ordered;
    }
}
