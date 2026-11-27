<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary;

use JkdToolkit\Core\Container;

/**
 * Answers the Customizer's font seams with the Fonts Library:
 * `jkd-toolkit/customizer/font_items` (the picker's family list) and
 * `jkd-toolkit/customizer/font_install` (installing a family from a style kit).
 */
final class CustomizerFontBridge
{
    public function __construct(private readonly Container $container) {}

    /**
     * The picker list: an earlier answer's items, the library's families, then the
     * native WordPress fonts (read with the library's richer metadata in place of the
     * Customizer's own reader).
     *
     * @param  mixed $items Null, or an earlier subscriber's list.
     * @return list<array<string, mixed>>
     */
    public function items(mixed $items): array
    {
        $library = $this->container->make(FontLibraryService::class);

        return array_merge(
            is_array($items) ? array_values($items) : [],
            array_values($library->listDetailed()),
            array_values($library->nativeWordPressItems()),
        );
    }

    /**
     * Install one family and slice its file downloads: a family across several
     * subsets, weights and styles is dozens of files, and doing them in one request
     * would outrun the server's read timeout. The caller polls with the same payload
     * until `complete`, and cron finishes the job even if nobody does.
     *
     * @param  list<string> $variants
     * @param  list<string> $subsets
     * @return array<string, mixed> The JSON success payload (an earlier answer passes through).
     */
    public function install(mixed $handled, string $family, string $source, array $variants, array $subsets): array
    {
        if (is_array($handled)) {
            return $handled;
        }

        $slug = DTO\FontFamily::slugify($family);
        if (!\JkdToolkit\Fonts::install($slug, $variants, $subsets)) {
            wp_send_json_error(['message' => __('The font is not available in the Fonts Library.', 'jkd-toolkit')], 422);
        }

        $progress = FontEnqueueService::cacheOneFamily($this->container, $slug, 20.0)
            ?? ['complete' => true, 'done' => 0, 'total' => 0, 'remaining' => 0];

        return [
            'installed' => true,
            'via'       => 'library',
            'complete'  => $progress['complete'],
            'done'      => $progress['done'],
            'total'     => $progress['total'],
            'remaining' => $progress['remaining'],
        ];
    }
}
