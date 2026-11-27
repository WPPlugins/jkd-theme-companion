<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Support\Hub;

/**
 * Base-safe reader for the Hub PUBLIC integrations catalog. (The free demo
 * catalogue has its own reader, {@see \JkdToolkit\Demo\PublicDemoCatalog}.)
 *
 * It is deliberately NOT the Pro HubClient: it makes a no-auth GET that sends
 * ONLY the product `source_id` (a public, theme-declared id) - never the site
 * domain, purchase code, or any user data - so it is compliant with "no tracking
 * without consent" and safe to ship in the JKD Theme Companion and the bundled
 * theme. Pro authorized requests (the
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
        $list = $this->integrationsBody($force)['integrations'] ?? [];
        return is_array($list) ? array_values(array_filter($list, 'is_array')) : [];
    }

    /**
     * Whether the Hub has answered for this product at least once. An empty list
     * is an answer (no integration is linked to it); a Hub that was never reached
     * is not, and must not read as "nothing is linked".
     */
    public function integrationsKnown(): bool
    {
        return is_array($this->integrationsBody(false)['integrations'] ?? null);
    }

    /** @return array<string, mixed> */
    private function integrationsBody(bool $force): array
    {
        // Cache the signed Hub thumbnails locally as the catalogue is (re)built,
        // so the admin UI serves its own /uploads URLs instead of expiring remote
        // links. Runs only when the transient is rebuilt (not on every read).
        return $this->fetch(
            '/api/v1/integrations',
            self::CACHE_INTEGRATIONS,
            $force,
            fn(array $body): array => $this->cacheIntegrationImages($body),
        );
    }

    /** Drop the cached catalog + locally cached thumbnails so the next read re-syncs. */
    public function flush(): void
    {
        delete_transient(self::CACHE_INTEGRATIONS);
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
     * @param  string $path Full Hub path, e.g. `/api/v1/integrations`.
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
            Hub::URL . $path . '?source_id=' . rawurlencode($sourceId),
            $cacheKey,
            self::TTL,
            $rewrite ?? static fn(array $body): array => $body,
            [],
            $force,
        );
    }
}
