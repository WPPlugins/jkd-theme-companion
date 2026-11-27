<?php

declare(strict_types=1);

namespace JkdToolkit\Demo;

/**
 * Media sideload wrapper with per-item error capture.
 *
 * Wraps WordPress's media_handle_sideload() with proper wp-admin includes
 * and structured error handling. Always returns an error (WP_Error) or
 * attachment ID - never throws. The caller is responsible for deciding
 * whether to abort or continue after a failure.
 *
 * Required wp-admin includes are loaded inline because they are not available
 * in REST API context by default.
 *
 * ## Why the upload date matters
 *
 * WordPress files an upload under the CURRENT year/month unless told otherwise. A
 * demo exported in 2023/05 and imported in 2026/07 therefore lands somewhere the
 * pack's own URLs do not point at - so a "rewrite the site host" pass, the obvious
 * fix, produces a 404 for EVERY image. Preserving the source month keeps the path
 * stable. The caller must still record a url_remap pair
 * ({@see \JkdToolkit\Demo\Remap\IdMap::setUrl()}), because a filename collision can
 * rename the file anyway (hero.jpg -> hero-1.jpg) and no amount of host rewriting
 * can predict that.
 */
class MediaImporter
{
    /**
     * Hard ceiling on one sideloaded file. A pack listing a 200 MB PNG would
     * otherwise exhaust memory inside wp_generate_attachment_metadata() and take the
     * whole batch down - which, mid-import, orphans everything already written.
     */
    private const DEFAULT_MAX_BYTES = 64 * 1024 * 1024;

    /**
     * Download a remote URL and sideload it as a WordPress attachment.
     *
     * @param  string              $url  Remote URL to sideload.
     * @param  array<string,mixed> $item The pack's media entry (title / caption /
     *                                   description / file). Used to reproduce the
     *                                   attachment faithfully instead of letting
     *                                   WordPress invent a title from the filename.
     * @return int|\WP_Error             Attachment ID on success, WP_Error on failure.
     */
    public static function sideload(string $url, array $item = []): int|\WP_Error
    {
        // These files are not loaded in REST context by default.
        // The guards prevent double-loading and test failures in unit test context
        // where the wp-admin directory does not exist.
        if (!function_exists('media_handle_sideload')) {
            require_once ABSPATH . 'wp-admin/includes/media.php';
        }

        if (!function_exists('download_url')) {
            require_once ABSPATH . 'wp-admin/includes/file.php';
        }

        if (!function_exists('wp_generate_attachment_metadata')) {
            require_once ABSPATH . 'wp-admin/includes/image.php';
        }

        $name = self::filename($url, $item);
        if ($name === '') {
            return new \WP_Error('jkd_bad_filename', 'The media URL carries no usable filename.');
        }

        $isSvg = SvgSupport::isSvg($name);
        if ($isSvg && !SvgSupport::enabled()) {
            return new \WP_Error('jkd_svg_disabled', 'SVG import is turned off on this site.');
        }

        // download_url() goes through wp_safe_remote_get(), which refuses any host
        // resolving to a private or loopback address (the `http_request_host_is_external`
        // filter is the only way past it). Its own answer is "A valid URL was not
        // provided", which sends the reader looking for a malformed URL that is in
        // fact perfectly well formed - the host is the problem, not the URL.
        if (function_exists('wp_http_validate_url') && wp_http_validate_url($url) === false) {
            return new \WP_Error(
                'jkd_url_blocked',
                /* translators: %s: the file address. */
                sprintf(__('This site will not fetch %s - WordPress blocks requests to local addresses.', 'jkd-toolkit'), $url)
            );
        }

        // WordPress's own default is 300s per file: one dead host stalled a step
        // far past every PHP time limit, and the request died mid-item.
        $tmp = download_url($url, 60);

        if (is_wp_error($tmp)) {
            return $tmp;
        }

        $error = self::rejectUnusableDownload($tmp);
        if ($error !== null) {
            wp_delete_file($tmp);
            return $error;
        }

        // WordPress refuses SVG, and the pack's logo is usually one. Sanitize it,
        // let it through for this one call, and take the permission straight back.
        $size = ['width' => 0, 'height' => 0];
        if ($isSvg) {
            $processed = SvgSupport::process($tmp);
            if (is_wp_error($processed)) {
                wp_delete_file($tmp);
                return $processed;
            }
            $size = $processed;
            SvgSupport::allow();
        }

        $attachmentId = media_handle_sideload(
            ['name' => $name, 'tmp_name' => $tmp],
            0,
            null,
            self::postData($url, $item),
        );

        if ($isSvg) {
            SvgSupport::revoke();
        }

        if (is_wp_error($attachmentId)) {
            wp_delete_file($tmp);
            return $attachmentId;
        }

        if ($isSvg) {
            SvgSupport::storeDimensions((int) $attachmentId, $size);
        }

        return (int) $attachmentId;
    }

