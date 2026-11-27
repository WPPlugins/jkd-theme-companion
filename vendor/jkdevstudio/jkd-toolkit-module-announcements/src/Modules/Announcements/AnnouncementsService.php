<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Announcements;

use JkdToolkit\Services\PublicHubReader;
use JkdToolkit\Support\Hub;

/**
 * Reads the global "What's New" / Announcements feed served at the public
 * endpoint `https://hub.jkdevstudio.com/api/v1/news`.
 *
 * The feed is global (no source_id, no token). The transport + cache-fallback
 * (any transport/decoding failure returns the last cached items, never an
 * error, so an offline install degrades to an empty state) lives in
 * {@see PublicHubReader}; this only supplies the URL and the item normalizer.
 */
final class AnnouncementsService extends PublicHubReader
{
    private const ENDPOINT  = '/api/v1/news';
    private const TTL       = 86400; // 24h
    private const TRANSIENT = 'jkd_toolkit_announcements';

    /**
     * Cached items, newest-first. Fetches + warms the cache on a miss.
     *
     * @return list<array<string, mixed>>
     */
    public function items(): array
    {
        return $this->load(false);
    }

    /**
     * Force a live fetch, store it, and return the items. On failure the last
     * good cache is preserved and returned (empty list if there was none).
     *
     * @return list<array<string, mixed>>
     */
    public function refresh(): array
    {
        return $this->load(true);
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function load(bool $force): array
    {
        $items = $this->cachedGet(
            Hub::URL . self::ENDPOINT,
            self::TRANSIENT,
            self::TTL,
            static fn(array $decoded): array => self::normalize($decoded),
            [],
            $force,
        );

        // Cleaned on every read, cached copies included: the SPA renders `body`
        // as HTML and puts `url` in a link, so neither trusts the Hub alone.
        return array_map([self::class, 'clean'], is_array($items) ? $items : []);
    }

    /**
     * @param array<string, mixed> $item
     * @return array<string, mixed>
     */
    private static function clean(array $item): array
    {
        $url = isset($item['url']) ? esc_url_raw((string) $item['url'], ['http', 'https']) : '';

        return [
            'id'    => (int) ($item['id'] ?? 0),
            'date'  => sanitize_text_field((string) ($item['date'] ?? '')),
            'title' => sanitize_text_field((string) ($item['title'] ?? '')),
            'body'  => wp_kses_post((string) ($item['body'] ?? '')),
            'tag'   => isset($item['tag']) ? sanitize_text_field((string) $item['tag']) : null,
            'url'   => $url !== '' ? $url : null,
        ];
    }

    /**
     * @param array<string, mixed> $decoded
     * @return list<array<string, mixed>>
     */
    private static function normalize(array $decoded): array
    {
        $items = isset($decoded['items']) && is_array($decoded['items'])
            ? $decoded['items']
            : [];

        // Cleaned on read in load(), which covers cached copies too.
        return array_values(array_filter($items, 'is_array'));
    }
}
