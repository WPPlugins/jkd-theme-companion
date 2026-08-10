<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

use JkdToolkit\Config\ConfigManager;

/**
 * Base-safe reader for the Hub PUBLIC product catalog (demos + integrations).
 *
 * This is the ONE sanctioned base-tier Hub touchpoint. It is deliberately NOT
 * the Pro HubClient: it makes a no-auth GET that sends ONLY the product
 * `source_id` (a public, theme-declared id) - never the site domain, purchase
 * code, or any user data - so it is compliant with "no tracking without consent"
 * and safe to ship in the free theme / JKD Theme Companion. Pro authorized requests (the
 * `authorize` POST that sends the domain + purchase code, and the signed one-time
 * downloads) stay in the Pro Hub layer.
 *
 * The public catalog marks each entry: a `download_url` is present for FREE
 * packages (importable/installable for everyone) and ABSENT for Pro-gated ones
 * (the SPA shows them as locked). Responses are transient-cached; on a fetch
 * error the last good payload is kept (never overwrite good data with an error).
 */
final class PublicCatalogClient extends PublicHubReader
{
    private const TTL = 6 * HOUR_IN_SECONDS;
    private const CACHE_INTEGRATIONS = 'jkd_toolkit_public_catalog_integrations';
    private const CACHE_DEMOS        = 'jkd_toolkit_public_catalog_demos';
    private const ASSETS_INTEGRATIONS = 'jkd_toolkit_public_integrations_assets';

    private ?ThumbnailCache $integrationThumbs = null;

    public function __construct(private readonly ConfigManager $config) {}

    /**
     * Flat integrations catalog. Each entry: id, name, description?, free,
     * download_url? (free only), image?.
     *
     * @return list<array<string, mixed>>
     */
    public function integrations(bool $force = false): array
    {
        // Cache the signed Hub thumbnails locally as the catalogue is (re)built,
        // so the admin UI serves its own /uploads URLs instead of expiring remote
        // links. Runs only when the transient is rebuilt (not on every read).
        $body = $this->fetch(
            '/api/v1/integrations',
            self::CACHE_INTEGRATIONS,
            $force,
            fn(array $body): array => $this->cacheIntegrationImages($body),
        );
        $list = $body['integrations'] ?? [];
        return is_array($list) ? array_values(array_filter($list, 'is_array')) : [];
    }

    /**
     * Demo catalog grouped by type. Returns ['demos' => [...], 'pages' => [...]].
     *
     * @return array{demos:list<array<string,mixed>>,pages:list<array<string,mixed>>}
     */
    public function demos(bool $force = false): array
    {
        $body  = $this->fetch('/api/v1/customer/demo-data', self::CACHE_DEMOS, $force);
        $demos = is_array($body['demos'] ?? null) ? array_values(array_filter($body['demos'], 'is_array')) : [];
        $pages = is_array($body['pages'] ?? null) ? array_values(array_filter($body['pages'], 'is_array')) : [];
        return ['demos' => $demos, 'pages' => $pages];
    }

    /** Drop the cached catalogs + locally cached thumbnails so the next read re-syncs. */
    public function flush(): void
    {
        delete_transient(self::CACHE_INTEGRATIONS);
        delete_transient(self::CACHE_DEMOS);
        $this->integrationThumbnails()->forgetAll();
    }

    /**
     * Rewrite each integration's signed Hub `image` to a locally cached URL.
     * Best-effort: an entry keeps its remote URL when the download fails.
     *
     * @param  array<string, mixed> $body
     * @return array<string, mixed>
     */
    private function cacheIntegrationImages(array $body): array
    {
        if (!isset($body['integrations']) || !is_array($body['integrations'])) {
            return $body;
        }
        $cache = $this->integrationThumbnails();
        foreach ($body['integrations'] as $i => $entry) {
            if (!is_array($entry) || empty($entry['id'])
                || empty($entry['image']) || !is_string($entry['image'])) {
                continue;
            }
            $slug = sanitize_key((string) $entry['id']);
            if ($slug === '') {
                continue;
            }
            $local = $cache->fetch($slug, (string) $entry['image']);
            if ($local !== null) {
                $body['integrations'][$i]['image'] = $local;
            }
        }
        return $body;
    }

    private function integrationThumbnails(): ThumbnailCache
    {
        return $this->integrationThumbs ??= new ThumbnailCache(
            UploadsPaths::subdir('integrations'),
            self::ASSETS_INTEGRATIONS,
            'png',
        );
    }

    /**
     * @param  string $path Full Hub path - integrations sit at the v1 top level
     *                      (`/api/v1/integrations`), demo-data under `/customer/`.
     * @param  null|\Closure(array<string,mixed>):array<string,mixed> $rewrite
     * @return array<string, mixed>
     */
    private function fetch(string $path, string $cacheKey, bool $force, ?\Closure $rewrite = null): array
    {
        $sourceId = trim((string) $this->config->get('source_id', ''));
        if ($sourceId === '') {
            return [];
        }

        return $this->cachedGet(
            ConfigManager::HUB_URL . $path . '?source_id=' . rawurlencode($sourceId),
            $cacheKey,
            self::TTL,
            $rewrite ?? static fn(array $body): array => $body,
            [],
            $force,
        );
    }
}
