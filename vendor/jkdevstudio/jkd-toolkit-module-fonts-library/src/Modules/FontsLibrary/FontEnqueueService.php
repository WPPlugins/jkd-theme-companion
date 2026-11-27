<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary;

use JkdToolkit\Modules\FontsLibrary\DTO\FontFamily;
use JkdToolkit\Modules\FontsLibrary\DTO\FontVariant;
use JkdToolkit\Modules\FontsLibrary\Storage\FontUsageStorage;

/**
 * FontEnqueueService
 *
 * Enqueues the minimal set of font-loading stylesheets needed by the fonts
 * currently in use (tracked by FontUsageStorage) on `wp_enqueue_scripts`, the
 * WordPress-correct way - no hand-printed <link>/<style> tags in wp_head.
 *
 * Strategy per source (all via wp_enqueue_style / wp_add_inline_style):
 *  - google  > one enqueued stylesheet from fonts.googleapis.com/css2 (or, when
 *              self-hosting is on, the cached CSS - inlined when small, else
 *              one stylesheet per family)
 *  - typekit > Adobe Fonts stylesheet from use.typekit.net/{kit_id}.css
 *  - custom  > @font-face CSS attached inline to an empty registered handle
 *  - system  > nothing (system fonts need no loading)
 *
 * Preload hints (<link rel="preload">) are a resource hint, not a stylesheet,
 * so they are printed on wp_head - they cannot be expressed via wp_enqueue_style.
 *
 * The service receives a FontLibraryService so it can resolve slug > FontFamily.
 */
class FontEnqueueService
{
    /**
     * @param \Closure(): array{load_locally: bool, preload: bool}|null $settingsProvider
     *        Returns the local-cache settings on demand. Null disables local caching
     *        regardless of the cache service being injected (tests).
     */
    public function __construct(
        private readonly FontUsageStorage $usageStorage,
        private readonly FontLibraryService $libraryService,
        private readonly string $typekitKitId = '',
        private readonly ?LocalFontsCacheService $cache = null,
        private readonly ?\Closure $settingsProvider = null,
    ) {}

    /** Cron hook that finishes a family the render path did not have time for. */
    public const CACHE_EVENT = 'jkd-toolkit/fonts/cache_family';

    /**
     * Cached family CSS up to this size is inlined into the page instead of
     * linked: a few @font-face rules cost less than one render-blocking request.
     */
    private const INLINE_CSS_MAX = 4096;

    /** How long an incomplete inline download pass is not retried on page views. */
    private const INLINE_PAUSE = 900;

    public function register(): void
    {
        add_action('wp_enqueue_scripts', [$this, 'enqueueFonts'], 5);
        // Finish caching out of band. A page render pays a few seconds at most
        // (see LocalFontsCacheService::DEFAULT_BUDGET); whatever is left is
        // downloaded here, where no one is waiting for a response.
        add_action(self::CACHE_EVENT, [$this, 'cacheFamilyInBackground'], 10, 4);
        add_action('wp_head', [$this, 'outputPreloadHints'], 1);
        // Block-editor canvas: load the same fonts inside the editor iframe so the
        // selected typefaces render while editing, mirroring the front-end.
        add_action('enqueue_block_assets', [$this, 'enqueueEditorFonts']);
    }

    public function enqueueFonts(): void
    {
        $this->emitUsedFonts();
    }

    /**
     * Load the used fonts into the block-editor canvas. `enqueue_block_assets`
     * also fires on the front-end, where `enqueueFonts()` (`wp_enqueue_scripts`)
     * already runs - so this is gated to the admin/editor context to avoid
     * double-enqueuing the same handles.
     */
    public function enqueueEditorFonts(): void
    {
        if (!function_exists('is_admin') || !is_admin()) {
            return;
        }
        $this->emitUsedFonts();
    }

