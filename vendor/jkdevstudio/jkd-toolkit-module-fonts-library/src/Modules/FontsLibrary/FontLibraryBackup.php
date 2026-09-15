<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary;

use JkdToolkit\Modules\FontsLibrary\Storage\FontLibraryStorage;
use JkdToolkit\Storage\OptionStorage;

/**
 * Export/import block for the Fonts Library backup section.
 *
 * Registered on `jkd-toolkit/backup/sections` so the library travels with the
 * Tools -> Import/Export flow. The payload is pure JSON - it records the FACT
 * that a font is in the library (family, source, variant/subset selection)
 * plus the self-host preferences, never any binary.
 *
 * Custom-uploaded fonts are excluded: they live as physical files outside the
 * library map, so a JSON-only transfer cannot reconstruct them. Linked fonts
 * (Google / Typekit / system) re-resolve against the target site's
 * catalog on import. A Typekit font lands in the library but stays unavailable
 * until the target configures its own kit (see FontLibraryService::listDetailed).
 */
class FontLibraryBackup
{
    private const CACHE_NAMESPACE = 'fonts.local_cache';

    public function __construct(
        private readonly FontLibraryStorage $storage,
        private readonly OptionStorage $options,
    ) {}

    /**
     * @return array{library: array<string, array<string, mixed>>, settings: array{load_locally: bool, preload: bool}}
     */
    public function export(): array
    {
        $library = [];

        foreach ($this->storage->getAll() as $slug => $entry) {
            if (($entry['source'] ?? '') === 'custom') {
                continue;
            }
            $library[$slug] = $this->normalizeEntry($slug, is_array($entry) ? $entry : []);
        }

        return [
            'library'  => $library,
            'settings' => $this->readCachePrefs(),
        ];
    }

    /**
     * Merge an imported payload into the library (never wipes existing
     * entries). Custom-source entries are skipped defensively.
     *
     * @param mixed $data
     */
    public function import($data): void
    {
        if (!is_array($data)) {
            return;
        }

        $library = is_array($data['library'] ?? null) ? $data['library'] : [];
        foreach ($library as $slug => $entry) {
            if (!is_string($slug) || $slug === '' || !is_array($entry)) {
                continue;
            }
            if (($entry['source'] ?? '') === 'custom') {
                continue;
            }
            $this->storage->add($slug, $this->normalizeEntry($slug, $entry));
        }

        if (is_array($data['settings'] ?? null)) {
            $this->applyCachePrefs($data['settings']);
        }
    }

    /**
     * @param array<string, mixed> $entry
     * @return array{family: string, source: string, variants: list<string>, subsets: list<string>, variable: bool}
     */
    private function normalizeEntry(string $slug, array $entry): array
    {
        return [
            'family'   => (string) ($entry['family'] ?? $slug),
            'source'   => (string) ($entry['source'] ?? ''),
            'variants' => is_array($entry['variants'] ?? null) ? array_values($entry['variants']) : [],
            'subsets'  => is_array($entry['subsets'] ?? null) ? array_values($entry['subsets']) : [],
            'variable' => !empty($entry['variable']),
        ];
    }

    /**
     * @return array{load_locally: bool, preload: bool}
     */
    private function readCachePrefs(): array
    {
        $raw = $this->options->get(self::CACHE_NAMESPACE, '', []);
        $raw = is_array($raw) ? $raw : [];
        return [
            'load_locally' => !empty($raw['load_locally']),
            'preload'      => !empty($raw['preload']),
        ];
    }

    /**
     * @param array<string, mixed> $settings
     */
    private function applyCachePrefs(array $settings): void
    {
        $current = $this->readCachePrefs();
        $this->options->set(self::CACHE_NAMESPACE, '', [
            'load_locally' => array_key_exists('load_locally', $settings)
                ? (bool) $settings['load_locally']
                : $current['load_locally'],
            'preload'      => array_key_exists('preload', $settings)
                ? (bool) $settings['preload']
                : $current['preload'],
        ]);
    }
}
