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

        $headers = [];
        if (!empty($current['etag']) && is_file($dest)) {
            $headers['If-None-Match'] = (string) $current['etag'];
        }

        $response = wp_remote_get($url, ['timeout' => 30, 'headers' => $headers]);
        if (is_wp_error($response)) {
            return is_file($dest) ? $publicUrl : null;
        }

        $code = wp_remote_retrieve_response_code($response);
        if ($code === 304 && is_file($dest)) {
            return $publicUrl;
        }
        if ($code !== 200) {
            return is_file($dest) ? $publicUrl : null;
        }

        $body = wp_remote_retrieve_body($response);
        if ($body === '') {
            return is_file($dest) ? $publicUrl : null;
        }

        $hash = hash('sha256', $body);
        $etag = trim((string) wp_remote_retrieve_header($response, 'etag'));

        $real = self::sniff($body);
        if ($real !== null && $real !== $ext) {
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

    /**
     * Stable extension for a slug: the stored one wins (so the filename never
     * churns), then the URL path, then the default.
     *
     * @param array<string, mixed> $current
     */
    /** The image type the bytes actually are, or null when unrecognised. */
    private static function sniff(string $bytes): ?string
    {
        return match (true) {
            str_starts_with($bytes, "\x89PNG")                                  => 'png',
            str_starts_with($bytes, "\xFF\xD8\xFF")                            => 'jpg',
            str_starts_with($bytes, 'GIF8')                                     => 'gif',
            str_starts_with($bytes, 'RIFF') && substr($bytes, 8, 4) === 'WEBP'  => 'webp',
            preg_match('/^\s*(<\?xml[^>]*>\s*)?(<!--.*?-->\s*)*<svg[\s>]/is', substr($bytes, 0, 1024)) === 1 => 'svg',
            default                                                             => null,
        };
    }

    private function ext(array $current, string $url): string
    {
        if (!empty($current['ext']) && is_string($current['ext'])) {
            return $current['ext'];
        }
        $ext = pathinfo((string) (wp_parse_url($url, PHP_URL_PATH) ?: ''), PATHINFO_EXTENSION);
        return preg_match('/^[a-z0-9]{2,5}$/i', (string) $ext) ? strtolower((string) $ext) : $this->defaultExt;
    }
}