    private function emitUsedFonts(): void
    {
        $usedSlugs = $this->usageStorage->getUsedSlugs();
        if (empty($usedSlugs)) {
            return;
        }

        try {
            $library = $this->libraryService->list();
        } catch (\Throwable) {
            return;
        }

        /** @var array<string, FontFamily> $google keyed by slug */
        $google = [];
        $hasTypekit = false;
        /** @var list<FontFamily> $custom */
        $custom = [];

        foreach ($usedSlugs as $slug) {
            if (!isset($library[$slug])) {
                continue;
            }
            $family = $library[$slug];
            match ($family->source) {
                'google'  => ($google[$slug] = $family),
                'typekit' => ($hasTypekit = true),
                'custom'  => ($custom[] = $family),
                default   => null,     // system: no enqueue needed
            };
        }

        $loadLocally = $this->loadLocally();

        if (!empty($google)) {
            if ($loadLocally && $this->cache !== null) {
                $this->enqueueLocalGoogle($google);
            } else {
                wp_enqueue_style('jkd-toolkit-fonts-google', $this->buildGoogleUrl(array_values($google)), [], defined('JKD_TOOLKIT_VERSION') ? JKD_TOOLKIT_VERSION : '1.0.0');
            }
        }

        if ($hasTypekit && $this->typekitKitId !== '') {
            wp_enqueue_style('jkd-toolkit-fonts-typekit', $this->buildTypekitUrl(), [], defined('JKD_TOOLKIT_VERSION') ? JKD_TOOLKIT_VERSION : '1.0.0');
        }

        if (!empty($custom)) {
            $css = $this->buildCustomFontFace($custom);
            if ($css !== '') {
                // No external stylesheet: register an empty handle and hang the
                // @font-face CSS off it via wp_add_inline_style.
                wp_register_style('jkd-toolkit-fonts-custom', false, [], defined('JKD_TOOLKIT_VERSION') ? JKD_TOOLKIT_VERSION : '1.0.0');
                wp_enqueue_style('jkd-toolkit-fonts-custom');
                wp_add_inline_style('jkd-toolkit-fonts-custom', $css);
            }
        }
    }

    /**
     * Emit <link rel="preload" as="font"> hints for every cached family
     * currently in use. No-op unless local-caching + preload are both on
     * AND a cache service is injected.
     */
    public function outputPreloadHints(): void
    {
        if ($this->cache === null || !$this->loadLocally() || !$this->preload()) {
            return;
        }

        $usedSlugs = $this->usageStorage->getUsedSlugs();
        if ($usedSlugs === []) {
            return;
        }

        $urls = $this->cache->getPreloadUrls($usedSlugs);
        // phpcs:disable WordPress.Security.EscapeOutput.OutputNotEscaped
        foreach ($urls as $url) {
            echo sprintf(
                '<link rel="preload" as="font" type="font/woff2" crossorigin href="%s">' . "\n",
                esc_url($url)
            );
        }
        // phpcs:enable WordPress.Security.EscapeOutput.OutputNotEscaped
    }

    /**
     * Load each Google family from the local cache: small CSS is inlined, the
     * rest is one stylesheet per family, falling back to the remote URL when the
     * cache fetch fails.
     *
     * @param array<string, FontFamily> $families slug-keyed
     */
    private function enqueueLocalGoogle(array $families): void
    {
        foreach ($families as $slug => $family) {
            $remoteUrl = self::buildGoogleSingleFamilyUrl($family);

            // $family comes from list() (already restricted to the stored
            // selection), so $family->subsets is exactly the subsets to keep.
            //
            // Budgeted: a family is ~90 files across five subsets and nine
            // weights, and downloading them inline is how a page render ends up
            // past `fastcgi_read_timeout` holding a dead FPM worker. This pass
            // takes its few seconds and schedules the rest.
            //
            // An incomplete pass also pauses the inline attempt for a few minutes:
            // when Google hangs, or the host blocks outbound requests, every page
            // view would otherwise wait out the download timeout. The cron job
            // keeps filling the family in meanwhile.
            $paused = 'jkd_toolkit_fonts_inline_paused_' . $slug;
            if (get_transient($paused) === false) {
                $progress = $this->cache->fetchAndStore($slug, $family->family, $remoteUrl, $family->subsets);
                if (($progress['complete'] ?? true) !== true) {
                    set_transient($paused, 1, self::INLINE_PAUSE);
                    $this->scheduleCacheCompletion($slug, $family->family, $remoteUrl, $family->subsets);
                }
            }

            $inline = $this->cache->getLocalCssIfSmall($slug, self::INLINE_CSS_MAX);
            if ($inline !== null) {
                if (!wp_style_is('jkd-toolkit-fonts-local', 'registered')) {
                    wp_register_style('jkd-toolkit-fonts-local', false, [], defined('JKD_TOOLKIT_VERSION') ? JKD_TOOLKIT_VERSION : '1.0.0');
                }
                wp_enqueue_style('jkd-toolkit-fonts-local');
                wp_add_inline_style('jkd-toolkit-fonts-local', $inline);
                continue;
            }

            $localUrl = $this->cache->getLocalCssUrl($slug);
            // Fetch failed -> fall back to the remote URL so the page still
            // renders with the intended font.
            wp_enqueue_style('jkd-toolkit-fonts-google-' . $slug, $localUrl ?? $remoteUrl, [], defined('JKD_TOOLKIT_VERSION') ? JKD_TOOLKIT_VERSION : '1.0.0');
        }
    }

