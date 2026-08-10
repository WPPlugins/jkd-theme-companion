<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\ThemeOptions;

/**
 * Resolves a WordPress image-size slug into the pixel box a media preview may
 * occupy.
 *
 * Media controls (`image`, `gallery`) accept `extra.preview_size`. It does two
 * things, and both matter:
 *   1. picks WHICH generated file the preview loads, and
 *   2. caps HOW BIG the preview frame renders - wrapper, padding and border
 *      included, so `thumbnail` is a 150x150 box on screen and not a 150px file
 *      upscaled into a full-width frame.
 *
 * Every editor (Custom Fields, Theme Options, the Customizer) resolves the slug
 * through this one class, so the same declaration produces the same box in all
 * three.
 *
 * `full` - and any slug the site never registered - resolves to null, meaning
 * "no cap": the preview keeps its fluid default.
 */
final class PreviewSize
{
    /**
     * Default slug when a field declares none. The preview frame is wide, so a
     * 150px `thumbnail` would be upscaled and read as blurry.
     */
    public const DEFAULT_SIZE = 'large';

    /**
     * Pixel box for a size slug, or null when the preview must stay uncapped.
     *
     * @return array{width: int, height: int}|null
     */
    public static function box(string $size): ?array
    {
        $size = trim($size);

        if ($size === '' || $size === 'full') {
            return null;
        }

        if (!function_exists('wp_get_registered_image_subsizes')) {
            return null;
        }

        $registered = wp_get_registered_image_subsizes();
        if (!isset($registered[$size]) || !is_array($registered[$size])) {
            return null;
        }

        $width  = (int) ($registered[$size]['width']  ?? 0);
        $height = (int) ($registered[$size]['height'] ?? 0);

        // A soft-crop size registered with 0 on one axis is unbounded there; the
        // other axis still caps the box, so fall back to the known one rather
        // than dropping the cap entirely.
        if ($width <= 0 && $height <= 0) {
            return null;
        }

        return [
            'width'  => $width > 0 ? $width : $height,
            'height' => $height > 0 ? $height : $width,
        ];
    }

    /**
     * Box for a control that EXPLICITLY declared `preview_size`, else null.
     *
     * The cap is opt-in: a field that never declared a size keeps whatever fluid
     * frame its editor draws by default. Only the loaded FILE has a built-in
     * default ({@see slug()}) - resizing somebody's existing preview because the
     * framework picked a default for them is not a fix, it is a regression.
     *
     * @param array<string, mixed> $extra
     * @return array{width: int, height: int}|null
     */
    public static function declaredBox(array $extra): ?array
    {
        $declared = $extra['preview_size'] ?? null;

        if (!is_string($declared) || trim($declared) === '') {
            return null;
        }

        return self::box(self::slug($extra));
    }

    /**
     * Read + normalize a control's declared `preview_size`.
     *
     * @param array<string, mixed> $extra
     */
    public static function slug(array $extra, string $default = self::DEFAULT_SIZE): string
    {
        $declared = $extra['preview_size'] ?? null;

        if (!is_string($declared) || trim($declared) === '') {
            return $default;
        }

        return function_exists('sanitize_key') ? sanitize_key($declared) : strtolower(trim($declared));
    }

    /**
     * Inline `style` value exposing the resolved box as CSS custom properties,
     * or an empty string when the preview stays uncapped. Callers wrap it in
     * their own ` style="..."` attribute.
     */
    public static function cssVars(?array $box): string
    {
        if ($box === null) {
            return '';
        }

        return sprintf(
            '--jkd-preview-w:%dpx;--jkd-preview-h:%dpx',
            $box['width'],
            $box['height'],
        );
    }
}
