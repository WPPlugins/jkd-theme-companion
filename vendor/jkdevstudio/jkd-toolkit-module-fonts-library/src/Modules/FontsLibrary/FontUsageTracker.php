<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary;

use JkdToolkit\Modules\FontsLibrary\Storage\FontUsageStorage;
use JkdToolkit\Modules\ThemeOptions\ThemeOptionsManager;

/**
 * FontUsageTracker
 *
 * Hooks into `jkd-toolkit/theme_options/after_save` to rebuild the font-usage
 * reverse index in FontUsageStorage after every Theme Options save.
 *
 * The index maps font slug > list of control IDs so FontEnqueueService can
 * determine exactly which fonts need to be loaded on the front-end.
 *
 * Theme Options is a Pro-only package, so the manager is optional: in a build
 * without it (e.g. JKD Theme Companion) the `jkd-toolkit/theme_options/after_save` action
 * never fires and the tracker stays dormant.
 */
class FontUsageTracker
{
    public function __construct(
        private readonly FontUsageStorage $storage,
        private readonly ?ThemeOptionsManager $manager = null,
    ) {}

    public function register(): void
    {
        add_action('jkd-toolkit/theme_options/after_save', [$this, 'rebuildIndex']);
        // Any other store with a font picker (a Custom Field on one post) reports
        // its value under its own key, without this module knowing its schema.
        add_action('jkd-toolkit/fonts/track_usage', [$this, 'trackValue'], 10, 2);
    }

    /**
     * Rebuild the full usage index from the current saved values.
     *
     * @param array<string, mixed> $values  Flat controlId => value map that was saved.
     */
    public function rebuildIndex(array $values): void
    {
        foreach ($values as $controlId => $value) {
            $this->processControl($controlId, $value);
        }
    }

    /**
     * Record the fonts one arbitrary value uses under an arbitrary usage key, for
     * callers outside Theme Options (e.g. Custom Fields). An empty value removes
     * the key from the usage map.
     */
    public function trackValue(string $usageKey, mixed $value): void
    {
        $this->storage->setControlFonts($usageKey, $this->extractSlugs($value));
    }

    /**
     * @param mixed $value
     */
    private function processControl(string $controlId, $value): void
    {
        if ($this->manager === null) {
            return;
        }

        // Look up the control definition to determine its type.
        $definitions = $this->manager->getAllDefinitions();
        if (!isset($definitions[$controlId])) {
            return;
        }

        $control = $definitions[$controlId];

        if ($control->type !== 'font_picker' && $control->type !== 'typography') {
            return;
        }

        $this->storage->setControlFonts($controlId, $this->extractSlugs($value));
    }

    /**
     * Extract font slugs from a font_picker or typography value.
     *
     * The `family` key is either a family name or a nested FontSelection array.
     * A responsive value has no top-level `family`; it is one such value per
     * breakpoint, so every leg is read.
     *
     * @param mixed $value
     * @return list<string>
     */
    private function extractSlugs($value): array
    {
        if (!is_array($value)) {
            return [];
        }

        $legs = array_key_exists('family', $value) ? [$value] : array_filter($value, 'is_array');

        $slugs = [];
        foreach ($legs as $leg) {
            $family = $leg['family'] ?? null;
            if (is_array($family)) {
                $family = $family['family'] ?? null;
            }
            if (is_string($family) && trim($family) !== '') {
                $slugs[] = $this->familyToSlug($family);
            }
        }

        return array_values(array_unique($slugs));
    }

    /**
     * Convert a human-readable family name to a URL-safe slug.
     * Mirrors the slug convention used by FontCatalogService.
     */
    private function familyToSlug(string $family): string
    {
        return strtolower(preg_replace('/[^a-zA-Z0-9]+/', '-', trim($family)) ?? '');
    }
}
