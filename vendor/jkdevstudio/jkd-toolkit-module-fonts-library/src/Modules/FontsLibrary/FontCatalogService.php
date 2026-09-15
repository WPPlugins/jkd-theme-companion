<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary;

use JkdToolkit\Modules\FontsLibrary\DTO\FontFamily;
use JkdToolkit\Modules\FontsLibrary\Providers\ProviderException;
use JkdToolkit\Modules\FontsLibrary\Storage\FontCatalogCache;

/**
 * Aggregates fetched FontFamily lists from every enabled provider.
 *
 * Catalogs are cached per provider via FontCatalogCache. Failures from
 * individual providers do not abort the aggregate; errors are recorded
 * for surfacing to the admin UI via lastErrors().
 *
 * The browse-all Catalog excludes the native WordPress provider (those fonts are
 * added in Appearance > Fonts, not as addable Catalog cards); a font picker
 * offers them separately via wordpressFamilies(). There is no "font source"
 * switch - the Fonts Library and the native WP fonts are always BOTH available.
 */
class FontCatalogService
{
    /** How long a failed provider fetch is remembered before it is tried again. */
    private const RETRY_AFTER = 900;

    /** @var array<string, string> */
    private array $errors = [];

    public function __construct(
        private readonly ProviderRegistry $providers,
        private readonly FontCatalogCache $cache,
    ) {}

    /**
     * @return list<FontFamily>
     */
    public function get(?string $source = null, ?string $search = null): array
    {
        $this->errors = [];

        $aggregate = $this->collectFromAllExceptWordPress();

        if ($source !== null) {
            // EXPLICIT source request (incl. 'custom') - the Library resolving
            // its own stored uploads relies on this, so custom must pass through.
            $aggregate = array_values(array_filter($aggregate, fn(FontFamily $f) => $f->source === $source));
        } else {
            // Browse-all view: custom / uploaded fonts live ONLY in the Library
            // (the user added them there directly), so they must never appear as
            // addable Catalog cards or as a source filter.
            $aggregate = array_values(array_filter($aggregate, fn(FontFamily $f) => $f->source !== 'custom'));
        }
        if ($search !== null && $search !== '') {
            $needle    = strtolower($search);
            $aggregate = array_values(array_filter(
                $aggregate,
                fn(FontFamily $f) => str_contains(strtolower($f->family), $needle)
            ));
        }

        return $aggregate;
    }

    /**
     * The native WordPress fonts (Appearance > Fonts), ALWAYS - so a font picker
     * can offer them in their own group alongside the Fonts Library (both usable
     * at once). Cached per provider like any fetch.
     *
     * @return list<FontFamily>
     */
    public function wordpressFamilies(): array
    {
        $provider = $this->findProvider('wordpress');

        return $provider !== null ? $this->fetchProvider($provider) : [];
    }

    /**
     * Pull from every enabled provider except the native WordPress one (those
     * fonts are offered separately via wordpressFamilies()).
     *
     * @return list<FontFamily>
     */
    private function collectFromAllExceptWordPress(): array
    {
        $aggregate = [];
        foreach ($this->providers->enabled() as $provider) {
            if ($provider->slug() === 'wordpress') {
                continue;
            }
            foreach ($this->fetchProvider($provider) as $f) {
                $aggregate[] = $f;
            }
        }
        return $aggregate;
    }

    /**
     * Fetch one provider with cache + error recording.
     *
     * @return list<FontFamily>
     */
    private function fetchProvider(\JkdToolkit\Modules\FontsLibrary\Providers\FontProviderInterface $provider): array
    {
        $slug = $provider->slug();

        // The `wordpress` provider reads WordPress's OWN merged theme.json
        // (`WP_Theme_JSON_Resolver::get_merged_data()`, Appearance > Fonts), which WP
        // already caches and invalidates on every font install / DELETE. Wrapping it in
        // our 24h transient only adds a STALE layer - a font deleted from Appearance >
        // Fonts kept lingering in the picker for up to 24h. It is local + cheap, so we
        // read it live every time instead. (Remote providers - Google / Typekit - stay
        // cached; that is what the 24h TTL is for.)
        $cacheable = $slug !== 'wordpress';

        if ($cacheable) {
            $cached = $this->cache->get($slug);
            if ($cached !== null) {
                return $cached;
            }
        }
        if (!$provider->isConfigured()) {
            return [];
        }
        try {
            $families = $provider->fetch();
            if ($cacheable) {
                $this->cache->set($slug, $families);
            }
            return $families;
        } catch (ProviderException $e) {
            $this->errors[$slug] = $e->getMessage();
            // Remember the failure briefly. The Library asks once per stored family,
            // on the front end too, so an unreachable provider would otherwise cost
            // its full timeout that many times on every page view.
            if ($cacheable) {
                $this->cache->set($slug, [], self::RETRY_AFTER);
            }
            return [];
        }
    }

    public function refresh(?string $providerSlug = null): void
    {
        if ($providerSlug !== null) {
            $this->cache->invalidate($providerSlug);
            // Re-fetch immediately so the fresh result is cached
            $provider = $this->findProvider($providerSlug);
            if ($provider !== null && $provider->isConfigured()) {
                try {
                    $families = $provider->fetch();
                    $this->cache->set($providerSlug, $families);
                } catch (ProviderException $e) {
                    $this->errors[$providerSlug] = $e->getMessage();
                }
            }
            return;
        }
        $this->cache->invalidateAll();
        // Re-fetch all enabled providers
        foreach ($this->providers->enabled() as $provider) {
            $slug = $provider->slug();
            if (!$provider->isConfigured()) {
                continue;
            }
            try {
                $families = $provider->fetch();
                $this->cache->set($slug, $families);
            } catch (ProviderException $e) {
                $this->errors[$slug] = $e->getMessage();
            }
        }
    }

    private function findProvider(string $slug): ?\JkdToolkit\Modules\FontsLibrary\Providers\FontProviderInterface
    {
        foreach ($this->providers->all() as $provider) {
            if ($provider->slug() === $slug) {
                return $provider;
            }
        }
        return null;
    }

    /** @return array<string, string> */
    public function lastErrors(): array
    {
        return $this->errors;
    }
}
