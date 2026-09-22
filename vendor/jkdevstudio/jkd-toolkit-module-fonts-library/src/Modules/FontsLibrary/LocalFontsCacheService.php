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
 * The cache directory layout (under wp-content/uploads/<theme-slug>/fonts/cache/):
 *   <family-slug>/
 *     <family-slug>.css                  # rewritten CSS pointing at local woff2 files
 *     <subset>-<weight>-<style>.woff2    # one file per @font-face block
 *
 * Wired into FontEnqueueService: when `fonts.local_cache.load_locally` is true,
 * each family's CSS URL is funneled through fetchAndStore() (idempotent - skips
 * if already in the manifest) and then served from the local URL.
 *
 * **The work is SLICED, not just idempotent.** A Google family across five
 * subsets, nine weights and two styles is ~90 files; downloading them in one
 * request runs past a typical `fastcgi_read_timeout` and holds an FPM worker
 * until the socket dies - and this used to happen on `wp_enqueue_scripts`, i.e.
 * while rendering a page. Every call now takes a wall-clock BUDGET and returns
 * what is left ({@see fetchAndStore()}), so a request does a few seconds of work
 * and hands the rest back. Resumption is free because a file already on disk is
 * skipped, and the family stays marked incomplete until every face is there - a
 * partially cached family must not short-circuit the next attempt.
 */
final class LocalFontsCacheService
{
    /**
     * @param \Closure(string $url): string|false $downloader Returns raw bytes or false on failure.
     * @param string $baseUrl Public URL pointing at the cache directory (no trailing slash).
     */
    /**
     * Seconds of downloading one call may do before handing the rest back.
     *
     * Five is a page render's share: enough to finish a small family in one go,
     * short enough that nobody waits on it. The explicit install path passes a
     * bigger budget, because there a human IS waiting and a progress bar is
     * moving.
     */
    public const DEFAULT_BUDGET = 5.0;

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
     * Idempotent AND resumable: callers may invoke this every request - it
     * short-circuits when the family is already cached COMPLETE for the same
     * subset selection, and re-builds when the selection changes.
     *
     * Downloading stops when `$budgetSeconds` is spent and the rest is reported
     * back rather than attempted: ~90 faces at a 30s per-file timeout is how a
     * page render ends up past `fastcgi_read_timeout` holding a dead worker. The
     * next call picks up where this one stopped (a file on disk is skipped), and
     * the family is registered `complete => false` until every face has landed.
     *
     * @param  list<string> $subsets Selected subset slugs; empty keeps every subset.
     * @param  float|null   $budgetSeconds Wall-clock budget; {@see DEFAULT_BUDGET}.
     * @return array{done: int, total: int, remaining: int, complete: bool}
     */
    public function fetchAndStore(
        string $familySlug,
        string $familyName,
        string $remoteCssUrl,
        array $subsets = [],
        ?float $budgetSeconds = null,
    ): array {
        $subsets  = array_values($subsets);
        $existing = $this->storage->getFamilyEntry($familySlug);

        // Already done for THIS request. The URL is part of the identity, not just
        // the subsets: turning a family's variable file on rewrites the CSS2 axis
        // spec while the subsets stay the same, and a subsets-only check would keep
        // serving the static faces cached before the switch. An entry from before
        // the URL was recorded has no `url`, so it rebuilds once.
        if ($existing !== null
            && ($existing['subsets'] ?? null) === $subsets
            && ($existing['url'] ?? null) === $remoteCssUrl
            && ($existing['complete'] ?? true) === true
        ) {
            $done = count($existing['files'] ?? []);

            return self::progress($done, $done, true);
        }

        $this->storage->ensureDirExists();
        $familyDir = rtrim($this->storage->getCacheDir(), '/') . '/' . $familySlug;
        if (!is_dir($familyDir) && !wp_mkdir_p($familyDir)) {
            return self::progress(0, 0, false);
        }

        // The source CSS is kept on disk so a RESUMED pass does not re-fetch it.
        // It is small, and re-downloading it on every poll would be a request the
        // slicing exists to avoid.
        $css = $this->readSourceCss($familyDir, $remoteCssUrl, $subsets, $existing);
        if ($css === null) {
            return self::progress(0, 0, false);
        }

        $deadline = microtime(true) + ($budgetSeconds ?? self::DEFAULT_BUDGET);

        $faces  = array_values(array_filter(
            $this->parseCss($css),
            fn(array $face): bool => $this->subsetAllowed($face['subset'], $subsets),
        ));
        $total  = count($faces);
        $blocks = [];
        $files  = [];
        $done   = 0;
        $ranOut = false;

        foreach ($faces as $face) {
            $prefix   = $face['subset'] !== null ? $this->slugifySubset($face['subset']) . '-' : '';
            $filename = sprintf('%s%s-%s.woff2', $prefix, $face['weight'], $face['style']);
            $relPath  = $familySlug . '/' . $filename;
            $absPath  = $familyDir . '/' . $filename;

            if (!is_file($absPath)) {
                // Out of budget: stop BEFORE starting another download rather than
                // after. One 30s-timeout request past the deadline is exactly the
                // overrun this exists to prevent.
                if ($ranOut || microtime(true) >= $deadline) {
                    $ranOut = true;
                    continue;
                }

                $bytes = ($this->downloader)($face['url']);
                if ($bytes === false) {
                    continue;
                }
                file_put_contents($absPath, $bytes); // phpcs:ignore PluginCheck.CodeAnalysis.WriteFile.ABSPATHDetected -- writes into a controlled cache dir, not web-root.
            }

            $rewritten = str_replace($face['url'], $this->baseUrl . '/' . $relPath, $face['raw']);
            $blocks[]  = ($face['subset'] !== null ? "/* {$face['subset']} */\n" : '') . $rewritten;
            $files[]   = $relPath;
            $done++;
        }

        // The CSS is rewritten every pass with the faces that ARE on disk, so a
        // partially cached family already renders the weights it has instead of
        // waiting for the whole set.
        $cssRelPath = $familySlug . '/' . $familySlug . '.css';
        file_put_contents($familyDir . '/' . $familySlug . '.css', implode("\n", $blocks));

        $complete = $done === $total;

        $this->storage->registerFamily($familySlug, [
            'css'        => $cssRelPath,
            'files'      => $files,
            'subsets'    => $subsets,
            'url'        => $remoteCssUrl,
            'complete'   => $complete,
            'total'      => $total,
            'fetched_at' => time(),
        ]);

        return self::progress($done, $total, $complete);
    }

