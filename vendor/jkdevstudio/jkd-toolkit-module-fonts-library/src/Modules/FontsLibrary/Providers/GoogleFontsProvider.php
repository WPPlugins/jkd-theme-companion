<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\Providers;

use JkdToolkit\Modules\FontsLibrary\DTO\FontFamily;
use JkdToolkit\Modules\FontsLibrary\DTO\FontVariant;

class GoogleFontsProvider extends AbstractFontProvider
{
    private const ENDPOINT = 'https://www.googleapis.com/webfonts/v1/webfonts';

    private readonly string $catalogPath;

    public function __construct(
        \JkdToolkit\Modules\FontsLibrary\Storage\FontProviderConfigStorage $config,
        ?\Closure $fetcher = null,
        ?string $catalogPath = null,
        private readonly bool $proKeyEnabled = false,
    ) {
        parent::__construct($config, $fetcher);
        $this->catalogPath = $catalogPath ?? __DIR__ . '/../../../../data/google-fonts.json';
    }

    public function slug(): string    { return 'google'; }
    public function label(): string   { return 'Google Fonts'; }

    // Base: keyless local catalog (no API-key input). Pro: an API key may be
    // entered to fetch the full live list, so the provider advertises auth there.
    // fetch() still falls back to the bundled catalog, so it is never blocked.
    public function needsAuth(): bool { return $this->proKeyEnabled; }

    public function isConfigured(): bool
    {
        return true;
    }

    /** @return list<FontFamily> */
    public function fetch(): array
    {
        $key = $this->getApiKey();
        if ($key === '') {
            // Keyless: serve the curated, bundled Google catalog (metadata only;
            // files resolve at install time via the self-host / local-cache path).
            return (new BundledGoogleCatalog($this->catalogPath))->families();
        }

        $url  = self::ENDPOINT . '?' . http_build_query(['key' => $key, 'capability' => 'WOFF2']);
        $body = ($this->fetcher)($url);
        $data = json_decode($body, true);
        if (!is_array($data)) {
            throw new ProviderException('Google Fonts: invalid JSON');
        }
        if (isset($data['error'])) {
            throw new ProviderException(esc_html('Google Fonts: ' . ($data['error']['message'] ?? 'unknown error')));
        }

        $families = [];
        foreach (($data['items'] ?? []) as $item) {
            $variants = [];
            foreach (($item['variants'] ?? []) as $variantString) {
                [$weight, $style] = self::parseVariantString((string) $variantString);
                // Google's `files` map uses the same keys as `variants` entries.
                $fileKey          = (string) $variantString;
                $variants[]       = new FontVariant(
                    weight:  $weight,
                    style:   $style,
                    fileUrl: (string) ($item['files'][$fileKey] ?? ''),
                );
            }
            $families[] = new FontFamily(
                family:   (string) $item['family'],
                source:   'google',
                category: (string) ($item['category'] ?? ''),
                variants: $variants,
                subsets:  $item['subsets'] ?? [],
            );
        }
        return $families;
    }

    /** @return array{0:int,1:string} */
    private static function parseVariantString(string $variant): array
    {
        if ($variant === 'regular')        { return [400, 'normal']; }
        if ($variant === 'italic')         { return [400, 'italic']; }
        if (preg_match('/^(\d{3})italic$/', $variant, $m)) {
            return [(int) $m[1], 'italic'];
        }
        if (preg_match('/^(\d{3})$/', $variant, $m)) {
            return [(int) $m[1], 'normal'];
        }
        // Fallback for unknown shapes
        return [400, 'normal'];
    }

    private function getApiKey(): string
    {
        return (string) $this->getConfig('api_key', '');
    }
}
