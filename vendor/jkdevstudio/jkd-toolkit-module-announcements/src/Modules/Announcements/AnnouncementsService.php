<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Announcements;

use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Services\PublicHubReader;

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
        return $this->cachedGet(
            ConfigManager::HUB_URL . self::ENDPOINT,
            self::TRANSIENT,
            self::TTL,
            static fn(array $decoded): array => self::normalize($decoded),
            [],
            $force,
        );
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

        return array_values(array_filter(array_map(
            static fn($item): ?array => is_array($item) ? [
                'id'    => isset($item['id']) ? (int) $item['id'] : 0,
                'date'  => (string) ($item['date'] ?? ''),
                'title' => (string) ($item['title'] ?? ''),
                'body'  => (string) ($item['body'] ?? ''),
                'tag'   => isset($item['tag']) ? (string) $item['tag'] : null,
                'url'   => isset($item['url']) ? (string) $item['url'] : null,
            ] : null,
            $items,
        )));
    }

    /** Drop the cached feed (used by the runtime uninstall pass). */
    public function forget(): void
    {
        delete_transient(self::TRANSIENT);
    }
}
