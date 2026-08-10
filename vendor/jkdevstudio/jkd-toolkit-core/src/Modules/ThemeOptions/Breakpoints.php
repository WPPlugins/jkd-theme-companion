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
 *     laptop           (max-width: 1440px)   opt-in
 *     tablet           (max-width: 1024px)
 *     tablet_portrait  (max-width: 768px)    opt-in
 *     mobile           (max-width: 640px)
 *
 * `laptop` and `tablet_portrait` are opt-in because most controls do not need
 * five tabs - a control asks for them by key:
 *
 *     'responsive' => true                              // desktop / tablet / mobile
 *     'responsive' => ['laptop']                        // + laptop
 *     'responsive' => ['laptop', 'tablet_portrait']     // all five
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

    /** Cascade order, widest first. Desktop is the unqualified base block. */
    private const MEDIA = [
        self::DESKTOP         => '',
        self::LAPTOP          => '(max-width: 1440px)',
        self::TABLET          => '(max-width: 1024px)',
        self::TABLET_PORTRAIT => '(max-width: 768px)',
        self::MOBILE          => '(max-width: 640px)',
    ];

    /** Always present on a responsive control. */
    private const CORE = [self::DESKTOP, self::TABLET, self::MOBILE];

    /** Present only when the control names them. */
    private const OPTIONAL = [self::LAPTOP, self::TABLET_PORTRAIT];

    /**
     * The breakpoints a control authors, in cascade order.
     *
     * Accepts the raw `responsive` declaration: `false` (not responsive), `true`
     * (the core three), or a list naming the optional extras to add. Core keys in
     * the list are tolerated and de-duplicated; unknown keys are ignored, so a
     * typo costs the extra tab rather than the whole control.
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
            if (is_string($key) && in_array($key, self::OPTIONAL, true)) {
                $requested[] = $key;
            }
        }

        return self::order(array_merge(self::CORE, $requested));
    }

    /**
     * The media query for a breakpoint - an empty string for the base block.
     * Unknown keys also resolve to the base block rather than inventing a query.
     */
    public static function media(string $breakpoint): string
    {
        return self::MEDIA[$breakpoint] ?? '';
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
