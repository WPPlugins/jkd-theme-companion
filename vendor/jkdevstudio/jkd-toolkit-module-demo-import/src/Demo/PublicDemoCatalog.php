<?php

declare(strict_types=1);

namespace JkdToolkit\Demo;

use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Services\PublicHubReader;
use JkdToolkit\Services\ThumbnailCache;
use JkdToolkit\Services\UploadsPaths;
use JkdToolkit\Support\Hub;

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
 * Signed Hub thumbnail URLs are downloaded into uploads/<theme-slug>/demos by a
 * pass after the catalogue fetch ({@see IMAGES_HOOK} on WP-Cron, inline without
 * it), so the gallery serves its own (non-expiring) URLs.
 */
final class PublicDemoCatalog extends PublicHubReader
{
    private const ENDPOINT  = '/api/v1/customer/demo-data';
    private const TTL       = 21600; // 6h
    private const TRANSIENT = 'jkd_toolkit_public_demos';
    private const TYPES     = ['demos', 'pages'];
    private const ASSETS    = 'jkd_toolkit_public_demos_assets';
    /** Cron hook for the image pass that follows a catalogue fetch. */
    public const IMAGES_HOOK = 'jkd_toolkit_public_demo_images';

    private ?ThumbnailCache $thumbnails = null;

    private ?string $lastError = null;

    public function __construct(private readonly ConfigManager $config) {}

    /**
     * Free/public entries for a single content type.
     *
     * @return list<array<string, mixed>>
     */
    public function forType(string $type): array
    {
        $all = $this->all();
        // The listing never waits for images: whatever is still remote is
        // downloaded by a later pass (inline only without WP-Cron, since the
        // signed URLs expire).
        if ($this->hasPendingImages($all)) {
            if (defined('DISABLE_WP_CRON') && DISABLE_WP_CRON) {
                $this->cacheThumbnails();
                $all = $this->all();
            } elseif (function_exists('wp_schedule_single_event') && !wp_next_scheduled(self::IMAGES_HOOK)) {
                wp_schedule_single_event(time(), self::IMAGES_HOOK);
            }
        }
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
        return Hub::URL . self::ENDPOINT . '?source_id=' . rawurlencode($sourceId);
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
        $slug = self::slugOf($entry);

        // No download here - cacheThumbnails() fetches what is still remote.
        $pending   = [];
        $thumbnail = '';
        if (!empty($entry['image']) && is_string($entry['image'])) {
            $thumbnail = $this->thumbnails()->localOrRemote($slug !== '' ? $type . '-' . $slug : md5($entry['image']), $entry['image'], $pending);
        }

        $icon = '';
        // Only demos carry a tile; a page card has none beside its title.
        if ($type === 'demos' && !empty($entry['thumbnail']) && is_string($entry['thumbnail'])) {
            $icon = $this->thumbnails()->localOrRemote(($slug !== '' ? $type . '-' . $slug : md5($entry['thumbnail'])) . '-icon', $entry['thumbnail'], $pending);
            if ($slug !== '' && $this->thumbnails()->same($type . '-' . $slug . '-icon', $type . '-' . $slug)) {
                $icon = '';
            }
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
            'pending_images'   => $pending,
        ];
    }

    /** @param array<string, list<array<string, mixed>>> $all */
    private function hasPendingImages(array $all): bool
    {
        foreach ($all as $entries) {
            foreach ((array) $entries as $entry) {
                if (!empty($entry['pending_images'])) {
                    return true;
                }
            }
        }

        return false;
    }

