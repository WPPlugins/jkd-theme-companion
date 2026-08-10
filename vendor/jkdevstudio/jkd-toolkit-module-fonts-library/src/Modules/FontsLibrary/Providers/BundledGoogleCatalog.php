<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\Providers;

use JkdToolkit\Modules\FontsLibrary\DTO\FontFamily;
use JkdToolkit\Modules\FontsLibrary\DTO\FontVariant;

/**
 * Loads the bundled, keyless Google Fonts catalog (a curated metadata JSON
 * shipped with the module) into FontFamily DTOs. This lets the catalog show
 * real Google families with NO API key - the live API (full ~1500 list) is
 * still used when a key is configured.
 *
 * The JSON carries metadata only (family / category / variant strings /
 * subsets); actual woff2 files are resolved at install time by the existing
 * self-host / local-cache path, so variants carry an empty file URL here.
 *
 * Pure: no WordPress calls; failures (missing / invalid file) degrade to an
 * empty list rather than throwing.
 */
final class BundledGoogleCatalog
{
    public function __construct(private readonly string $path) {}

    /** @return list<FontFamily> */
    public function families(): array
    {
        if (!is_file($this->path) || !is_readable($this->path)) {
            return [];
        }

        $decoded = json_decode((string) file_get_contents($this->path), true);
        if (!is_array($decoded)) {
            return [];
        }

        $families = [];
        foreach ($decoded as $item) {
            if (!is_array($item) || !isset($item['family'])) {
                continue;
            }

            $variants = [];
            foreach (($item['variants'] ?? ['400']) as $variantString) {
                [$weight, $style] = self::parseVariant((string) $variantString);
                $variants[] = new FontVariant(weight: $weight, style: $style, fileUrl: '');
            }

            $families[] = new FontFamily(
                family:   (string) $item['family'],
                source:   'google',
                category: (string) ($item['category'] ?? ''),
                variants: $variants,
                subsets:  array_values(array_map('strval', (array) ($item['subsets'] ?? []))),
            );
        }

        return $families;
    }

    /**
     * Parse a Google variant token ('regular', 'italic', '700', '400italic')
     * into [weight, style].
     *
     * @return array{0:int,1:string}
     */
    private static function parseVariant(string $variant): array
    {
        if ($variant === 'regular') { return [400, 'normal']; }
        if ($variant === 'italic')  { return [400, 'italic']; }
        if (preg_match('/^(\d{3})italic$/', $variant, $m)) {
            return [(int) $m[1], 'italic'];
        }
        if (preg_match('/^(\d{3})$/', $variant, $m)) {
            return [(int) $m[1], 'normal'];
        }
        return [400, 'normal'];
    }
}
