<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary;

use JkdToolkit\Modules\FontsLibrary\DTO\FontFamily;
use JkdToolkit\Modules\FontsLibrary\Storage\FontLibraryStorage;
use JkdToolkit\Modules\FontsLibrary\Storage\FontUploadStorage;
use JkdToolkit\Services\UploadsPaths;

/**
 * Answers `jkd-toolkit/demo_import/install_fonts`: puts a demo pack's fonts into
 * this site's library.
 *
 * Catalog sources (google, system, typekit) go through FontLibraryService::add(),
 * which only succeeds when the family resolves here - a Typekit family on a site
 * without that kit is simply not installed. Custom fonts have no catalog to
 * resolve against, so their files are downloaded into the uploads fonts folder
 * first, laid out exactly like a manual upload, and then added.
 *
 * Not license-gated: custom demo fonts install in the Lite build too.
 */
final class DemoFontsInstaller
{
    private const EXTENSIONS = ['woff2', 'woff', 'ttf', 'otf'];

    /** Leading bytes of each accepted container: WOFF2, WOFF, TrueType (two forms), OpenType. */
    private const SIGNATURES = ['wOF2', 'wOFF', "\x00\x01\x00\x00", 'true', 'OTTO'];

    public function __construct(
        private readonly FontLibraryService $library,
        private readonly FontLibraryStorage $libraryStorage,
        private readonly FontUploadStorage $uploads,
        private readonly FontCatalogService $catalog,
    ) {}

    /**
     * @param array<string, true> $installed Families other callbacks already installed.
     * @param mixed $fonts The pack block: {library: {slug: entry}, files: {slug: [{weight, style, url}]}}.
     * @return array<string, true> $installed plus every pack family now in this library.
     */
    public function install(array $installed, mixed $fonts): array
    {
        $library = is_array($fonts) && is_array($fonts['library'] ?? null) ? $fonts['library'] : [];
        $files   = is_array($fonts) && is_array($fonts['files'] ?? null) ? $fonts['files'] : [];

        foreach ($library as $slug => $entry) {
            if (!is_string($slug) || !is_array($entry)) {
                continue;
            }
            try {
                if ($this->installFamily($slug, $entry, is_array($files[$slug] ?? null) ? $files[$slug] : [])) {
                    $installed[$slug] = true;
                }
            } catch (\Throwable) {
                // One broken family (unknown to the catalog, failed download) must not stop the rest.
            }
        }

        return $installed;
    }

    /**
     * @param array<string, mixed> $entry
     * @param array<mixed>         $files
     * @throws \InvalidArgumentException when the family does not resolve in the catalog
     */
    private function installFamily(string $slug, array $entry, array $files): bool
    {
        if ($this->libraryStorage->has($slug)) {
            return true;
        }

        if (($entry['source'] ?? '') === 'custom') {
            if ($this->uploads->get($slug) === null && !$this->downloadFiles($slug, (string) ($entry['family'] ?? ''), $files)) {
                return false;
            }
            // The custom catalog is cached; add() validates against it.
            $this->catalog->refresh('custom');
        }

        $this->library->add(
            $slug,
            array_values(array_map('strval', is_array($entry['variants'] ?? null) ? $entry['variants'] : [])),
            array_values(array_map('strval', is_array($entry['subsets'] ?? null) ? $entry['subsets'] : [])),
            !empty($entry['variable']),
        );

        return true;
    }

    /**
     * Download a custom family's files into uploads/<theme>/fonts/<slug>/<weight>[-italic].<ext>
     * and record them the way FontUploadService does. True when at least one file landed.
     * A file with a `path` is copied from this site's uploads folder instead of downloaded
     * (a settings migration moving fonts another plugin uploaded here).
     *
     * @param array<mixed> $files
     */
    private function downloadFiles(string $slug, string $family, array $files): bool
    {
        // The slug becomes a directory name, so it has to be exactly what the
        // family name slugifies to (which is also what the custom catalog keys on).
        if ($family === '' || FontFamily::slugify($family) !== $slug) {
            return false;
        }

        if (!function_exists('download_url')) {
            require_once ABSPATH . 'wp-admin/includes/file.php';
        }

        $uploads = wp_upload_dir();
        $subdir  = UploadsPaths::subdir('fonts') . '/' . $slug;
        $dir     = $uploads['basedir'] . '/' . $subdir;
        $written = false;

        foreach ($files as $file) {
            $url    = is_array($file) ? (string) ($file['url'] ?? '') : '';
            $local  = is_array($file) ? (string) ($file['path'] ?? '') : '';
            $weight = is_array($file) ? (int) ($file['weight'] ?? 0) : 0;
            $style  = is_array($file) ? (string) ($file['style'] ?? 'normal') : '';
            $ext    = strtolower(pathinfo($local !== '' ? $local : (string) wp_parse_url($url, PHP_URL_PATH), PATHINFO_EXTENSION));

            if (
                !in_array($ext, self::EXTENSIONS, true)
                || !in_array($style, ['normal', 'italic'], true)
                || $weight < 100 || $weight > 900 || $weight % 100 !== 0
            ) {
                continue;
            }

            $name = $weight . ($style === 'italic' ? '-italic' : '') . '.' . $ext;
            $path = $dir . '/' . $name;
            if ($local !== '') {
                $real = realpath($local);
                $base = realpath($uploads['basedir']);
                $ok   = $real !== false && $base !== false && str_starts_with($real, $base . DIRECTORY_SEPARATOR)
                    && $this->isFontFile($real) && wp_mkdir_p($dir) && copy($real, $path);
            } else {
                $tmp = download_url($url);
                if (is_wp_error($tmp)) {
                    continue;
                }
                $ok = $this->isFontFile($tmp) && wp_mkdir_p($dir) && copy($tmp, $path);
                wp_delete_file($tmp);
            }
            if (!$ok) {
                continue;
            }

            $this->uploads->addVariant($slug, $family, [
                'weight'    => $weight,
                'style'     => $style,
                'file_url'  => $uploads['baseurl'] . '/' . $subdir . '/' . $name,
                'file_path' => $path,
            ]);
            $written = true;
        }

        return $written;
    }

    /** A server answering with an error page still returns 200 and a file; check the bytes. */
    private function isFontFile(string $path): bool
    {
        $head = substr((string) \JkdToolkit\Support\Filesystem::read($path), 0, 4);

        return is_string($head) && in_array($head, self::SIGNATURES, true);
    }
}