    /**
     * Download the images the catalogue fetch left remote and point the cached
     * entries at the local copies, keeping the cache's own freshness window.
     */
    public function cacheThumbnails(): void
    {
        $cached = get_transient(self::TRANSIENT);
        if (!is_array($cached) || !is_array($cached['value'] ?? null) || !isset($cached['fresh_until'])) {
            return;
        }

        $all = $cached['value'];
        foreach ($all as $type => $entries) {
            foreach ((array) $entries as $i => $entry) {
                foreach ((array) ($entry['pending_images'] ?? []) as $key => $url) {
                    $local = $this->thumbnails()->fetch((string) $key, (string) $url);
                    if ($local === null) {
                        continue;
                    }
                    $all[$type][$i][str_ends_with((string) $key, '-icon') ? 'icon' : 'thumbnail'] = $local;
                    if ($this->thumbnails()->same($type . '-' . ($entry['slug'] ?? '') . '-icon', $type . '-' . ($entry['slug'] ?? ''))) {
                        $all[$type][$i]['icon'] = '';
                    }
                    unset($all[$type][$i]['pending_images'][$key]);
                }
            }
        }

        // Re-read before writing: a fetch that landed meanwhile wins.
        $latest = get_transient(self::TRANSIENT);
        if (is_array($latest) && ($latest['fresh_until'] ?? null) === $cached['fresh_until']) {
            $this->store(self::TRANSIENT, $all, max(1, (int) $cached['fresh_until'] - time()));
        }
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
            if (is_array($entry) && self::slugOf($entry) === $slug) {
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
     * The slug of a Hub demo-data entry. Hub names it `id`; `slug` is accepted for
     * an entry that already went through a mapper. Every reader derives it here,
     * so the catalogue, the free download and the Pro download agree on it.
     *
     * @param array<string, mixed> $entry
     */
    public static function slugOf(array $entry): string
    {
        return sanitize_key((string) ($entry['id'] ?? $entry['slug'] ?? ''));
    }

    /**
     * Download a free entry's pack to a temp file and return its path (consumed
     * by the base `jkd-toolkit/demo_import/resolve_pack` handler). Null on any
     * failure - {@see lastError()} then says why.
     */
    public function freshPackPath(string $type, string $slug): ?string
    {
        $this->lastError = null;

        $path = self::freePackPath((string) $this->config->get('source_id', ''), $type, $slug);

        // A pack is several MB, and setting a site up means import, roll back,
        // import again - so a copy is reused while it is still the file the Hub
        // serves. Checked against the live entry, not by age: a pack replaced on
        // the Hub must not keep installing the old file for half a day.
        if (\JkdToolkit\Demo\PackCache::isFresh($path)) {
            return $path;
        }
        $entry = $this->freshEntry($type, $slug);
        if (\JkdToolkit\Demo\PackCache::isCurrent($path, $entry)) {
            return $path;
        }
        if ($entry === null || !function_exists('wp_remote_get')) {
            // A stale copy still beats no import at all.
            $this->lastError = __('The demo server could not be reached, or it did not offer a download for this demo. Try again in a few minutes.', 'jkd-toolkit');
            return is_readable($path) ? $path : null;
        }

        // Validated BEFORE it is written: an error page saved as the pack would be
        // reused for a day and refused on every Install in that window.
        $body = \JkdToolkit\Demo\PackCache::download($entry['url'], $entry['sha256']);
        if (is_wp_error($body)) {
            $this->lastError = $body->get_error_message();
            return is_readable($path) ? $path : null;
        }

        if (!\JkdToolkit\Support\Filesystem::write($path, $body)) {
            $this->lastError = __('Could not save the demo file. Check that the server\'s temporary folder is writable.', 'jkd-toolkit');
            return null;
        }

        return $path;
    }

    /** Why the last {@see freshPackPath()} returned null, or null when it did not. */
    public function lastError(): ?string
    {
        return $this->lastError;
    }

    /**
     * The temp file a free pack is kept in. The temp dir is shared by every site
     * and theme on the server: keyed by slug alone, another theme's free `main`
     * demo was reused as this one's.
     */
    private static function freePackPath(string $sourceId, string $type, string $slug): string
    {
        $site = function_exists('get_current_blog_id') ? get_current_blog_id() : 0;

        return rtrim(get_temp_dir(), '/\\') . '/jkd-toolkit-demo-' . md5($sourceId . ':' . $site . ':' . $type . ':' . $slug) . '.json';
    }

    private function thumbnails(): ThumbnailCache
    {
        return $this->thumbnails ??= new ThumbnailCache(UploadsPaths::subdir('demos'), self::ASSETS, 'jpg');
    }

    /**
     * Drop the cached catalogue, its images and this site's free pack copies, so
     * the next read and the next Install fetch what the Hub serves now.
     */
    public function forget(): void
    {
        // Read before the delete: all() would fetch the catalogue again.
        $cached  = get_transient(self::TRANSIENT);
        $entries = is_array($cached) && is_array($cached['value'] ?? null) ? $cached['value'] : [];

        delete_transient(self::TRANSIENT);
        $this->thumbnails()->forgetAll();

        $sourceId = (string) $this->config->get('source_id', '');
        foreach ($entries as $type => $list) {
            foreach ((array) $list as $entry) {
                $path = self::freePackPath($sourceId, (string) $type, (string) ($entry['slug'] ?? ''));
                if (is_file($path)) {
                    wp_delete_file($path);
                }
            }
        }
    }
}
