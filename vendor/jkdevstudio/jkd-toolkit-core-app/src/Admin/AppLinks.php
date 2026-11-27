<?php

declare(strict_types=1);

namespace JkdToolkit\Admin;

use JkdToolkit\Config\ConfigManager;

/**
 * The links only the admin app uses. Added to the set LinksResolver builds
 * through the `jkd-toolkit/links/resolved` filter.
 */
final class AppLinks
{
    /**
     * @param array<string, string|null> $links
     * @return array<string, string|null>
     */
    public static function extend(array $links, ConfigManager $config): array
    {
        foreach (['customers_hub', 'support_policy', 'upgrade', 'roadmap'] as $key) {
            $links[$key] = self::link($config, $key);
        }

        return $links;
    }

    /**
     * One `links.<key>` value after the per-key filter, with `{source_id}`
     * replaced by the product id. Null when unset, hidden (empty string), or
     * the URL needs an id the product does not have.
     */
    public static function link(ConfigManager $config, string $key): ?string
    {
        $links = $config->get('links', []);
        $url   = apply_filters('jkd-toolkit/config.links.' . $key, is_array($links) ? ($links[$key] ?? null) : null);
        if (!is_string($url) || $url === '') {
            return null;
        }
        if (!str_contains($url, '{source_id}')) {
            return $url;
        }
        $sourceId = (string) $config->get('source_id', '');

        return $sourceId === '' ? null : str_replace('{source_id}', rawurlencode($sourceId), $url);
    }
}
