<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions;

/**
 * Resolves a responsive control's breakpoints, applying per-breakpoint defaults
 * with inheritance: a narrower breakpoint that has no value of its own inherits
 * the next wider one (mobile <- tablet <- desktop, and through `laptop` /
 * `tablet_portrait` when the control opts into them - see {@see Breakpoints}).
 *
 * `$default` may be:
 *   - a SCALAR - applied to desktop; the narrower breakpoints inherit the
 *     resolved desktop value; or
 *   - a per-breakpoint MAP `{ desktop?, tablet?, mobile?, ... }` - each
 *     breakpoint gets its OWN default, still inheriting when a key is absent.
 *
 * Single source of truth for both the save path (ResponsiveSanitizer) and the
 * CSS output path (Scalar/Typography/Dimensions/FontPicker emitters), so the
 * default semantics never diverge between them. Mirrors the frontend
 * `resources/js/utils/responsive.ts`.
 */
final class ResponsiveDefaults
{
    /**
     * @param  array<string, mixed> $value       Stored responsive value (may be partial / empty).
     * @param  list<string>         $breakpoints The control's breakpoints; empty falls back to the core three.
     * @return array<string, mixed>              Keyed by breakpoint, in cascade order.
     */
    public static function resolve(array $value, mixed $default, array $breakpoints = []): array
    {
        $active = self::active($breakpoints);
        $d      = self::normalize($default, $active);

        $resolved = [];
        $wider    = null;

        foreach ($active as $breakpoint) {
            $current = $value[$breakpoint] ?? $d[$breakpoint] ?? $wider;

            $resolved[$breakpoint] = $current;
            $wider                 = $current;
        }

        return $resolved;
    }

    /**
     * The control's per-breakpoint values keyed by MEDIA QUERY instead of by
     * breakpoint - the shape every CSS emitter needs, in cascade order (the base
     * block first, then each `max-width` narrower than the last).
     *
     * @param  array<string, mixed> $value
     * @return array<string, mixed>
     */
    public static function mediaBlocks(array $value, ControlDefinition $def): array
    {
        $blocks = [];

        foreach (self::resolve($value, $def->default, $def->activeBreakpoints()) as $breakpoint => $bpValue) {
            $blocks[Breakpoints::media($breakpoint)] = $bpValue;
        }

        return $blocks;
    }

    /**
     * Normalize a control default into a per-breakpoint map. A scalar default
     * lands on desktop only (the rest null -> they inherit the resolved desktop).
     * A responsive-shaped map is passed through key-by-key.
     *
     * @param  list<string> $breakpoints
     * @return array<string, mixed>
     */
    public static function normalize(mixed $default, array $breakpoints = []): array
    {
        $active = self::active($breakpoints);

        if (is_array($default) && Breakpoints::isResponsiveShape($default)) {
            $out = [];
            foreach ($active as $breakpoint) {
                $out[$breakpoint] = $default[$breakpoint] ?? null;
            }

            return $out;
        }

        $out = array_fill_keys($active, null);
        $out[Breakpoints::DESKTOP] = $default;

        return $out;
    }

    /**
     * @param array<string, mixed> $value
     */
    public static function isResponsiveShape(array $value): bool
    {
        return Breakpoints::isResponsiveShape($value);
    }

    /**
     * @param  list<string> $breakpoints
     * @return list<string>
     */
    private static function active(array $breakpoints): array
    {
        return $breakpoints === [] ? Breakpoints::core() : Breakpoints::order($breakpoints);
    }
}
