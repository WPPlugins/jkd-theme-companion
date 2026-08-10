<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\Storage;

use JkdToolkit\Modules\FontsLibrary\DTO\FontFamily;

/**
 * Per-provider catalog cache backed by WP transients (24h TTL by default).
 *
 * Closures are injected so unit tests can drive the cache without touching WP.
 * In production the constructor accepts null and falls back to WP functions.
 */
class FontCatalogCache
{
    public const DEFAULT_TTL = 86400; // 24h
    private const KEY_PREFIX = 'jkd_toolkit_fonts_catalog_';
    private const INDEX_KEY  = 'jkd_toolkit_fonts_catalog_index';

    /** @var \Closure(string):mixed */
    private \Closure $getter;
    /** @var \Closure(string,mixed,int):void */
    private \Closure $setter;
    /** @var \Closure(string):void */
    private \Closure $deleter;

    public function __construct(
        ?\Closure $getter = null,
        ?\Closure $setter = null,
        ?\Closure $deleter = null,
    ) {
        $this->getter  = $getter  ?? fn(string $k) => get_transient($k);
        $this->setter  = $setter  ?? fn(string $k, mixed $v, int $ttl) => set_transient($k, $v, $ttl);
        $this->deleter = $deleter ?? fn(string $k) => delete_transient($k);
    }

    /** @return list<FontFamily>|null */
    public function get(string $providerSlug): ?array
    {
        $raw = ($this->getter)(self::KEY_PREFIX . $providerSlug);
        if (!is_array($raw)) {
            return null;
        }
        return array_map(fn(array $f) => FontFamily::fromArray($f), $raw);
    }

    /** @param list<FontFamily> $families */
    public function set(string $providerSlug, array $families, int $ttl = self::DEFAULT_TTL): void
    {
        $serialized = array_map(fn(FontFamily $f) => $f->toArray(), $families);
        ($this->setter)(self::KEY_PREFIX . $providerSlug, $serialized, $ttl);
        $this->trackIndex($providerSlug);
    }

    public function invalidate(string $providerSlug): void
    {
        ($this->deleter)(self::KEY_PREFIX . $providerSlug);
    }

    public function invalidateAll(): void
    {
        $index = ($this->getter)(self::INDEX_KEY);
        if (is_array($index)) {
            foreach ($index as $slug) {
                ($this->deleter)(self::KEY_PREFIX . $slug);
            }
        }
        ($this->deleter)(self::INDEX_KEY);
    }

    private function trackIndex(string $providerSlug): void
    {
        $index = ($this->getter)(self::INDEX_KEY);
        $index = is_array($index) ? $index : [];
        if (!in_array($providerSlug, $index, true)) {
            $index[] = $providerSlug;
            ($this->setter)(self::INDEX_KEY, $index, 0); // 0 = no expiry
        }
    }
}
