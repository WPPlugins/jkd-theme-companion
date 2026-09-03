<?php

declare(strict_types=1);

namespace JkdToolkit;

use JkdToolkit\Modules\ThemeOptions\IconPackRegistry;

/**
 * Icon read API - turns a stored `icon_picker` value into markup.
 *
 * `"<pack>:<icon>"` is a toolkit storage contract, and the two halves mean
 * nothing apart: which class prefix (or which SVG) the icon resolves to is the
 * PACK's business. A theme that splits the string itself has to know that, and
 * every consumer that tried grew the same four steps - split, lowercase, prefix,
 * validate - with a different bug in each copy.
 *
 * Core-level and always present (the pack registry powers Theme Options, the
 * Customizer, Custom Fields and blocks alike), so no `class_exists()` guard:
 *
 *     \JkdToolkit\Icons::the( \JkdToolkit\Theme::option( 'header-icon' ) );
 *     \JkdToolkit\Icons::className( $stored, 'ti ti-circle' );   // for your own element
 *
 * Every reader returns '' (or the caller's fallback) for an unset, malformed or
 * unknown value - never a broken tag.
 */
final class Icons
{
    /**
     * The icon's markup: an `<i class>` for a font pack, the authored SVG for an
     * SVG pack. `$attrs` are merged onto the `<i>` (a `class` is appended to the
     * pack's own); an SVG pack ignores them.
     *
     * @param array<string, string|null> $attrs
     */
    public static function render(string $stored, array $attrs = []): string
    {
        return IconPackRegistry::getInstance()->render($stored, $attrs);
    }

    /**
     * ECHOES the markup. Prefer this in templates over `<?= Icons::render(...) ?>`
     * - the two are identical here, and the short one being the safe one is how it
     * stays that way.
     *
     * @param array<string, string|null> $attrs
     */
    public static function the(string $stored, array $attrs = []): void
    {
        echo self::render($stored, $attrs); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- pack-owned markup, escaped in render()
    }

    /**
     * The icon-font class the value resolves to (`"ti ti-briefcase"`), for callers
     * putting it on their own element. `$fallback` comes back verbatim for an
     * unset/unknown value or an SVG pack, which has no class at all.
     */
    public static function className(string $stored, string $fallback = ''): string
    {
        return IconPackRegistry::getInstance()->className($stored, $fallback);
    }

    /** `[pack, icon]`, or `['', '']` when the value is not a valid pair. */
    public static function split(string $stored): array
    {
        return IconPackRegistry::getInstance()->split($stored);
    }

    /** Whether the value names an icon that exists in a renderable pack. */
    public static function exists(string $stored): bool
    {
        [$packId, $iconId] = self::split($stored);

        return $packId !== '' && IconPackRegistry::getInstance()->hasIcon($packId, $iconId);
    }
}
