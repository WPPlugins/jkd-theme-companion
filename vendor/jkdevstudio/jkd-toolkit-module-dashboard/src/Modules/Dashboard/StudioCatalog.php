<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Dashboard;

use JkdToolkit\Config\ConfigManager;
use JkdToolkit\License;
use JkdToolkit\Services\PublicHubReader;
use JkdToolkit\Services\ThumbnailCache;
use JkdToolkit\Services\UploadsPaths;
use JkdToolkit\Support\Hub;

/**
 * "More from jkdevstudio": up to four FEATURED studio themes from the public Hub
 * catalogue, the current theme left out.
 *
 * Shown to licensed installs only - a customer who has paid sees what else the
 * studio makes; a free or unlicensed install is never sold to here. Everything
 * returned is cached: the trimmed list in a transient (last good copy kept
 * through a Hub outage), each image as a local file, so the dashboard never
 * waits on the Hub or on a remote image host.
 */
class StudioCatalog extends PublicHubReader
{
    public const CACHE  = 'jkd_toolkit_studio_featured';
    public const ASSETS = 'jkd_toolkit_studio_featured_assets';

    private const TTL   = 12 * HOUR_IN_SECONDS;
    private const LIMIT = 4;

    public function __construct(private readonly ConfigManager $config) {}

    /**
     * @return list<array{id:string,source_id:string,name:string,category:string,image:string,url:string,pricing_url:string}>
     */
    public function featured(): array
    {
        if (!License::isActive()) {
            return [];
        }

        $value = $this->cachedGet(
            Hub::URL . '/api/v1/catalog',
            self::CACHE,
            self::TTL,
            fn(array $body): array => $this->normalize($body),
        );

        if (!is_array($value)) {
            return [];
        }

        // The current theme is dropped on READ, not when caching: a theme switch
        // would otherwise leave the new theme advertised to itself until expiry.
        $skip = array_filter([
            sanitize_key((string) $this->config->get('source_id', '')),
            sanitize_key((string) $this->config->get('slug', '')),
            function_exists('get_template') ? get_template() : '',
        ]);
        $picks = array_filter($value, static fn($item): bool => is_array($item)
            && !in_array($item['id'] ?? '', $skip, true)
            && !in_array($item['source_id'] ?? '', $skip, true));

        return array_slice(array_values($picks), 0, self::LIMIT);
    }

    /**
     * Every featured theme, the current one included - see featured().
     *
     * @param  array<int|string, mixed> $body
     * @return list<array{id:string,source_id:string,name:string,category:string,image:string,url:string,pricing_url:string}>
     */
    private function normalize(array $body): array
    {
        $out = [];
        foreach ($body as $item) {
            if (!is_array($item)
                || empty($item['featured'])
                || ($item['type'] ?? '') !== 'wordpress-theme'
                || empty($item['product_url'])
            ) {
                continue;
            }

            $id    = sanitize_key((string) ($item['short_name'] ?? $item['id'] ?? ''));
            $image = (string) ($item['product_image'] ?? '');
            if ($id !== '' && $image !== '') {
                $image = $this->images()->fetch($id, $image) ?? $image;
            }
            $categories = is_array($item['categories'] ?? null) ? $item['categories'] : [];
            $pricing    = (string) ($item['links']['pricing'] ?? '');

            $out[] = [
                'id'          => $id,
                'source_id'   => sanitize_key((string) ($item['id'] ?? '')),
                'name'        => (string) ($item['name'] ?? $id),
                'category'    => ucwords((string) (reset($categories) ?: '')),
                'image'       => $image,
                'url'         => $this->utm((string) $item['product_url']),
                'pricing_url' => $pricing !== '' ? $this->utm($pricing) : '',
            ];
        }

        return $out;
    }

    /** Drop the cached list and its images so the next read re-syncs. */
    public function forget(): void
    {
        delete_transient(self::CACHE);
        $this->images()->forgetAll();
    }

    /** Tag an outbound studio link: traffic from the toolkit, campaign = the active theme. */
    private function utm(string $url): string
    {
        return add_query_arg(
            ['utm_source' => 'jkd-toolkit', 'utm_medium' => 'dashboard', 'utm_campaign' => get_template()],
            $url,
        );
    }

    private function images(): ThumbnailCache
    {
        return new ThumbnailCache(UploadsPaths::subdir('studio'), self::ASSETS, 'png');
    }
}
