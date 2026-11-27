<?php

declare(strict_types=1);

namespace JkdToolkit\Demo;

/**
 * Downloading a demo/page pack, and whether a downloaded copy may be reused
 * instead of fetched again.
 *
 * Age alone is the wrong reuse test: a pack replaced on the Hub an hour after it
 * was cached kept installing the old file for the rest of the window. The
 * install already reads a fresh catalogue entry for its download link, so the
 * cached file is checked against that entry - its sha256 when the Hub sends one,
 * else its size. With neither, the copy is downloaded again.
 *
 * Every download path (the free catalogue, the Pro Hub layer, a public pack URL)
 * goes through {@see download()}, so each refuses the same things with the same
 * reason - and the reason reaches the user instead of "could not be downloaded".
 */
final class PackCache
{
    /** The ONLY pack schema the importer honours. */
    public const SCHEMA = 2;

    /**
     * How long a verified copy is reused with no Hub request at all. Reading a
     * fresh catalogue entry costs seconds, and setting a site up means opening
     * the Install modal again and again; once the window lapses the copy is
     * checked against the Hub again (and downloaded again if it changed).
     */
    public const REUSE_WINDOW = DAY_IN_SECONDS;

    /** Whether the copy was verified (or written) inside the reuse window. */
    public static function isFresh(string $path): bool
    {
        return is_readable($path) && (time() - (int) filemtime($path)) < self::REUSE_WINDOW;
    }

    /**
     * @param array{sha256?: string|null, size?: int|string|null}|null $entry Fresh catalogue entry, or null when the Hub could not be read.
     */
    public static function isCurrent(string $path, ?array $entry): bool
    {
        if (!is_readable($path)) {
            return false;
        }

        $sha = is_string($entry['sha256'] ?? null) ? strtolower((string) $entry['sha256']) : '';
        if ($sha !== '') {
            return self::renew($path, hash_equals($sha, (string) hash_file('sha256', $path)));
        }

        // shortcut: a replacement of exactly the same byte size is not caught; the
        // Hub sending sha256 per entry closes it (the check above already reads it).
        $size = $entry['size'] ?? null;
        if (is_numeric($size) && (int) $size > 0) {
            return self::renew($path, (int) filesize($path) === (int) $size);
        }

        return false;
    }

    /**
     * Fetch a pack and return its body, or a WP_Error whose message says why not
     * in words the person importing can act on.
     *
     * The status code is checked: a 403 page or a 502 gateway page used to be
     * decoded as a pack and refused as "not a valid pack", which sent the reader
     * after the file when the server had simply said no.
     */
    public static function download(string $url, ?string $sha256 = null, int $timeout = 60): string|\WP_Error
    {
        if ($url === '') {
            return new \WP_Error('jkd_pack_no_url', __('The demo server did not offer a download for this demo.', 'jkd-toolkit'));
        }

        $response = wp_remote_get($url, ['timeout' => $timeout]);
        if (is_wp_error($response)) {
            return new \WP_Error('jkd_pack_unreachable', sprintf(
                /* translators: %s: the network error, e.g. a timeout or an SSL problem. */
                __('The demo file could not be downloaded: %s', 'jkd-toolkit'),
                $response->get_error_message(),
            ));
        }

        $code = (int) wp_remote_retrieve_response_code($response);
        if ($code === 401 || $code === 403) {
            return new \WP_Error('jkd_pack_refused', sprintf(
                /* translators: %d: HTTP status code. */
                __('The demo server refused the download (error %d). The link may have expired. Try again.', 'jkd-toolkit'),
                $code,
            ));
        }
        if ($code !== 200) {
            return new \WP_Error('jkd_pack_http', sprintf(
                /* translators: %d: HTTP status code. */
                __('The demo server answered with an error (%d). Try again in a few minutes.', 'jkd-toolkit'),
                $code,
            ));
        }

        $body = (string) wp_remote_retrieve_body($response);
        if ($sha256 !== null && $sha256 !== '' && !hash_equals(strtolower($sha256), hash('sha256', $body))) {
            return new \WP_Error('jkd_pack_checksum', __('The demo file arrived damaged. Try again.', 'jkd-toolkit'));
        }

        $data    = json_decode($body, true);
        $problem = is_array($data) ? self::problem($data) : __('This file is not a demo pack.', 'jkd-toolkit');

        return $problem === null ? $body : new \WP_Error('jkd_pack_invalid', $problem);
    }

    /**
     * Why a decoded file is not a pack the importer can honour, or null when it is.
     *
     * Schema 2 is a hard break: `content[].terms` became term IDS into a top-level
     * `terms[]` block, and without those ids `id_map.terms` cannot be filled - so
     * an older pack is refused loudly rather than half-imported.
     *
     * @param array<mixed> $data
     */
    public static function problem(array $data): ?string
    {
        if (($data['generator'] ?? '') !== 'jkd-toolkit') {
            return __('This file is not a demo pack.', 'jkd-toolkit');
        }
        if ((int) ($data['schema'] ?? 0) !== self::SCHEMA) {
            return __('This demo pack uses a format this version cannot read. Update the plugin, then try again.', 'jkd-toolkit');
        }

        return null;
    }

    /**
     * Keep a pack folder out of public reach: an empty index.php stops the
     * listing, the .htaccess refuses direct downloads on Apache. Written once.
     */
    public static function protectDir(string $dir): void
    {
        $dir = rtrim($dir, '/\\');
        $files = [
            'index.php' => "<?php\n// Silence is golden.\n",
            '.htaccess' => "<IfModule mod_authz_core.c>\nRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\n",
        ];
        foreach ($files as $name => $contents) {
            if (!file_exists($dir . '/' . $name)) {
                \JkdToolkit\Support\Filesystem::write($dir . '/' . $name, $contents);
            }
        }
    }

    /** A copy the Hub just confirmed starts a new reuse window. */
    private static function renew(string $path, bool $current): bool
    {
        if ($current) {
            @touch($path);
        }
        return $current;
    }
}
