<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\Storage;

/**
 * Filesystem wrapper for the local fonts cache manifest.
 *
 * Stores `manifest.json` inside the cache directory
 * (`wp-content/uploads/<theme-slug>/fonts/cache/`). Each family entry tracks the
 * rewritten CSS file path and the woff2 file paths (both relative to the cache
 * directory), the subset selection and source URL it was built for, whether
 * every face has landed, and the fetch timestamp.
 *
 * Pure filesystem; HTTP and CSS parsing live in LocalFontsCacheService.
 */
final class LocalFontsCacheStorage
{
    /**
     * Uploads sub-directory of the cache. It must be its OWN folder: flush()
     * removes the whole directory, and uploaded font files live one level up in
     * `fonts/<family-slug>/`.
     */
    public const SUBDIR = 'fonts/cache';

    public function __construct(private readonly string $cacheDir)
    {
    }

    public function getCacheDir(): string
    {
        return $this->cacheDir;
    }

    /**
     * @return array<string, array{css: string, files: list<string>, subsets: list<string>, url: string, complete: bool, total: int, fetched_at: int}>
     */
    public function getManifest(): array
    {
        $path = $this->manifestPath();
        if (!is_file($path)) {
            return [];
        }
        $raw = \JkdToolkit\Support\Filesystem::read($path) ?? false;
        if ($raw === false) {
            return [];
        }
        $decoded = json_decode($raw, true);
        return is_array($decoded) ? $decoded : [];
    }

    /**
     * @param array{css: string, files: list<string>, subsets: list<string>, url: string, complete: bool, total: int, fetched_at: int} $entry
     */
    public function registerFamily(string $familySlug, array $entry): void
    {
        $manifest               = $this->getManifest();
        $manifest[$familySlug]  = $entry;
        $this->writeManifest($manifest);
    }

    /**
     * @return array{css: string, files: list<string>, subsets: list<string>, url: string, complete: bool, total: int, fetched_at: int}|null
     */
    public function getFamilyEntry(string $familySlug): ?array
    {
        return $this->getManifest()[$familySlug] ?? null;
    }

    public function flush(): void
    {
        $this->rrmdir($this->cacheDir);
        $this->ensureDirExists();
    }

    public function ensureDirExists(): void
    {
        if (!is_dir($this->cacheDir)) {
            wp_mkdir_p($this->cacheDir);
        }
    }

    private function manifestPath(): string
    {
        return rtrim($this->cacheDir, '/') . '/manifest.json';
    }

    /**
     * @param array<string, mixed> $manifest
     */
    private function writeManifest(array $manifest): void
    {
        $this->ensureDirExists();
        \JkdToolkit\Support\Filesystem::write(
            $this->manifestPath(),
            (string) json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)
        );
    }

    private function rrmdir(string $dir): void
    {
        if (!is_dir($dir)) {
            return;
        }
        foreach (scandir($dir) ?: [] as $item) {
            if ($item === '.' || $item === '..') {
                continue;
            }
            $path = "$dir/$item";
            is_dir($path) ? $this->rrmdir($path) : wp_delete_file($path);
        }
        @rmdir($dir); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_rmdir -- removing an empty cache dir; WP_Filesystem is overkill here.
    }
}
