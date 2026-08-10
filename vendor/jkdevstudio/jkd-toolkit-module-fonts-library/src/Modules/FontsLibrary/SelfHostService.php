<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary;

use JkdToolkit\Modules\FontsLibrary\DTO\FontFamily;
use JkdToolkit\Modules\FontsLibrary\DTO\FontVariant;
use JkdToolkit\Modules\FontsLibrary\Storage\FontLibraryStorage;
use JkdToolkit\Services\UploadsPaths;

/**
 * SelfHostService - per-family explicit self-host pipeline.
 *
 * NOTE: Site-wide automatic local caching driven by the
 * `load_locally` setting is a separate service (LocalFontsCacheService) that
 * operates on raw Google CSS URLs (CSS parse -> woff2 fetch -> URL rewrite) and
 * manages its own manifest. Kept distinct because the two solve different
 * problems: this one downloads families ALREADY in the library; the cache
 * service intercepts arbitrary Google CSS URLs at enqueue time.
 *
 * Downloads Google Fonts files locally so they can be served from the same
 * origin. When self-hosting is enabled the FontEnqueueService must swap the
 * Google CDN link for local @font-face blocks, which this service provides.
 *
 * Usage:
 *   1. Call download(FontFamily) to fetch the woff2 files and persist paths.
 *   2. FontEnqueueService checks isSelfHosted($slug) and uses local URLs.
 *
 * File layout: {uploads_basedir}/<theme-slug>/fonts/google/{family-slug}/{weight}{-italic}.woff2
 *
 * The $downloader closure wraps wp_remote_get+file_put_contents so it is
 * injectable for testing without hitting the network.
 */
class SelfHostService
{
    /**
     * @param \Closure(string $url): string|false $downloader Returns raw bytes or false on failure.
     * @param \Closure(): array{basedir: string, baseurl: string} $uploadsDir
     */
    public function __construct(
        private readonly FontLibraryStorage $storage,
        private readonly \Closure $downloader,
        private readonly \Closure $uploadsDir,
    ) {}

    /**
     * Download all variants of a Google Fonts family and store local URLs in library storage.
     *
     * @throws \RuntimeException When a variant download fails.
     */
    public function download(FontFamily $family): void
    {
        if ($family->source !== 'google') {
            throw new \InvalidArgumentException('SelfHostService only supports Google Fonts families.');
        }

        ['basedir' => $basedir, 'baseurl' => $baseurl] = ($this->uploadsDir)();
        $dirSlug  = $family->slug;
        $fontsDir = UploadsPaths::subdir('fonts');
        $dir      = "{$basedir}/{$fontsDir}/google/{$dirSlug}";

        if (!is_dir($dir) && !wp_mkdir_p($dir)) {
            throw new \RuntimeException(esc_html("Could not create directory: {$dir}"));
        }

        $updatedVariants = [];

        foreach ($family->variants as $variant) {
            if ($variant->fileUrl === '') {
                // No remote URL to download from - skip.
                $updatedVariants[] = $variant;
                continue;
            }

            $filename = $variant->weight . ($variant->style === 'italic' ? '-italic' : '') . '.woff2';
            $path     = "{$dir}/{$filename}";
            $url      = "{$baseurl}/{$fontsDir}/google/{$dirSlug}/{$filename}";

            if (!file_exists($path)) {
                $bytes = ($this->downloader)($variant->fileUrl);
                if ($bytes === false) {
                    throw new \RuntimeException(esc_html("Failed to download font variant: {$variant->fileUrl}"));
                }
                file_put_contents($path, $bytes);
            }

            $updatedVariants[] = new FontVariant($variant->weight, $variant->style, $url);
        }

        // Persist updated entry with local file URLs.
        $entry = $family->toArray();
        $entry['variants'] = array_map(fn(FontVariant $v) => $v->toArray(), $updatedVariants);
        $this->storage->update($family->slug, $entry);
    }

    /**
     * Check whether a font family has already been self-hosted.
     * Returns true when the stored entry variants have local URLs.
     */
    public function isSelfHosted(string $slug): bool
    {
        $entry = $this->storage->get($slug);
        if ($entry === null) {
            return false;
        }
        foreach ($entry['variants'] ?? [] as $v) {
            if (!empty($v['file_url'])) {
                return true;
            }
        }
        return false;
    }

    /**
     * Remove locally downloaded files for a family.
     */
    public function purge(string $slug): void
    {
        ['basedir' => $basedir] = ($this->uploadsDir)();
        $fontsDir = UploadsPaths::subdir('fonts');
        $dir = "{$basedir}/{$fontsDir}/google/{$slug}";

        if (!is_dir($dir)) {
            return;
        }

        $files = glob("{$dir}/*.woff2") ?: [];
        foreach ($files as $file) {
            wp_delete_file($file);
        }
        @rmdir($dir); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_rmdir -- removing an empty cache dir; WP_Filesystem is overkill here.
    }
}
