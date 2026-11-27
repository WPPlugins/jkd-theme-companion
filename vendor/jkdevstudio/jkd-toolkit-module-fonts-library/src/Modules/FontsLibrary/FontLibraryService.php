<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary;

use JkdToolkit\Modules\FontsLibrary\DTO\FontFamily;
use JkdToolkit\Modules\FontsLibrary\Storage\FontLibraryStorage;

/**
 * Manages the site font library - the curated subset of fonts
 * that are available to the theme's controls.
 *
 * Validates against the catalog so only real families can be added.
 */
class FontLibraryService
{
    public function __construct(
        private readonly FontCatalogService $catalog,
        private readonly FontLibraryStorage $storage,
    ) {}

    /**
     * Returns the library as FontFamily DTOs resolved from catalog, each
     * restricted to the variant/subset selection stored for that entry.
     *
     * The catalog family is the source of truth for variant FILES, but the
     * stored entry owns which variants/subsets the admin chose to load - so we
     * intersect the catalog family down to that selection. Without this, the
     * edit modal always re-opens with every variant checked (the stored subset
     * would be invisible).
     *
     * @return array<string, FontFamily>
     */
    public function list(): array
    {
        $all = $this->storage->getAll();
        $result = [];

        foreach ($all as $slug => $entry) {
            $families = $this->catalog->get(source: $entry['source'] ?? null);
            foreach ($families as $family) {
                if ($family->slug === $slug) {
                    $result[$slug] = $this->restrictToSelection($family, $entry);
                    break;
                }
            }
        }

        return $result;
    }

    /**
     * Library entries for the admin UI: each carries the FULL set of catalog
     * variants/subsets PLUS the stored selection, so the editor can show
     * excluded variants/subsets as inactive (re-enableable) chips instead of
     * hiding them. Distinct from list() (above), which restricts to the
     * selection for front-end enqueue.
     *
     * @return list<array<string, mixed>>
     */
    public function listDetailed(): array
    {
        $all   = $this->storage->getAll();
        $items = [];

        foreach ($all as $slug => $entry) {
            $selectedVariants = is_array($entry['variants'] ?? null) ? array_values($entry['variants']) : [];
            $selectedSubsets  = is_array($entry['subsets'] ?? null) ? array_values($entry['subsets']) : [];
            $family           = $this->resolveFromCatalog($slug, $entry['source'] ?? null);

            // Stored but not resolvable in the current catalog - e.g. an
            // imported Typekit font on a site with no configured kit. Surfaced
            // as unavailable (not hidden) so the admin sees why it is not
            // loading and can configure the provider to enable it.
            if ($family === null) {
                $items[] = [
                    'slug'              => $slug,
                    'family'            => (string) ($entry['family'] ?? $slug),
                    'source'            => (string) ($entry['source'] ?? ''),
                    'category'          => '',
                    'variants'          => [],
                    'subsets'           => [],
                    'selected_variants' => $selectedVariants,
                    'selected_subsets'  => $selectedSubsets,
                    'axes'              => [],
                    'variable'          => !empty($entry['variable']),
                    'available'         => false,
                ];
                continue;
            }

            $items[] = [
                'slug'              => $family->slug,
                'family'            => $family->family,
                'source'            => $family->source,
                'category'          => $family->category,
                'variants'          => array_map(static fn($v) => $v->toArray(), $family->variants),
                'subsets'           => $family->subsets,
                'selected_variants' => $selectedVariants,
                'selected_subsets'  => $selectedSubsets,
                // The axis ranges the family can be loaded at, and whether the
                // admin asked for the variable file. An empty `axes` means the
                // family has no variable file to offer.
                'axes'              => $family->axes,
                'variable'          => !empty($entry['variable']),
                'available'         => true,
            ];
        }

        return $items;
    }

    /**
     * The native WordPress fonts (Appearance > Fonts / global styles) in the SAME
     * shape as listDetailed() items, so a font picker can render them in a separate
     * 'wordpress' group alongside the curated library. These are NOT library
     * entries (not stored, not deletable) - they are read live from WP core, so
     * they are exposed ONLY to the pickers (the `native` key of /fonts/library),
     * never mixed into listDetailed() (which backs the editable Library page).
     *
     * @return list<array<string, mixed>>
     */
    public function nativeWordPressItems(): array
    {
        $items = [];
        foreach ($this->catalog->wordpressFamilies() as $family) {
            $items[] = [
                'slug'              => $family->slug,
                'family'            => $family->family,
                'source'            => 'wordpress',
                'category'          => $family->category,
                'variants'          => array_map(static fn($v) => $v->toArray(), $family->variants),
                'subsets'           => $family->subsets,
                'selected_variants' => [],
                'selected_subsets'  => [],
                'axes'              => $family->axes,
                'variable'          => false,
                'available'         => true,
            ];
        }

        return $items;
    }