    /**
     * Reject a download that would be worse than no download at all.
     *
     * A 404 that returns an HTML error page still writes a file, and download_url()
     * reports success - so without this an "image" is happily sideloaded whose
     * contents are a stack trace.
     */
    private static function rejectUnusableDownload(string $tmp): ?\WP_Error
    {
        $size = (int) filesize($tmp);

        if ($size === 0) {
            return new \WP_Error('jkd_empty_download', 'The downloaded file was empty.');
        }

        $maxBytes = (int) apply_filters(
            'jkd-toolkit/demo_import/max_attachment_bytes',
            self::DEFAULT_MAX_BYTES
        );

        if ($maxBytes > 0 && $size > $maxBytes) {
            return new \WP_Error(
                'jkd_file_too_large',
                /* translators: 1: file size in bytes, 2: the limit in bytes. */
                sprintf(__('The file is %1$s bytes, over the %2$s byte import limit.', 'jkd-toolkit'), $size, $maxBytes)
            );
        }

        return null;
    }

    /**
     * The attachment fields the pack authored, so a captioned gallery does not
     * import blank with every image titled after its filename.
     *
     * @param  array<string,mixed> $item
     * @return array<string,string>
     */
    private static function postData(string $url, array $item): array
    {
        $postData = [];

        $uploadDate = self::uploadDate($url, $item);
        if ($uploadDate !== null) {
            $postData['post_date']     = $uploadDate;
            $postData['post_date_gmt'] = $uploadDate;
        }

        foreach (['title' => 'post_title', 'caption' => 'post_excerpt', 'description' => 'post_content'] as $from => $to) {
            $value = $item[$from] ?? null;
            if (is_string($value) && $value !== '') {
                $postData[$to] = $value;
            }
        }

        return $postData;
    }

    /**
     * The file's original year/month as a post date, so WordPress files it back
     * where the pack's URLs already point. Null when the source path carries no
     * date (an unstructured upload dir), in which case WordPress's default applies.
     */
    private static function uploadDate(string $url, array $item): ?string
    {
        // Prefer the exported `_wp_attached_file` (`2023/05/hero.jpg`) - it is the
        // authority. Fall back to the URL path, so a pack that predates that field
        // still lands its media in the right place.
        $file = $item['file'] ?? null;
        $path = is_string($file) && $file !== '' ? $file : (string) wp_parse_url($url, PHP_URL_PATH);

        if (!preg_match('#(?:^|/)(\d{4})/(\d{2})/[^/]+$#', $path, $m)) {
            return null;
        }

        $month = (int) $m[2];
        if ((int) $m[1] < 1970 || $month < 1 || $month > 12) {
            return null;
        }

        return sprintf('%04d-%02d-01 00:00:00', (int) $m[1], $month);
    }

    /**
     * The basename to sideload under.
     *
     * @param array<string,mixed> $item
     */
    private static function filename(string $url, array $item): string
    {
        $file = $item['file'] ?? null;
        if (is_string($file) && $file !== '') {
            return basename($file);
        }

        // wp_parse_url() returns null on a malformed URL; basename(null) is a
        // deprecation in PHP 8.1+ and yields ''.
        $path = wp_parse_url($url, PHP_URL_PATH);

        return is_string($path) ? basename($path) : '';
    }
}
