<?php

declare(strict_types=1);

namespace JkdToolkit\Demo;

use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Services\PublicHubReader;
use JkdToolkit\Services\ThumbnailCache;
use JkdToolkit\Services\UploadsPaths;

/**
 * Public (no-auth) demo catalogue preview.
 *
 * Reads the Hub customer demo-data endpoint WITHOUT a license token:
 *
 *   GET /api/v1/customer/demo-data?source_id={id}
 *
 * which returns the SAME catalogue every licensed customer sees, but with a
 * `download_url` only on entries flagged `free` (premium entries are listed as
 * previews with no download). So the gallery shows every demo to everyone; free
 * demos are installable with no license, premium ones are locked until the Pro
 * authorized layer (module-demo-import-hub) overlays a signed download.
 *
 * `source_id` is REQUIRED by the endpoint when no token is sent; without it an
 * empty list is returned. A failed fetch keeps the last good catalogue (or an
 * empty one) through {@see PublicHubReader} - the Hub is optional.
 *
 * Signed Hub thumbnail URLs are downloaded into uploads/<theme-slug>/demos as the
 * catalogue is cached, so the gallery serves its own (non-expiring) URLs.
 */
final class PublicDemoCatalog extends PublicHubReader
{
    private const ENDPOINT  = '/api/v1/customer/demo-data';
    private const TTL       = 21600; // 6h
    private const TRANSIENT = 'jkd_toolkit_public_demos';
    private const TYPES     = ['demos', 'pages'];
    private const ASSETS    = 'jkd_toolkit_public_demos_assets';

    private ?ThumbnailCache $thumbnails = null;

    public function __construct(private readonly ConfigManager $config) {}

    /**
     * Free/public entries for a single content type.
     *
     * @return list<array<string, mixed>>
     */
    public function forType(string $type): array
    {
        $all = $this->all();
        $entries = $all[$type] ?? [];
        return is_array($entries) ? array_values($entries) : [];
    }

    /** @return array<string, list<array<string, mixed>>> */
    private function all(): array
    {
        $empty    = array_fill_keys(self::TYPES, []);
        $sourceId = (string) $this->config->get('source_id', '');
        if ($sourceId === '') {
            return $empty;
        }

        return $this->cachedGet(
            $this->endpointUrl($sourceId),
            self::TRANSIENT,
            self::TTL,
            fn(array $decoded): array => $this->mapCatalogue($decoded),
            $empty,
        );
    }

    private function endpointUrl(string $sourceId): string
    {
        return ConfigManager::HUB_URL . self::ENDPOINT . '?source_id=' . rawurlencode($sourceId);
    }

    /**
     * @param  array<string, mixed> $decoded
     * @return array<string, list<array<string, mixed>>>
     */
    private function mapCatalogue(array $decoded): array
    {
        $out = array_fill_keys(self::TYPES, []);
        foreach (self::TYPES as $type) {
            $list = isset($decoded[$type]) && is_array($decoded[$type]) ? $decoded[$type] : [];
            $mapped = [];
            foreach ($list as $entry) {
                if (is_array($entry)) {
                    $mapped[] = $this->mapEntry($entry, $type);
                }
            }
            $out[$type] = $mapped;
        }

        return $out;
    }

