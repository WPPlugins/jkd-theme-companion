<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

/**
 * Shared base for the base-tier readers of PUBLIC (no-auth) Hub endpoints
 * (announcements, changelog, demo/integration catalogs).
 *
 * Each of those readers used to re-implement the identical pattern: guard
 * wp_remote_get, GET the URL (8s timeout, Accept JSON), treat is_wp_error or a
 * non-200 status as failure, json_decode, and on ANY error fall back to the last
 * good transient (never overwrite good data with an error). Centralizing it here
 * means the timeout, headers, status check, decode guard and cache-fallback rule
 * live in ONE place; the only per-reader difference is the URL and a normalizer.
 *
 * Base-safe by construction: a plain no-auth GET that carries only what the
 * caller puts in the URL (at most a public source_id), never the domain, a
 * purchase code, or user data - so it ships in the free theme / companion.
 */
abstract class PublicHubReader
{
    /** Request timeout for every public Hub GET (seconds). */
    protected const HTTP_TIMEOUT = 8;

    /**
     * Cached no-auth GET with last-good fallback.
     *
     * Reads the transient first (unless $force), otherwise fetches the URL,
     * normalizes the decoded body, caches it, and returns it. On any
     * transport/non-200/decode failure the last cached value is returned, or
     * $default when there is no cache.
     *
     * @param string                              $url       Fully-built absolute Hub URL.
     * @param string                              $cacheKey  Transient key.
     * @param int                                 $ttl       Cache lifetime in seconds.
     * @param callable(array<string,mixed>):mixed $normalize Shapes the decoded body into the cached value.
     * @param mixed                               $default   Returned when there is neither a fresh fetch nor a cache.
     * @param bool                                $force     Skip the warm-cache short-circuit and re-fetch.
     * @return mixed
     */
    protected function cachedGet(
        string $url,
        string $cacheKey,
        int $ttl,
        callable $normalize,
        mixed $default = [],
        bool $force = false,
    ): mixed {
        if (!$force) {
            $cached = get_transient($cacheKey);
            if ($cached !== false) {
                return $cached;
            }
        }

        $decoded = $this->fetchJson($url);
        if ($decoded === null) {
            $cached = get_transient($cacheKey);
            return $cached !== false ? $cached : $default;
        }

        $value = $normalize($decoded);
        set_transient($cacheKey, $value, $ttl);
        return $value;
    }

    /**
     * Raw no-auth GET returning the decoded JSON array, or null on any
     * transport / non-200 / decode failure (so the caller falls back to cache).
     *
     * @return array<string, mixed>|null
     */
    private function fetchJson(string $url): ?array
    {
        if (!function_exists('wp_remote_get')) {
            return null;
        }

        $response = wp_remote_get($url, [
            'timeout' => static::HTTP_TIMEOUT,
            'headers' => ['Accept' => 'application/json'],
        ]);

        if (is_wp_error($response) || (int) wp_remote_retrieve_response_code($response) !== 200) {
            return null;
        }

        $decoded = json_decode((string) wp_remote_retrieve_body($response), true);
        return is_array($decoded) ? $decoded : null;
    }
}
