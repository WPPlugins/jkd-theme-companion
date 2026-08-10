<?php

declare(strict_types=1);

namespace JkdToolkit\Demo;

use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Modules\FontsLibrary\FontLibraryService;

/**
 * Ensures a demo's fonts are present in the library after a demo import. Hooked on `jkd-toolkit/demo_import/after_config`.
 *
 * Installs the theme-configured fonts under `fonts_library`:
 *   - `default_font` - the demo's primary font (single entry)
 *   - `demo_fonts`   - additional fonts the demo uses (list)
 *
 * Each entry is either a bare catalog slug ('inter') or a descriptor
 * `['slug' => 'inter', 'variants' => ['400'], 'subsets' => ['latin']]`. Empty
 * `variants`/`subsets` install every catalog variant/subset.
 *
 * Goes straight through {@see FontLibraryService} (injected, NOT the
 * `jkd_toolkit_install_font` helper) so it is unit-testable. A slug that is not in
 * the catalog is skipped (the service throws `InvalidArgumentException`,
 * swallowed per-font) so one bad entry never aborts the rest.
 */
class DemoFontInstaller
{
    public function __construct(
        private readonly FontLibraryService $fonts,
        private readonly ConfigManager $config,
    ) {}

    /**
     * Hook callback - installs `default_font` then every `demo_fonts` entry.
     */
    public function install(): void
    {
        foreach ($this->collectEntries() as $entry) {
            try {
                $this->fonts->add($entry['slug'], $entry['variants'], $entry['subsets']);
            } catch (\Throwable $e) {
                // Unknown slug / catalog miss - skip this font, keep the rest.
            }
        }
    }

    /**
     * Normalize `default_font` (single) + `demo_fonts` (list) into a flat list
     * of {slug, variants, subsets}. Malformed/empty entries are dropped.
     *
     * @return list<array{slug: string, variants: list<string>, subsets: list<string>}>
     */
    private function collectEntries(): array
    {
        $raw = [];

        $default = $this->config->get('fonts_library.default_font');
        if ($default !== null && $default !== '' && $default !== []) {
            $raw[] = $default;
        }

        $demoFonts = $this->config->get('fonts_library.demo_fonts', []);
        if (is_array($demoFonts)) {
            foreach ($demoFonts as $font) {
                $raw[] = $font;
            }
        }

        $entries = [];
        foreach ($raw as $item) {
            $entry = $this->normalize($item);
            if ($entry !== null) {
                $entries[] = $entry;
            }
        }

        return $entries;
    }

    /**
     * @param mixed $item Bare slug string or descriptor array.
     * @return array{slug: string, variants: list<string>, subsets: list<string>}|null
     */
    private function normalize(mixed $item): ?array
    {
        if (is_string($item)) {
            $slug = trim($item);
            return $slug === '' ? null : ['slug' => $slug, 'variants' => [], 'subsets' => []];
        }

        if (is_array($item)) {
            $slug = trim((string) ($item['slug'] ?? ''));
            if ($slug === '') {
                return null;
            }
            $variants = isset($item['variants']) && is_array($item['variants'])
                ? array_values(array_map('strval', $item['variants']))
                : [];
            $subsets = isset($item['subsets']) && is_array($item['subsets'])
                ? array_values(array_map('strval', $item['subsets']))
                : [];
            return ['slug' => $slug, 'variants' => $variants, 'subsets' => $subsets];
        }

        return null;
    }
}
