<?php

declare(strict_types=1);

namespace JkdToolkit\Demo;

/**
 * SVG support for the demo importer, and only for the demo importer.
 *
 * WordPress refuses `image/svg+xml` uploads, and the importer's per-item error
 * handling means a refusal is a skipped file, not a visible failure - so a demo
 * whose logo and icons are SVG imported with silent holes in it. Themes ship SVG
 * logos, so a pack that cannot carry them is not a copy of the demo.
 *
 * The permission is scoped to ONE sideload call: the filters go up immediately
 * before `media_handle_sideload()` and come down immediately after. The site's own
 * media library keeps refusing SVG uploads exactly as it did before.
 *
 * Every file is sanitized first ({@see \JkdToolkit\Support\SvgSanitizer}). A pack
 * is authored by the theme vendor, but "trusted source" is not a property a file
 * keeps after a round trip through a web server, and an SVG is a script host.
 */
final class SvgSupport
{
    /** @var \Closure|null Live only while a sideload is in flight. */
    private static ?\Closure $mimeFilter = null;

    /** @var \Closure|null Live only while a sideload is in flight. */
    private static ?\Closure $typeFilter = null;

    /**
     * May the importer bring SVG in at all? A site that would rather have holes
     * than SVG can say so.
     */
    public static function enabled(): bool
    {
        if (!function_exists('apply_filters')) {
            return true;
        }

        return (bool) apply_filters('jkd-toolkit/demo_import/allow_svg', true);
    }

    public static function isSvg(string $filename): bool
    {
        return (bool) preg_match('/\.svg$/i', $filename);
    }

    /**
     * Sanitize the file in place and read its pixel size.
     *
     * @return array{width:int,height:int}|\WP_Error
     */
    public static function process(string $path): array|\WP_Error
    {
        $dom = \JkdToolkit\Support\SvgSanitizer::document((string) \JkdToolkit\Support\Filesystem::read($path));
        if ($dom === 'empty') {
            return new \WP_Error('jkd_svg_empty', __('This SVG file is empty.', 'jkd-toolkit'));
        }
        if ($dom === 'entities') {
            return new \WP_Error('jkd_svg_entities', __('This SVG file was refused because it may be unsafe.', 'jkd-toolkit'));
        }
        $root = is_string($dom) ? null : $dom->documentElement;
        if (!$root instanceof \DOMElement) {
            return new \WP_Error('jkd_svg_invalid', __('This file is not a valid SVG image.', 'jkd-toolkit'));
        }

        $clean = $dom->saveXML();
        if (!is_string($clean) || $clean === '' || !\JkdToolkit\Support\Filesystem::write($path, $clean)) {
            return new \WP_Error('jkd_svg_unwritable', __('The cleaned SVG file could not be saved.', 'jkd-toolkit'));
        }

        return self::dimensions($root);
    }

    /** Let `image/svg+xml` through for the next upload check, and no longer. */
    public static function allow(): void
    {
        if (self::$mimeFilter !== null || !function_exists('add_filter')) {
            return;
        }

        self::$mimeFilter = static function (mixed $mimes): mixed {
            if (is_array($mimes)) {
                $mimes['svg'] = 'image/svg+xml';
            }
            return $mimes;
        };

        // An SVG has no image header, so WordPress falls through to fileinfo, which
        // answers image/svg+xml, image/svg, text/xml or text/plain depending on the
        // file and the libmagic build. Anything but an exact match is treated as a
        // forged extension and rejected - which is why allowing the mime type alone
        // is not enough.
        self::$typeFilter = static function (mixed $data, mixed $file, mixed $filename): mixed {
            if (is_array($data) && is_string($filename) && self::isSvg($filename)) {
                $data['ext']  = 'svg';
                $data['type'] = 'image/svg+xml';
            }
            return $data;
        };

        add_filter('upload_mimes', self::$mimeFilter);
        add_filter('wp_check_filetype_and_ext', self::$typeFilter, 10, 3);
    }

    /** Take the permission back down. Always paired with {@see self::allow()}. */
    public static function revoke(): void
    {
        if (self::$mimeFilter === null) {
            return;
        }

        if (function_exists('remove_filter')) {
            remove_filter('upload_mimes', self::$mimeFilter);
            remove_filter('wp_check_filetype_and_ext', self::$typeFilter, 10);
        }

        self::$mimeFilter = null;
        self::$typeFilter = null;
    }

    /**
     * WordPress generates no metadata for an SVG, so `wp_get_attachment_image()`
     * renders it at width="0" - imported, present, and invisible. The size read off
     * the markup is the whole fix.
     *
     * @param array{width:int,height:int} $size
     */
    public static function storeDimensions(int $attachmentId, array $size): void
    {
        if ($size['width'] < 1 || $size['height'] < 1 || !function_exists('wp_update_attachment_metadata')) {
            return;
        }

        wp_update_attachment_metadata($attachmentId, [
            'width'  => $size['width'],
            'height' => $size['height'],
            'file'   => (string) get_post_meta($attachmentId, '_wp_attached_file', true),
            'sizes'  => [],
        ]);
    }

    /** @return array{width:int,height:int} */
    private static function dimensions(\DOMElement $svg): array
    {
        $width  = self::pixels($svg->getAttribute('width'));
        $height = self::pixels($svg->getAttribute('height'));

        if ($width > 0 && $height > 0) {
            return ['width' => $width, 'height' => $height];
        }

        // A responsive SVG carries no width/height at all - only the viewBox says
        // what its aspect ratio is.
        $box = preg_split('/[\s,]+/', trim($svg->getAttribute('viewBox'))) ?: [];
        if (count($box) === 4) {
            $width  = (int) round((float) $box[2]);
            $height = (int) round((float) $box[3]);
        }

        return ['width' => max(0, $width), 'height' => max(0, $height)];
    }

    /** A percentage or an `em` is not a pixel count, so it reads as unknown. */
    private static function pixels(string $value): int
    {
        return preg_match('/^\s*([\d.]+)\s*(?:px)?\s*$/', $value, $m) === 1
            ? (int) round((float) $m[1])
            : 0;
    }
}