    /**
     * Queue the remaining faces for the next cron tick. Idempotent: WordPress
     * refuses a duplicate single event with the same hook AND args, so a busy
     * site does not stack one job per page view.
     *
     * @param list<string> $subsets
     */
    private function scheduleCacheCompletion(string $slug, string $familyName, string $remoteUrl, array $subsets): void
    {
        if (!function_exists('wp_next_scheduled') || !function_exists('wp_schedule_single_event')) {
            return;
        }

        $args = [$slug, $familyName, $remoteUrl, $subsets];
        if (wp_next_scheduled(self::CACHE_EVENT, $args) !== false) {
            return;
        }

        wp_schedule_single_event(time() + 30, self::CACHE_EVENT, $args);
    }

    /**
     * Cron worker: keep going until the family is complete or the budget runs out.
     * A site with cron disabled still converges - each page render does its own
     * slice - so this is the fast path, not the only one.
     *
     * @param list<string> $subsets
     */
    public function cacheFamilyInBackground(string $slug, string $familyName, string $remoteUrl, array $subsets): void
    {
        if ($this->cache === null || !$this->loadLocally()) {
            return;
        }

        // A generous budget: nobody is waiting on a cron request, but it still
        // ends rather than running until the process is killed.
        $progress = $this->cache->fetchAndStore($slug, $familyName, $remoteUrl, $subsets, 45.0);

        if (($progress['complete'] ?? true) !== true) {
            $this->scheduleCacheCompletion($slug, $familyName, $remoteUrl, $subsets);
        }
    }

    /**
     * Run ONE budgeted caching slice for a single library family, resolving
     * everything it needs from the container.
     *
     * The explicit install path (the style-kit AJAX handler) needs the same
     * sliced work as the render path, but has no service instance to hand - and
     * duplicating the URL building there is how the two would come to disagree
     * about which subsets a family was cached for. Returns null when local
     * caching is not in play ("Load fonts locally" is off, or the family is not
     * a Google one): the family is served remotely, so there is nothing to
     * download.
     *
     * @return array{done:int,total:int,remaining:int,complete:bool}|null
     */
    public static function cacheOneFamily(\JkdToolkit\Core\Container $container, string $slug, float $budgetSeconds): ?array
    {
        if (!$container->make(self::class)->loadLocally()) {
            return null;
        }

        $library = $container->make(FontLibraryService::class);
        $family  = $library->list()[$slug] ?? null;
        if ($family === null || $family->source !== 'google') {
            return null;
        }

        $remote   = self::buildGoogleSingleFamilyUrl($family);
        $cache    = $container->make(LocalFontsCacheService::class);
        $progress = $cache->fetchAndStore($slug, $family->family, $remote, $family->subsets, $budgetSeconds);

        if ($progress['complete'] !== true && function_exists('wp_schedule_single_event')) {
            $args = [$slug, $family->family, $remote, $family->subsets];
            if (!function_exists('wp_next_scheduled') || wp_next_scheduled(self::CACHE_EVENT, $args) === false) {
                wp_schedule_single_event(time() + 30, self::CACHE_EVENT, $args);
            }
        }

        return $progress;
    }

    private static function buildGoogleSingleFamilyUrl(FontFamily $family): string
    {
        return 'https://fonts.googleapis.com/css2?family=' . self::buildGoogleFamilyParam($family) . '&display=swap';
    }

    private function loadLocally(): bool
    {
        if ($this->settingsProvider === null) {
            return false;
        }
        $settings = ($this->settingsProvider)();
        return !empty($settings['load_locally']);
    }

    private function preload(): bool
    {
        if ($this->settingsProvider === null) {
            return false;
        }
        $settings = ($this->settingsProvider)();
        return !empty($settings['preload']);
    }

    /**
     * @param list<FontFamily> $families
     */
    private function buildGoogleUrl(array $families): string
    {
        $families = array_map(
            fn(FontFamily $f) => self::buildGoogleFamilyParam($f),
            $families
        );
        $query = 'family=' . implode('&family=', $families) . '&display=swap';
        return 'https://fonts.googleapis.com/css2?' . $query;
    }