    private function resolveFromCatalog(string $slug, ?string $source): ?FontFamily
    {
        foreach ($this->catalog->get(source: $source) as $family) {
            if ($family->slug === $slug) {
                return $family;
            }
        }
        return null;
    }

    /**
     * Rebuild a catalog family limited to the entry's stored variant/subset
     * selection. An empty/missing selection keeps the full catalog set.
     *
     * @param array{variants?: list<string>, subsets?: list<string>, variable?: bool} $entry
     */
    private function restrictToSelection(FontFamily $family, array $entry): FontFamily
    {
        $selectedVariants = is_array($entry['variants'] ?? null) ? $entry['variants'] : [];
        $selectedSubsets  = is_array($entry['subsets'] ?? null) ? $entry['subsets'] : [];
        $variable         = !empty($entry['variable']) && $family->axes !== [];

        if ($selectedVariants === [] && $selectedSubsets === []) {
            return $variable ? self::withVariable($family) : $family;
        }

        $variants = $selectedVariants === []
            ? $family->variants
            : array_values(array_filter(
                $family->variants,
                static fn($v) => in_array($v->label(), $selectedVariants, true),
            ));

        $subsets = $selectedSubsets === []
            ? $family->subsets
            : array_values(array_intersect($family->subsets, $selectedSubsets));

        // A stored selection that no longer matches the catalog (variant pruned
        // upstream) would empty the family; fall back to the full set so the
        // entry stays usable.
        if ($variants === []) {
            $variants = $family->variants;
        }

        return new FontFamily(
            family:   $family->family,
            source:   $family->source,
            category: $family->category,
            variants: $variants,
            subsets:  $subsets,
            axes:     $family->axes,
            variable: $variable,
        );
    }

    /** The same family, flagged to load its variable file. */
    private static function withVariable(FontFamily $family): FontFamily
    {
        return new FontFamily(
            family:   $family->family,
            source:   $family->source,
            category: $family->category,
            variants: $family->variants,
            subsets:  $family->subsets,
            axes:     $family->axes,
            variable: true,
        );
    }

    /**
     * Add a family to the library. Validates it exists in catalog.
     *
     * @param list<string> $variants
     * @param list<string> $subsets
     * @param bool $variable Load the family's variable file; ignored when it has no axes.
     * @throws \InvalidArgumentException if family not found in catalog
     */
    public function add(string $slug, array $variants = [], array $subsets = [], bool $variable = false): FontFamily
    {
        $family = $this->findInCatalog($slug);

        if ($family === null) {
            /* translators: %s: font slug. */
            throw new \InvalidArgumentException(esc_html(sprintf(__('%s is not in the font catalog.', 'jkd-toolkit'), $slug)));
        }

        // Restrict to variants/subsets that exist in catalog
        $availableVariantLabels = array_map(fn($v) => $v->label(), $family->variants);
        $filteredVariants = $variants === []
            ? $availableVariantLabels
            : array_values(array_intersect($variants, $availableVariantLabels));

        $filteredSubsets = $subsets === []
            ? $family->subsets
            : array_values(array_intersect($subsets, $family->subsets));

        $entry = [
            'family'   => $family->family,
            'source'   => $family->source,
            'variants' => $filteredVariants,
            'subsets'  => $filteredSubsets,
            'variable' => $variable && $family->axes !== [],
        ];

        $this->storage->add($slug, $entry);

        return $family;
    }

    /**
     * Remove a family from the library.
     */
    public function remove(string $slug): void
    {
        $this->storage->remove($slug);
    }

    /**
     * Update variant/subset selection for an existing library entry.
     *
     * @param list<string> $variants
     * @param list<string> $subsets
     * @param bool|null $variable Null keeps the stored choice; ignored when the family has no axes.
     */
    public function update(string $slug, array $variants, array $subsets, ?bool $variable = null): void
    {
        $entry = $this->storage->get($slug);
        if ($entry === null) {
            return;
        }

        $family = $this->findInCatalog($slug);
        if ($family !== null) {
            $availableVariantLabels = array_map(fn($v) => $v->label(), $family->variants);
            $variants = array_values(array_intersect($variants, $availableVariantLabels));
            $subsets  = array_values(array_intersect($subsets, $family->subsets));
        }

        $entry['variants'] = $variants;
        $entry['subsets']  = $subsets;
        if ($variable !== null) {
            $entry['variable'] = $variable && $family !== null && $family->axes !== [];
        }
        $this->storage->update($slug, $entry);
    }

    private function findInCatalog(string $slug): ?FontFamily
    {
        // Search the browsable catalog first, then EXPLICITLY the 'custom'
        // source. Uploaded fonts are hidden from the browse-all view, so
        // add()/update() would otherwise never resolve a freshly uploaded
        // family and the library link would silently fail.
        foreach ([null, 'custom'] as $source) {
            foreach ($this->catalog->get(source: $source) as $family) {
                if ($family->slug === $slug) {
                    return $family;
                }
            }
        }
        return null;
    }
}
