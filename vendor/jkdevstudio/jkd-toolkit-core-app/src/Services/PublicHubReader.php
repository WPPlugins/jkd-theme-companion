<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

/**
 * Shared base for the readers of PUBLIC (no-auth) Hub endpoints (announcements,
 * changelog, the demo / integration / studio catalogs, the MCP docs).
 *
 * Each of those readers used to re-implement the identical pattern: guard
 * wp_remote_get, GET the URL (short timeout, Accept JSON), treat is_wp_error or a
 * non-200 status as failure, json_decode, and on ANY error fall back to the last
 * good transient (never overwrite good data with an error). Centralizing it here
 * means the timeout, headers, status check, decode guard and cache-fallback rule
 * live in ONE place; the only per-reader difference is the URL and a normalizer.
 *
 * Base-safe by construction: a plain no-auth GET that carries only what the
 * caller puts in the URL (at most a public source_id), never the domain, a
 * purchase code, or user data - so it ships in the companion and the bundled theme.
 */
abstract class PublicHubReader
{
    /** Request timeout for every public Hub GET (seconds). */
    protected const HTTP_TIMEOUT = 5;

    /** After a failed fetch, how long the kept value is served before asking again. */
    private const RETRY_AFTER = 15 * MINUTE_IN_SECONDS;

    /** How long a value outlives its TTL, so a Hub outage serves the last good copy. */
    private const STALE_FOR = WEEK_IN_SECONDS;

    /**
     * Cached no-auth GET with last-good fallback.
     *
     * The transient holds `{value, fresh_until}` and lives STALE_FOR past its TTL.
     * A fresh value is returned as is (unless $force). Otherwise the URL is fetched,
     * normalized, cached and returned. On any transport/non-200/decode failure the
     * last good value is returned - or $default when there never was one - and
     * stored as fresh for RETRY_AFTER.
     *
     * Both halves of that failure rule matter. A plain TTL transient is already
     * gone when the fetch fails, so there was nothing left to fall back on. And
     * without the retry window a failure was never remembered: this runs on the
     * registry build of EVERY request, so a Hub that answered 404 or hung was asked
     * again on each page load, several times per load.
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
        $entry = get_transient($cacheKey);
        $known = is_array($entry) && array_key_exists('value', $entry) && isset($entry['fresh_until']);

        if (!$force && $known && (int) $entry['fresh_until'] > time()) {
            return $entry['value'];
        }

        $decoded = $this->fetchJson($url);
        if ($decoded === null) {
            $value = $known ? $entry['value'] : $default;
            $this->store($cacheKey, $value, self::RETRY_AFTER);
            return $value;
        }

        $value = $normalize($decoded);
        $this->store($cacheKey, $value, $ttl);
        return $value;
    }

    protected function store(string $cacheKey, mixed $value, int $freshFor): void
    {
        set_transient(
            $cacheKey,
            ['value' => $value, 'fresh_until' => time() + $freshFor],
            $freshFor + self::STALE_FOR,
        );
    }

    /**
     * Raw no-auth GET returning the decoded JSON array, or null on any
     * transport / non-200 / decode failure (so the caller falls back to cache).
     *
     * @return array<string, mixed>|null
     */
    protected function fetchJson(string $url): ?array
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
