<?php

declare(strict_types=1);

namespace JkdToolkit\Cli;

use JkdToolkit\Modules\FontsLibrary\FontLibraryService;
use WP_CLI;

/**
 * `wp jkd-toolkit fonts <verb>` - thin adapter over {@see FontLibraryService},
 * the same methods the abilities delegate to.
 */
final class FontsCli
{
    public function __construct(private readonly FontLibraryService $service) {}

    /**
     * Print the installed font families as JSON.
     *
     * ## EXAMPLES
     *     wp jkd-toolkit fonts list
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function list(array $args, array $assoc): void
    {
        WP_CLI::line((string) wp_json_encode(['fonts' => $this->service->listDetailed()]));
    }

    /**
     * Install a font family from the catalog.
     *
     * ## OPTIONS
     *
     * <slug>
     * : The catalog slug, e.g. `inter`.
     *
     * [--variants=<list>]
     * : Comma-separated weights/styles. Defaults to the family's own set.
     *
     * [--subsets=<list>]
     * : Comma-separated subsets, e.g. `latin,cyrillic`.
     *
     * [--variable]
     * : Load the family's variable file instead of a static face per weight.
     * Ignored for families with no variable axes.
     *
     * ## EXAMPLES
     *     wp jkd-toolkit fonts add inter --variants=400,700 --subsets=latin
     *     wp jkd-toolkit fonts add bricolage-grotesque --variable
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function add(array $args, array $assoc): void
    {
        $slug = (string) ($args[0] ?? '');
        if ($slug === '') {
            WP_CLI::error('A font slug is required.');
        }

        $font = $this->service->add(
            $slug,
            $this->csv($assoc['variants'] ?? ''),
            $this->csv($assoc['subsets'] ?? ''),
            isset($assoc['variable']),
        );

        WP_CLI::line((string) wp_json_encode(['font' => $font->toArray()]));
    }

    /**
     * Remove an installed font family.
     *
     * ## OPTIONS
     *
     * <slug>
     * : The installed family slug.
     *
     * ## EXAMPLES
     *     wp jkd-toolkit fonts remove inter
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function remove(array $args, array $assoc): void
    {
        $slug = (string) ($args[0] ?? '');
        if ($slug === '') {
            WP_CLI::error('A font slug is required.');
        }

        $this->service->remove($slug);
        WP_CLI::success(sprintf('Removed %s.', $slug));
    }

    /**
     * @return array<int,string>
     */
    private function csv(string $raw): array
    {
        if (trim($raw) === '') {
            return [];
        }

        return array_values(array_filter(array_map('trim', explode(',', $raw))));
    }
}