    private static function buildGoogleFamilyParam(FontFamily $family): string
    {
        $name = str_replace(' ', '+', $family->family);
        if (empty($family->variants)) {
            return $name;
        }
        if ($family->variable && $family->axes !== []) {
            return $name . ':' . self::buildCss2VariableSpec($family);
        }
        return $name . ':' . self::buildCss2AxisSpec($family->variants);
    }

    /**
     * Build the CSS2 spec that asks for the family's VARIABLE file: every axis
     * it declares, each at its full range (`opsz,wdth,wght@12..96,75..100,200..800`).
     *
     * Enumerated weights (`wght@400;700`) make Google answer with one static
     * instance per weight - no `fvar` table, so `font-stretch` and
     * `font-variation-settings` have no axis to move. A RANGE is what flips the
     * response to the variable file, and every axis has to be in the spec: one
     * left out comes back pinned at its default.
     *
     * The ranges come from catalog metadata and are never guessed - an out-of-range
     * request is a 400, and families share one stylesheet URL, so a single bad
     * range drops every font on the page.
     *
     * Axis tags sort by plain byte order, which is what Google's own metadata
     * uses. `ital` leads as a tuple dimension (0/1), not a range, when the
     * selection carries italics.
     */
    private static function buildCss2VariableSpec(FontFamily $family): string
    {
        $axes = $family->axes;
        ksort($axes, SORT_STRING);

        $tags   = array_keys($axes);
        $ranges = [];
        foreach ($axes as $range) {
            $ranges[] = $range[0] . '..' . $range[1];
        }

        $hasItalic  = false;
        $hasUpright = false;
        foreach ($family->variants as $variant) {
            if ($variant->style === 'italic') {
                $hasItalic = true;
            } else {
                $hasUpright = true;
            }
        }

        if (!$hasItalic) {
            return implode(',', $tags) . '@' . implode(',', $ranges);
        }

        $legs = [];
        if ($hasUpright) {
            $legs[] = '0,' . implode(',', $ranges);
        }
        $legs[] = '1,' . implode(',', $ranges);

        return 'ital,' . implode(',', $tags) . '@' . implode(';', $legs);
    }

    /**
     * Build a Google Fonts CSS2 axis spec from variants.
     *
     * Pure-weight families produce `wght@100;400;700` (axis declared once,
     * weights ascending, deduped). Mixed-italic families produce
     * `ital,wght@0,400;0,700;1,400;1,700` (tuples sorted by italic, then weight).
     *
     * Google CSS2 returns only the family default when given a malformed spec -
     * that is the root cause of weights silently not loading.
     *
     * @param list<FontVariant> $variants
     */
    private static function buildCss2AxisSpec(array $variants): string
    {
        $hasItalic = false;
        foreach ($variants as $v) {
            if ($v->style === 'italic') {
                $hasItalic = true;
                break;
            }
        }

        if (!$hasItalic) {
            $weights = array_map(fn(FontVariant $v) => $v->weight, $variants);
            $weights = array_values(array_unique($weights));
            sort($weights);
            return 'wght@' . implode(';', $weights);
        }

        $tuples = [];
        foreach ($variants as $v) {
            $tuples[($v->style === 'italic' ? '1,' : '0,') . $v->weight] = true;
        }
        $tuples = array_keys($tuples);
        usort($tuples, function (string $a, string $b): int {
            [$ai, $aw] = explode(',', $a);
            [$bi, $bw] = explode(',', $b);
            return $ai !== $bi ? ((int) $ai <=> (int) $bi) : ((int) $aw <=> (int) $bw);
        });
        return 'ital,wght@' . implode(';', $tuples);
    }

    private function buildTypekitUrl(): string
    {
        return 'https://use.typekit.net/' . rawurlencode($this->typekitKitId) . '.css';
    }

    /**
     * Build the @font-face CSS for custom (uploaded) families. Returns bare CSS
     * (no <style> wrapper) for wp_add_inline_style. Empty when no usable files.
     *
     * @param list<FontFamily> $families
     */
    private function buildCustomFontFace(array $families): string
    {
        $blocks = [];
        foreach ($families as $family) {
            foreach ($family->variants as $variant) {
                if ($variant->fileUrl === '') {
                    continue;
                }
                $blocks[] = sprintf(
                    "@font-face {\n  font-family: '%s';\n  src: url('%s');\n  font-weight: %d;\n  font-style: %s;\n  font-display: swap;\n}",
                    esc_attr($family->family),
                    esc_url($variant->fileUrl),
                    $variant->weight,
                    esc_attr($variant->style),
                );
            }
        }
        if (empty($blocks)) {
            return '';
        }
        return implode("\n", $blocks);
    }
}
