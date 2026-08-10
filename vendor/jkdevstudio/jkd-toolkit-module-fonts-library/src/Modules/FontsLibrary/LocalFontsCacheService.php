<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary;

use JkdToolkit\Modules\FontsLibrary\Storage\LocalFontsCacheStorage;

/**
 * LocalFontsCacheService - site-wide automatic local caching of Google-style
 * fonts CSS.
 *
 * Distinct from SelfHostService: that one operates on the library's FontFamily
 * DTO (known weights/styles, per-family explicit download). This service
 * accepts an arbitrary CSS URL (typically the multi-family Google Fonts CSS2
 * endpoint), parses every `@font-face` block, downloads each `.woff2`,
 * rewrites the `src: url(...)` lines to local copies, and registers the result
 * in a manifest keyed by family slug.
 *
 * The cache directory layout (under wp-content/uploads/<theme-slug>/fonts/):
 *   <family-slug>/
 *     <family-slug>.css                  # rewritten CSS pointing at local woff2 files
 *     <subset>-<weight>-<style>.woff2    # one file per @font-face block
 *
 * Wired into FontEnqueueService: when `fonts.local_cache.load_locally` is true,
 * each family's CSS URL is funneled through fetchAndStore() (idempotent - skips
 * if already in the manifest) and then served from the local URL.
 */
final class LocalFontsCacheService
{
    /**
     * @param \Closure(string $url): string|false $downloader Returns raw bytes or false on failure.
     * @param string $baseUrl Public URL pointing at the cache directory (no trailing slash).
     */
    public function __construct(
        private readonly LocalFontsCacheStorage $storage,
        private readonly \Closure $downloader,
        private readonly string $baseUrl,
    ) {
    }

    /**
     * Extract @font-face blocks from a Google-style fonts CSS string.
     *
     * Each block is paired with the subset label from the `/* latin *\/`-style
     * comment that Google emits immediately before it (null when absent), plus
     * the raw block text so callers can re-emit only the blocks they keep.
     *
     * @return list<array{weight: string, style: string, url: string, subset: ?string, raw: string}>
     */
    public function parseCss(string $css): array
    {
        if (!preg_match_all(
            '/(?:\/\*\s*([^*]+?)\s*\*\/\s*)?(@font-face\s*\{([^}]+)\})/s',
            $css,
            $blocks,
            PREG_SET_ORDER
        )) {
            return [];
        }

        $out = [];
        foreach ($blocks as $m) {
            $subset = isset($m[1]) ? trim($m[1]) : '';
            $raw    = $m[2];
            $body   = $m[3];

            $weight = preg_match('/font-weight:\s*(\d+|normal|bold)/i', $body, $mm) ? $mm[1] : '400';
            $style  = preg_match('/font-style:\s*(\w+)/i', $body, $mm)              ? strtolower($mm[1]) : 'normal';
            $url    = preg_match('/src:\s*url\(\s*([^\s)]+)/i', $body, $mm)         ? trim($mm[1], "\"' ") : null;

            if ($url === null || $url === '') {
                continue;
            }
            $out[] = [
                'weight' => $weight,
                'style'  => $style,
                'url'    => $url,
                'subset' => $subset === '' ? null : $subset,
                'raw'    => $raw,
            ];
        }

        return $out;
    }

