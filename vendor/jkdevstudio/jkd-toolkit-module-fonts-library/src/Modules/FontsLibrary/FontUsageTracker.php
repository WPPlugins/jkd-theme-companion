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

        $slugs = $this->extractSlugs($value, $control->type);
        $this->storage->setControlFonts($controlId, $slugs);
    }

    /**
     * Extract font slugs from a control value.
     *
     * font_picker: value is FontSelection array > 1 slug
     * typography:  value may contain a nested FontSelection in 'family' key
     *
     * @param mixed  $value
     * @return list<string>
     */
    private function extractSlugs($value, string $type): array
    {
        if (!is_array($value)) {
            return [];
        }

        if ($type === 'font_picker') {
            $family = $value['family'] ?? '';
            if (is_string($family) && $family !== '') {
                return [$this->familyToSlug($family)];
            }
            return [];
        }

        if ($type === 'typography') {
            // The family key can be a plain string OR a FontSelection array.
            $family = $value['family'] ?? null;
            if (is_array($family)) {
                $name = $family['family'] ?? '';
                if (is_string($name) && $name !== '') {
                    return [$this->familyToSlug($name)];
                }
                return [];
            }
            if (is_string($family) && $family !== '') {
                return [$this->familyToSlug($family)];
            }
            return [];
        }

        return [];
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
