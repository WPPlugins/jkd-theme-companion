<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Integrations;

use JkdToolkit\Services\PublicCatalogClient;

/**
 * Surfaces the public Hub integrations catalog.
 *
 * Reads the no-auth public catalog (via PublicCatalogClient - source_id only)
 * and feeds it into the existing integrations pipeline:
 *   - registers each entry as a gated `external` descriptor (it installs
 *     through the Pro Hub layer; here it is listed and locked);
 *   - confirms every catalog slug through `hub_confirmed` (a Hub external the
 *     Hub does not confirm reads as unsupported, or offline while the Hub has
 *     never answered).
 *
 * The public catalogue is ALWAYS the baseline - even when the Hub catalog layer
 * (module-integrations-hub, Pro) is active. Pro must be a strict superset of
 * Lite: anything Lite surfaces here Pro surfaces too. The Pro layer hooks the
 * SAME `register` filter at a later priority and OVERLAYS its authorized data
 * (full catalogue, install packages, un-gating licensed integrations) onto these
 * descriptors by slug, so there is no double-registration - the Pro overlay
 * mutates the matching entry in place, and IntegrationsModule collapses what is
 * left to one entry per slug.
 */
final class PublicCatalogSource
{
    public function __construct(private readonly PublicCatalogClient $catalog) {}

    public function register(): void
    {
        add_filter('jkd-toolkit/integrations/register', [$this, 'addDescriptors']);
        // Overlay the public Hub preview onto any matching entry AFTER product code
        // has declared its own (priority 20), but BEFORE the Pro authorized overlay
        // (priority 50). The Hub preview always wins over a locally declared image;
        // the local one is only a fallback for a built-in the Hub has no preview for.
        add_filter('jkd-toolkit/integrations/register', [$this, 'overlayThumbnails'], 40);
        add_filter('jkd-toolkit/integrations/hub_confirmed', [$this, 'confirm']);
    }

    /**
     * @param  array<int, array<string, mixed>> $entries
     * @return array<int, array<string, mixed>>
     */
    public function addDescriptors(array $entries): array
    {
        foreach ($this->catalog->integrations() as $item) {
            $slug = isset($item['id']) ? (string) $item['id'] : '';
            $name = isset($item['name']) ? (string) $item['name'] : '';
            if ($slug === '' || $name === '' || preg_match('/^[a-z][a-z0-9_-]*$/', $slug) !== 1) {
                continue;
            }
            $entries[] = [
                'slug'         => $slug,
                'name'         => $name,
                'description'  => isset($item['description']) ? (string) $item['description'] : '',
                // Sourced from a Hub catalogue, not authored in product code: the
                // Pro overlay may take this entry over wholesale. A descriptor the
                // theme declares itself is LOCAL and keeps its own wording.
                'origin'       => IntegrationsRegistrar::ORIGIN_REMOTE,
                'color'        => 'gray',
                'type'         => IntegrationDescriptor::TYPE_EXTERNAL,
                // State is tracked by the stored plugin file, not a class probe.
                'detect'       => static fn(): bool => false,
                'thumbnail'    => isset($item['image']) && is_string($item['image']) ? $item['image'] : null,
                // Hub catalogue integrations are NEVER installable from base/Lite -
                // a wp.org plugin cannot install external code, so installation
                // happens ONLY in the Pro authorized layer (license required). The
                // base layer just LISTS them, gated. The Pro Hub layer overlays
                // confirmed slugs at priority 50 and un-gates them with an
                // authorized install package. Free wp.org-hosted integrations are a
                // separate thing the consumer declares via
                // Integrations::registerWpPlugin() (install.source = wp_org).
                'gated'        => true,
                'download_url' => null,
            ];
        }
        return $entries;
    }

    /**
     * Overlay the public Hub preview image onto any already-declared entry whose
     * slug the public catalogue carries. The Hub preview always wins; a locally
     * declared thumbnail is only a fallback for a built-in the Hub has no preview
     * for. Only a non-empty catalogue image overrides - an entry the Hub carries
     * no image for keeps its local fallback. The Pro authorized overlay (priority
     * 50) runs after this and takes precedence with its own image.
     *
     * @param  array<int, array<string, mixed>> $entries
     * @return array<int, array<string, mixed>>
     */
    public function overlayThumbnails(array $entries): array
    {
        $images = [];
        foreach ($this->catalog->integrations() as $item) {
            $slug = isset($item['id']) ? (string) $item['id'] : '';
            if ($slug !== '' && isset($item['image']) && is_string($item['image']) && $item['image'] !== '') {
                $images[$slug] = $item['image'];
            }
        }
        if ($images === []) {
            return $entries;
        }

        foreach ($entries as $i => $entry) {
            $slug = isset($entry['slug']) && is_string($entry['slug']) ? $entry['slug'] : '';
            if ($slug !== '' && isset($images[$slug])) {
                $entries[$i]['thumbnail'] = $images[$slug];
            }
        }
        return $entries;
    }

    /**
     * @param  mixed $confirmed
     * @return array<string, bool>|null null while the Hub has never answered
     */
    public function confirm(mixed $confirmed): ?array
    {
        // Unknown stays unknown: a Hub that never answered confirms nothing and
        // denies nothing (IntegrationsModule then fails open, as "offline").
        if (!$this->catalog->integrationsKnown()) {
            return is_array($confirmed) ? $confirmed : null;
        }

        $set = is_array($confirmed) ? $confirmed : [];
        foreach ($this->catalog->integrations() as $item) {
            if (isset($item['id']) && is_string($item['id'])) {
                $set[$item['id']] = true;
            }
        }
        return $set;
    }
}