    /**
     * Download the remote CSS, fetch every referenced woff2, rewrite URLs,
     * persist all artifacts under <cacheDir>/<familySlug>/, and register the
     * family in the manifest.
     *
     * When $subsets is non-empty, only the @font-face blocks for those subsets
     * are downloaded and written into the local CSS - Google CSS2 ships an
     * @font-face per subset (latin, cyrillic, vietnamese, ...), so without this
     * the local copy carries (and downloads) glyph files the site never uses.
     *
     * The woff2 filename carries the subset (`latin-400-normal.woff2`) so two
     * subsets that share a weight/style do not collide on disk - the previous
     * `400-normal.woff2` scheme let the first-written subset block every later
     * one (`is_file()` short-circuit), leaving e.g. the latin face pointing at a
     * cyrillic-only file and the text silently falling back to the generic.
     *
     * Idempotent: callers may invoke this every request - it short-circuits when
     * the family is already cached for the SAME subset selection, and re-builds
     * when the selection changes.
     *
     * @param list<string> $subsets Selected subset slugs; empty keeps every subset.
     */
    public function fetchAndStore(string $familySlug, string $familyName, string $remoteCssUrl, array $subsets = []): void
    {
        $subsets  = array_values($subsets);
        $existing = $this->storage->getFamilyEntry($familySlug);
        if ($existing !== null && ($existing['subsets'] ?? null) === $subsets) {
            return;
        }

        $css = ($this->downloader)($remoteCssUrl);
        if ($css === false || $css === '') {
            return;
        }

        $this->storage->ensureDirExists();
        $familyDir = rtrim($this->storage->getCacheDir(), '/') . '/' . $familySlug;
        if (!is_dir($familyDir) && !wp_mkdir_p($familyDir)) {
            return;
        }

        $faces  = $this->parseCss($css);
        $blocks = [];
        $files  = [];

        foreach ($faces as $face) {
            if (!$this->subsetAllowed($face['subset'], $subsets)) {
                continue;
            }

            $prefix   = $face['subset'] !== null ? $this->slugifySubset($face['subset']) . '-' : '';
            $filename = sprintf('%s%s-%s.woff2', $prefix, $face['weight'], $face['style']);
            $relPath  = $familySlug . '/' . $filename;
            $absPath  = $familyDir . '/' . $filename;

            if (!is_file($absPath)) {
                $bytes = ($this->downloader)($face['url']);
                if ($bytes === false) {
                    continue;
                }
                file_put_contents($absPath, $bytes); // phpcs:ignore PluginCheck.CodeAnalysis.WriteFile.ABSPATHDetected -- writes into a controlled cache dir, not web-root.
            }

            $rewritten = str_replace($face['url'], $this->baseUrl . '/' . $relPath, $face['raw']);
            $blocks[]  = ($face['subset'] !== null ? "/* {$face['subset']} */\n" : '') . $rewritten;
            $files[]   = $relPath;
        }

        $cssRelPath = $familySlug . '/' . $familySlug . '.css';
        file_put_contents($familyDir . '/' . $familySlug . '.css', implode("\n", $blocks));

        $this->storage->registerFamily($familySlug, [
            'css'        => $cssRelPath,
            'files'      => $files,
            'subsets'    => $subsets,
            'fetched_at' => time(),
        ]);
    }

    /**
     * Whether a parsed @font-face subset should be kept. An empty selection or
     * an unknown subset (null, or a non-subset-shaped comment such as a variable
     * font's `[1]` axis marker) is always kept - only real, deselected subset
     * names are dropped.
     *
     * @param list<string> $selected
     */
    private function subsetAllowed(?string $subset, array $selected): bool
    {
        if ($selected === [] || $subset === null) {
            return true;
        }
        if (!preg_match('/^[a-z]+(?:-[a-z]+)*$/', $subset)) {
            return true;
        }
        return in_array($subset, $selected, true);
    }

    private function slugifySubset(string $subset): string
    {
        return preg_replace('/[^a-z0-9-]+/', '-', strtolower($subset)) ?? '';
    }

    /**
     * Public URL to the cached CSS for $familySlug, or null when not cached.
     */
    public function getLocalCssUrl(string $familySlug): ?string
    {
        $entry = $this->storage->getFamilyEntry($familySlug);
        if ($entry === null) {
            return null;
        }
        return $this->baseUrl . '/' . $entry['css'];
    }

    /**
     * One preload-candidate woff2 URL per family in $familySlugs: the variant
     * most likely to paint first - normal style, latin subset, weight nearest
     * 400. Preloading the raw first file would target whatever subset/weight
     * Google happened to list first (often an italic or a non-latin subset),
     * which the page never paints with.
     *
     * @param list<string> $familySlugs
     * @return list<string>
     */
    public function getPreloadUrls(array $familySlugs): array
    {
        $out = [];
        foreach ($familySlugs as $slug) {
            $entry = $this->storage->getFamilyEntry($slug);
            if ($entry === null || ($entry['files'] ?? []) === []) {
                continue;
            }
            $best = $this->pickPreloadFile($entry['files']);
            if ($best !== null) {
                $out[] = $this->baseUrl . '/' . $best;
            }
        }
        return $out;
    }

    /**
     * @param list<string> $files
     */
    private function pickPreloadFile(array $files): ?string
    {
        $candidates = [];
        foreach ($files as $rel) {
            if (!preg_match('#(?:^|/)(?:([a-z-]+)-)?(\d+)-(normal|italic)\.woff2$#', $rel, $m)) {
                continue;
            }
            $candidates[] = [
                'rel'    => $rel,
                'subset' => $m[1] ?? '',
                'weight' => (int) $m[2],
                'style'  => $m[3],
            ];
        }
        if ($candidates === []) {
            return $files[0];
        }
        usort($candidates, static function (array $a, array $b): int {
            if ($a['style'] !== $b['style']) {
                return $a['style'] === 'normal' ? -1 : 1;
            }
            $aLatin = $a['subset'] === 'latin' ? 0 : 1;
            $bLatin = $b['subset'] === 'latin' ? 0 : 1;
            if ($aLatin !== $bLatin) {
                return $aLatin <=> $bLatin;
            }
            return abs($a['weight'] - 400) <=> abs($b['weight'] - 400);
        });
        return $candidates[0]['rel'];
    }

    public function flush(): void
    {
        $this->storage->flush();
    }
}