    /**
     * @return array{done: int, total: int, remaining: int, complete: bool}
     */
    private static function progress(int $done, int $total, bool $complete): array
    {
        return [
            'done'      => $done,
            'total'     => $total,
            'remaining' => max(0, $total - $done),
            'complete'  => $complete,
        ];
    }

    /**
     * The family's source CSS: the copy on disk when this is a resumed pass for
     * the same subset selection, else a fresh download (which replaces it).
     *
     * @param array<string, mixed>|null $existing
     */
    private function readSourceCss(string $familyDir, string $remoteCssUrl, array $subsets, ?array $existing): ?string
    {
        $sourcePath  = $familyDir . '/source.css';
        $sameRequest = $existing !== null
            && ($existing['subsets'] ?? null) === $subsets
            && ($existing['url'] ?? null) === $remoteCssUrl;

        if ($sameRequest && is_file($sourcePath)) {
            $cached = file_get_contents($sourcePath);
            if (is_string($cached) && $cached !== '') {
                return $cached;
            }
        }

        $css = ($this->downloader)($remoteCssUrl);
        if ($css === false || $css === '') {
            return null;
        }

        file_put_contents($sourcePath, $css); // phpcs:ignore PluginCheck.CodeAnalysis.WriteFile.ABSPATHDetected -- controlled cache dir.

        return $css;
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

        // A pass that ran out of budget before landing a single face leaves an
        // EMPTY stylesheet. Serving it would render the family in no font at all
        // until a later pass; the caller's fallback (the remote URL) is the right
        // answer while the cache is still empty. A partial-but-non-empty CSS IS
        // served - it carries the weights that made it.
        if (($entry['files'] ?? []) === []) {
            return null;
        }

        return $this->baseUrl . '/' . $entry['css'];
    }

    /**
     * The cached @font-face CSS itself when it is at most $maxBytes, so the
     * caller can inline it instead of adding a render-blocking request. Null when
     * the family is not cached, has no faces yet, or is too big to inline.
     */
    public function getLocalCssIfSmall(string $familySlug, int $maxBytes): ?string
    {
        if ($this->getLocalCssUrl($familySlug) === null) {
            return null;
        }

        $entry = $this->storage->getFamilyEntry($familySlug);
        $path  = $this->storage->getCacheDir() . '/' . $entry['css'];
        $size  = is_file($path) ? filesize($path) : false;
        if ($size === false || $size === 0 || $size > $maxBytes) {
            return null;
        }

        $css = file_get_contents($path); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- local cache file.

        return $css === false ? null : $css;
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
