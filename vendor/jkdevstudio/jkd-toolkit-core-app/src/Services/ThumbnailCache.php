<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

/**
 * Freshness-aware local cache for signed Hub thumbnail URLs.
 *
 * Signed Hub `image` URLs rotate on every catalogue sync, so a naive cache
 * would re-download identical bytes each time. This cache keeps the local file
 * stable and only rewrites it when the remote content actually changed:
 *
 *   - sends `If-None-Match` with the stored ETag - a 304 skips the body
 *     transfer entirely and reuses the local file;
 *   - falls back to a sha256 of the downloaded body - identical bytes skip the
 *     disk write.
 *
 * The file path is stable, so the returned URL carries `?v=<hash>`: without it a
 * browser that saw the old thumbnail kept showing it after the file changed.
 *
 * Best-effort: returns null on any failure (or in a non-WP context) so callers
 * fall back to the short-lived remote URL. Validators live in one wp_option
 * keyed by slug.
 */
final class ThumbnailCache
{
    /**
     * @param string $subdir    uploads sub-directory (e.g. '<theme-slug>/integrations')
     * @param string $optionKey wp_option holding the per-slug ETag/hash/ext map
     * @param string $defaultExt extension when none can be derived ('png'|'jpg')
     */
    public function __construct(
        private readonly string $subdir,
        private readonly string $optionKey,
        private readonly string $defaultExt = 'png',
    ) {}

    /**
     * Cache the signed image for $slug, reusing the local copy when unchanged.
     * Returns the local public URL, or null on failure / non-WP context.
     */
    public function fetch(string $slug, string $url): ?string
    {
        foreach (['wp_upload_dir', 'trailingslashit', 'wp_mkdir_p', 'is_wp_error', 'wp_remote_get'] as $fn) {
            if (!function_exists($fn)) {
                return null;
            }
        }

        $uploads = wp_upload_dir();
        if (!empty($uploads['error'])) {
            return null;
        }

        $validators = $this->validators();
        $current    = is_array($validators[$slug] ?? null) ? $validators[$slug] : [];
        $ext        = $this->ext($current, $url);

        $dir      = trailingslashit($uploads['basedir']) . $this->subdir;
        $filename = $slug . '.' . $ext;
        $dest     = trailingslashit($dir) . $filename;
        $baseUrl   = trailingslashit($uploads['baseurl']) . $this->subdir . '/' . $filename;
        $publicUrl = self::versioned($baseUrl, (string) ($current['hash'] ?? ''));

        // A file cached under the wrong extension (Hub's signed URLs carry none,
        // so an SVG tile landed as .jpg) is served with the wrong type and never
        // draws. Forget it: it is fetched again and named from its bytes.
        if (!empty($current['ext']) && is_file($dest)) {
            $real = self::sniff((string) \JkdToolkit\Support\Filesystem::read($dest));
            if ($real !== null && $real !== $current['ext']) {
                wp_delete_file($dest);
                $current = [];
            }
        }

        // A URL that just failed is not asked again for an hour. The catalogue
        // passes keep a failed image pending, and without WP-Cron they run inline
        // on every admin request - one dead logo made every page wait on it.
        $failKey = 'jkd_toolkit_thumb_fail_' . md5($this->optionKey . '|' . $slug);
        if (!is_file($dest) && get_transient($failKey) !== false) {
            return null;
        }

        $headers = [];
        if (!empty($current['etag']) && is_file($dest)) {
            $headers['If-None-Match'] = (string) $current['etag'];
        }

        $failed = static function () use ($dest, $publicUrl, $failKey): ?string {
            if (is_file($dest)) {
                return $publicUrl;
            }
            set_transient($failKey, 1, HOUR_IN_SECONDS);
            return null;
        };

        $response = wp_remote_get($url, ['timeout' => 30, 'headers' => $headers]);
        if (is_wp_error($response)) {
            return $failed();
        }

        $code = wp_remote_retrieve_response_code($response);
        if ($code === 304 && is_file($dest)) {
            // Unchanged upstream, but an SVG cached raw by an older version is
            // cleaned in place once.
            if (($current['ext'] ?? '') === 'svg') {
                $raw   = (string) \JkdToolkit\Support\Filesystem::read($dest);
                $clean = \JkdToolkit\Support\SvgSanitizer::clean($raw);
                if ($clean === null) {
                    wp_delete_file($dest);
                    return $failed();
                }
                if ($clean !== $raw && \JkdToolkit\Support\Filesystem::write($dest, $clean)) {
                    $hash = hash('sha256', $clean);
                    $this->store($slug, (string) ($current['etag'] ?? ''), $hash, 'svg');
                    return self::versioned($baseUrl, $hash);
                }
            }
            return $publicUrl;
        }
        if ($code !== 200) {
            return $failed();
        }

        $body = wp_remote_retrieve_body($response);
        if ($body === '') {
            return $failed();
        }

        $etag = trim((string) wp_remote_retrieve_header($response, 'etag'));

        // Only image bytes are written, named by what they are: a response that is
        // not an image never lands in uploads under the URL's own extension.
        $real = self::sniff($body);
        if ($real === null) {
            return $failed();
        }
        // An SVG is a script host served from the site's own origin: only its
        // sanitized form is written, and one that cannot be sanitized is not cached.
        if ($real === 'svg') {
            $body = \JkdToolkit\Support\SvgSanitizer::clean($body);
            if ($body === null) {
                return $failed();
            }
        }
        // Hashed after sanitizing, so an SVG cached raw by an older version no
        // longer matches and is written again in its clean form.
        $hash = hash('sha256', $body);
        if ($real !== $ext) {
            $ext      = $real;
            $filename = $slug . '.' . $ext;
            $dest     = trailingslashit($dir) . $filename;
            $baseUrl  = trailingslashit($uploads['baseurl']) . $this->subdir . '/' . $filename;
        }

        $freshUrl = self::versioned($baseUrl, $hash);

        // Identical bytes - refresh the validators but skip the disk write.
        if (is_file($dest) && ($current['hash'] ?? '') === $hash) {
            $this->store($slug, $etag, $hash, $ext);
            return $freshUrl;
        }

        if (!wp_mkdir_p($dir)) {
            return null;
        }
        if (!\JkdToolkit\Support\Filesystem::write($dest, $body)) {
            return null;
        }

        $this->store($slug, $etag, $hash, $ext);
        return $freshUrl;
    }