    /**
     * Map one Hub demo-data entry into the base catalogue shape (the keys
     * DemoImportService::normalizeCatalogEntry() reads). The Hub entry uses
     * `id` for the slug, `image` for the thumbnail and `download_url` for the
     * pack (present only on `free` entries here - premium previews carry none,
     * so they list with no install URL until the Pro layer overlays one).
     *
     * @param  array<string, mixed> $entry
     * @return array<string, mixed>
     */
    private function mapEntry(array $entry, string $type): array
    {
        $slug = sanitize_key((string) ($entry['slug'] ?? $entry['id'] ?? ''));

        $thumbnail = '';
        if (!empty($entry['image']) && is_string($entry['image'])) {
            $local     = $this->thumbnails()->fetch($slug !== '' ? $type . '-' . $slug : md5($entry['image']), $entry['image']);
            $thumbnail = $local ?? (string) $entry['image'];
        }

        $icon = '';
        if (!empty($entry['thumbnail']) && is_string($entry['thumbnail'])) {
            $local = $this->thumbnails()->fetch(($slug !== '' ? $type . '-' . $slug : md5($entry['thumbnail'])) . '-icon', $entry['thumbnail']);
            $icon  = $local ?? (string) $entry['thumbnail'];
        }

        $plugins = [];
        foreach ((array) ($entry['required_plugins'] ?? []) as $rp) {
            if (is_array($rp) && !empty($rp['slug'])) {
                $plugins[] = [
                    'slug'      => sanitize_key((string) $rp['slug']),
                    'name'      => (string) ($rp['name'] ?? $rp['slug']),
                    'thumbnail' => (string) ($rp['thumbnail'] ?? ''),
                ];
            }
        }

        // The catalogue download_url is single-use + ~1h, so it is NOT cached as a
        // stable `url` (that would be stale by install time). Free entries are
        // installable: their pack is fetched FRESH at install via a base
        // resolve_pack handler (no license). Premium entries carry no download
        // here, so they are preview-only until the Pro authorized layer overlays a
        // signed download.
        $free = !empty($entry['free']);

        return [
            'slug'             => $slug,
            'name'             => (string) ($entry['name'] ?? $slug),
            'subtitle'         => (string) ($entry['subtitle'] ?? ''),
            'category'         => (string) ($entry['category'] ?? ''),
            'thumbnail'        => $thumbnail,
            'icon'             => $icon,
            'url'              => '',
            'preview_url'      => (string) ($entry['preview_url'] ?? ''),
            'required_plugins' => $plugins,
            // Consumed by DemoImportService::normalizeCatalogEntry (gallery) and
            // the base resolve_pack handler (install).
            'free'             => $free,
            // Hub's own answer wins: a free demo with no package yet is not
            // installable, and `pending` must reach the card as "coming soon" -
            // dropped here, it read as a Pro padlock even on a licensed site.
            'installable'      => array_key_exists('installable', $entry) ? (bool) $entry['installable'] : $free,
            'lock_reason'      => (string) ($entry['lock_reason'] ?? ''),
        ];
    }

    /**
     * The live catalogue entry for a free pack - its FRESH single-use
     * download_url (the cached catalogue's would be expired) plus what the Hub
     * says about the file, to tell whether a cached copy is still current. Null
     * for a premium / unknown entry or any failure.
     *
     * @return array{url: string, sha256: string|null, size: int|null}|null
     */
    private function freshEntry(string $type, string $slug): ?array
    {
        $sourceId = (string) $this->config->get('source_id', '');
        if ($sourceId === '') {
            return null;
        }

        $decoded = $this->fetchJson($this->endpointUrl($sourceId));
        $list    = is_array($decoded) && isset($decoded[$type]) && is_array($decoded[$type]) ? $decoded[$type] : [];
        foreach ($list as $entry) {
            if (is_array($entry) && sanitize_key((string) ($entry['id'] ?? '')) === $slug) {
                $url = $entry['download_url'] ?? '';
                if (!is_string($url) || $url === '') {
                    return null;
                }

                return [
                    'url'    => $url,
                    'sha256' => is_string($entry['sha256'] ?? null) && $entry['sha256'] !== '' ? strtolower($entry['sha256']) : null,
                    'size'   => isset($entry['size']) && is_numeric($entry['size']) ? (int) $entry['size'] : null,
                ];
            }
        }

        return null;
    }

    /**
     * Download a free entry's pack to a temp file and return its path (consumed
     * by the base `jkd-toolkit/demo_import/resolve_pack` handler). Null on any
     * failure - the importer then reports the pack as unavailable.
     */
    public function freshPackPath(string $type, string $slug): ?string
    {
        $path = rtrim(get_temp_dir(), '/\\') . '/jkd-toolkit-demo-' . md5($type . ':' . $slug) . '.json';

        // A pack is several MB, and setting a site up means import, roll back,
        // import again - so a copy is reused while it is still the file the Hub
        // serves. Checked against the live entry, not by age: a pack replaced on
        // the Hub must not keep installing the old file for half a day.
        $entry = $this->freshEntry($type, $slug);
        if (\JkdToolkit\Demo\PackCache::isCurrent($path, $entry)) {
            return $path;
        }
        if ($entry === null || !function_exists('wp_remote_get')) {
            // A stale copy still beats no import at all.
            return is_readable($path) ? $path : null;
        }
        $url = $entry['url'];

        $response = wp_remote_get($url, ['timeout' => 30]);
        if (is_wp_error($response) || (int) wp_remote_retrieve_response_code($response) !== 200) {
            return is_readable($path) ? $path : null;
        }
        $body = (string) wp_remote_retrieve_body($response);
        if ($body === '') {
            return is_readable($path) ? $path : null;
        }

        return \JkdToolkit\Support\Filesystem::write($path, $body) ? $path : null;
    }

    private function thumbnails(): ThumbnailCache
    {
        return $this->thumbnails ??= new ThumbnailCache(UploadsPaths::subdir('demos'), self::ASSETS, 'jpg');
    }

    public function forget(): void
    {
        delete_transient(self::TRANSIENT);
        $this->thumbnails()->forgetAll();
    }
}
