<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Changelog;

use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Services\PublicHubReader;

/**
 * Reads the PUBLIC Hub changelog for the active product (theme + companion),
 * served at `https://hub.jkdevstudio.com/api/v1/releases/{sourceId}/changelog`.
 *
 * BASE-tier rule: the changelog is a read-only, public surface (no license, no
 * token), so it ships in JKD Theme Companion. The transport + cache-fallback
 * (the Hub is OPTIONAL - any transport/decoding failure returns the last cached
 * releases, never an error, so a Lite/offline install degrades to an empty
 * state) lives in {@see PublicHubReader}; this only supplies the URL and the
 * release normalizer.
 *
 * @see https://hub.jkdevstudio.com/api/v1 (jkd-hub-public-api)
 */
final class ChangelogService extends PublicHubReader
{
    private const TTL       = 43200; // 12h
    private const TRANSIENT = 'jkd_toolkit_changelog';

    public function __construct(private readonly ConfigManager $config) {}

    /**
     * Cached releases. Fetches + warms the cache on a miss.
     *
     * @return list<array<string, mixed>>
     */
    public function releases(): array
    {
        return $this->load(false);
    }

    /**
     * Force a live fetch, store it, and return the releases. On failure the last
     * good cache is preserved and returned (empty list if there was none).
     *
     * @return list<array<string, mixed>>
     */
    public function refresh(): array
    {
        return $this->load(true);
    }

    /** Drop the cached changelog (used by the runtime uninstall pass). */
    public function forget(): void
    {
        delete_transient(self::TRANSIENT);
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function load(bool $force): array
    {
        $sourceId = (string) $this->config->get('source_id');
        if ($sourceId === '') {
            return [];
        }

        return $this->cachedGet(
            ConfigManager::HUB_URL . '/api/v1/releases/' . rawurlencode($sourceId) . '/changelog',
            self::TRANSIENT,
            self::TTL,
            static fn(array $decoded): array => ChangelogModule::extractReleases($decoded),
            [],
            $force,
        );
    }
}