    /**
     * The local URL of a file already cached for $slug, or null. No network: the
     * catalogue sync uses it to list entries at once and leave downloads to a
     * later pass.
     */
    public function cached(string $slug): ?string
    {
        if (!function_exists('wp_upload_dir') || !function_exists('trailingslashit')) {
            return null;
        }
        $current = $this->validators()[$slug] ?? null;
        if (!is_array($current) || empty($current['ext'])) {
            return null;
        }
        $uploads = wp_upload_dir();
        if (!empty($uploads['error'])) {
            return null;
        }
        $filename = $slug . '.' . $current['ext'];
        if (!is_file(trailingslashit($uploads['basedir']) . $this->subdir . '/' . $filename)) {
            return null;
        }

        return self::versioned(trailingslashit($uploads['baseurl']) . $this->subdir . '/' . $filename, (string) ($current['hash'] ?? ''));
    }

    /**
     * The URL to list now: the local copy when there is one, else $url, recorded
     * in $pending (key => remote URL) for a later fetch(). No network.
     *
     * @param array<string,string> $pending
     */
    public function localOrRemote(string $slug, string $url, array &$pending): string
    {
        $local = $this->cached($slug);
        if ($local !== null) {
            return $local;
        }
        $pending[$slug] = $url;

        return $url;
    }

    private static function versioned(string $url, string $hash): string
    {
        return $hash === '' ? $url : $url . '?v=' . substr($hash, 0, 12);
    }

    /**
     * Delete every cached file this store knows about + the validator option.
     */
    public function forgetAll(): void
    {
        if (!function_exists('wp_upload_dir') || !function_exists('trailingslashit')) {
            delete_option($this->optionKey);
            return;
        }

        $uploads = wp_upload_dir();
        if (empty($uploads['error'])) {
            $dir = trailingslashit($uploads['basedir']) . $this->subdir . '/';
            foreach ($this->validators() as $slug => $meta) {
                $ext  = is_array($meta) && !empty($meta['ext']) ? (string) $meta['ext'] : $this->defaultExt;
                $file = $dir . $slug . '.' . $ext;
                if (is_file($file) && function_exists('wp_delete_file')) {
                    wp_delete_file($file);
                }
            }
        }

        delete_option($this->optionKey);
    }

    /**
     * Whether two cached keys hold the same bytes. Hub answers a missing small
     * tile with the full preview, so a tile identical to its preview is no tile.
     */
    public function same(string $a, string $b): bool
    {
        $validators = $this->validators();
        $hashA      = (string) ($validators[$a]['hash'] ?? '');

        return $hashA !== '' && $hashA === (string) ($validators[$b]['hash'] ?? '');
    }

    /**
     * @return array<string, array<string, mixed>>
     */
    private function validators(): array
    {
        $stored = get_option($this->optionKey, []);
        return is_array($stored) ? $stored : [];
    }

    private function store(string $slug, string $etag, string $hash, string $ext): void
    {
        $validators        = $this->validators();
        $validators[$slug] = ['etag' => $etag, 'hash' => $hash, 'ext' => $ext];
        update_option($this->optionKey, $validators, false);
    }

    /** The image type the bytes actually are, or null when unrecognised. */
    private static function sniff(string $bytes): ?string
    {
        return match (true) {
            str_starts_with($bytes, "\x89PNG")                                  => 'png',
            str_starts_with($bytes, "\xFF\xD8\xFF")                            => 'jpg',
            str_starts_with($bytes, 'GIF8')                                     => 'gif',
            str_starts_with($bytes, 'RIFF') && substr($bytes, 8, 4) === 'WEBP'  => 'webp',
            substr($bytes, 4, 8) === 'ftypavif'                                 => 'avif',
            preg_match('/^(?:\xEF\xBB\xBF)?\s*(<\?xml[^>]*>\s*)?(<!--.*?-->\s*)*(<!DOCTYPE\s+svg\b[^>]*>\s*)?(<!--.*?-->\s*)*<svg[\s>]/is', substr($bytes, 0, 1024)) === 1 => 'svg',
            default                                                             => null,
        };
    }

    /**
     * Stable extension for a slug: the stored one wins (so the filename never
     * churns), then the URL path, then the default.
     *
     * @param array<string, mixed> $current
     */
    private function ext(array $current, string $url): string
    {
        if (!empty($current['ext']) && is_string($current['ext'])) {
            return $current['ext'];
        }
        $ext = pathinfo((string) (wp_parse_url($url, PHP_URL_PATH) ?: ''), PATHINFO_EXTENSION);
        return preg_match('/^[a-z0-9]{2,5}$/i', (string) $ext) ? strtolower((string) $ext) : $this->defaultExt;
    }
}
