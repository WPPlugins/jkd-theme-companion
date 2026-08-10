<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary;

use JkdToolkit\Modules\FontsLibrary\Storage\FontUploadStorage;

/**
 * Registers self-hosted font files declared in `jkd.config.php` under
 * `fonts_library.custom_fonts` - the "drop woff2 files in a folder + describe
 * them inline" path (no ZIP, no upload UI).
 *
 * Each descriptor points at a folder of font files plus a manifest mapping
 * weight/style -> filename. Files that exist on disk are registered into the
 * same store the upload UI writes to ({@see FontUploadStorage}), so they appear
 * in the library exactly like uploaded fonts.
 *
 * Descriptor shape:
 *   [
 *     'dir'      => '/abs/path/to/fonts',          // where the files live
 *     'url'      => 'https://site/.../fonts',       // public base URL for that dir
 *     'manifest' => [
 *       'family'   => 'Acme Display',
 *       'variants' => [
 *         ['weight' => 400, 'style' => 'normal', 'file' => 'acme-400.woff2'],
 *         ['weight' => 700, 'style' => 'normal', 'file' => 'acme-700.woff2'],
 *       ],
 *     ],
 *   ]
 *
 * Idempotent: a variant already present (same weight+style+url+path) is skipped,
 * so calling this on every boot does not churn the option row.
 */
class CustomFontFolderService
{
    private const VALID_WEIGHTS = [100, 200, 300, 400, 500, 600, 700, 800, 900];
    private const VALID_STYLES  = ['normal', 'italic'];

    /** @var \Closure(string $path): bool */
    private \Closure $fileExists;

    public function __construct(
        private readonly FontUploadStorage $storage,
        ?\Closure $fileExists = null,
    ) {
        $this->fileExists = $fileExists ?? static fn(string $path): bool => is_file($path);
    }

    /**
     * Register every descriptor in a list. Returns the total count of variants
     * newly written.
     *
     * @param list<array<string, mixed>> $descriptors
     */
    public function registerAll(array $descriptors): int
    {
        $total = 0;
        foreach ($descriptors as $descriptor) {
            if (is_array($descriptor)) {
                $total += $this->registerFromConfig($descriptor);
            }
        }
        return $total;
    }

    /**
     * Register one folder descriptor. Returns the count of variants newly
     * written (missing files / invalid variants / already-present variants are
     * skipped and not counted).
     *
     * @param array<string, mixed> $descriptor
     */
    public function registerFromConfig(array $descriptor): int
    {
        $dir      = isset($descriptor['dir']) ? rtrim((string) $descriptor['dir'], '/') : '';
        $url      = isset($descriptor['url']) ? rtrim((string) $descriptor['url'], '/') : '';
        $manifest = isset($descriptor['manifest']) && is_array($descriptor['manifest'])
            ? $descriptor['manifest']
            : [];

        $family   = trim((string) ($manifest['family'] ?? ''));
        $variants = isset($manifest['variants']) && is_array($manifest['variants'])
            ? $manifest['variants']
            : [];

        if ($family === '' || $dir === '' || $url === '' || $variants === []) {
            return 0;
        }

        $slug    = $this->slugify($family);
        $written = 0;

        foreach ($variants as $variant) {
            if (!is_array($variant)) {
                continue;
            }

            $weight = (int) ($variant['weight'] ?? 0);
            $style  = (string) ($variant['style'] ?? '');
            $file   = (string) ($variant['file'] ?? '');

            if ($file === ''
                || !in_array($weight, self::VALID_WEIGHTS, true)
                || !in_array($style, self::VALID_STYLES, true)
            ) {
                continue;
            }

            $filePath = $dir . '/' . ltrim($file, '/');
            if (!($this->fileExists)($filePath)) {
                continue;
            }

            $entry = [
                'weight'    => $weight,
                'style'     => $style,
                'file_url'  => $url . '/' . ltrim($file, '/'),
                'file_path' => $filePath,
            ];

            if ($this->alreadyRegistered($slug, $entry)) {
                continue;
            }

            $this->storage->addVariant($slug, $family, $entry);
            $written++;
        }

        return $written;
    }

    /**
     * @param array{weight: int, style: string, file_url: string, file_path: string} $entry
     */
    private function alreadyRegistered(string $slug, array $entry): bool
    {
        $family = $this->storage->get($slug);
        if ($family === null || !isset($family['variants']) || !is_array($family['variants'])) {
            return false;
        }

        foreach ($family['variants'] as $existing) {
            if (($existing['weight'] ?? null) === $entry['weight']
                && ($existing['style'] ?? null) === $entry['style']
                && ($existing['file_url'] ?? null) === $entry['file_url']
                && ($existing['file_path'] ?? null) === $entry['file_path']
            ) {
                return true;
            }
        }

        return false;
    }

    private function slugify(string $name): string
    {
        $name = strtolower($name);
        $name = (string) preg_replace('/[^a-z0-9]+/', '-', $name);
        return trim($name, '-');
    }
}
