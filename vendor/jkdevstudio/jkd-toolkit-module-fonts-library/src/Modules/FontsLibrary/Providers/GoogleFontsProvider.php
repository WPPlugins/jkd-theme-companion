<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\Providers;

use JkdToolkit\Modules\FontsLibrary\DTO\FontFamily;
use JkdToolkit\Modules\FontsLibrary\DTO\FontVariant;

class GoogleFontsProvider extends AbstractFontProvider
{
    private const ENDPOINT = 'https://www.googleapis.com/webfonts/v1/webfonts';

    /**
     * Axes the CSS2 API answers with a real variable file. A spec carrying a
     * custom (uppercase) axis comes back as static instances instead, so those
     * are dropped rather than stored and later requested in vain.
     */
    private const SERVICEABLE_AXES = ['opsz', 'slnt', 'wdth', 'wght'];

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

        // `capability` is repeatable: WOFF2 for the file URLs, VF for the `axes`
        // block that tells a variable family from a static one.
        $url  = self::ENDPOINT . '?' . http_build_query(['key' => $key])
            . '&capability=WOFF2&capability=VF';
        $body = ($this->fetcher)($url);
        $data = json_decode($body, true);
        if (!is_array($data)) {
            throw new ProviderException(esc_html__('Google Fonts sent a reply that could not be read.', 'jkd-toolkit'));
        }
        if (isset($data['error'])) {
            throw new ProviderException(esc_html(isset($data['error']['message'])
                /* translators: %s: the error message Google Fonts returned. */
                ? sprintf(__('Google Fonts said: %s', 'jkd-toolkit'), (string) $data['error']['message'])
                : __('Google Fonts did not accept the request.', 'jkd-toolkit')));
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
                axes:     self::parseAxes($item['axes'] ?? []),
            );
        }
        return $families;
    }

    /**
     * Google's VF block ([{tag, start, end}, ...]) as tag => [min, max].
     *
     * @param  mixed $axes
     * @return array<string, array{0:float|int,1:float|int}>
     */
    private static function parseAxes(mixed $axes): array
    {
        if (!is_array($axes)) {
            return [];
        }

        $out = [];
        foreach ($axes as $axis) {
            $tag = is_array($axis) ? (string) ($axis['tag'] ?? '') : '';
            if (!in_array($tag, self::SERVICEABLE_AXES, true)) {
                continue;
            }
            $out[$tag] = [self::num($axis['start'] ?? 0), self::num($axis['end'] ?? 0)];
        }
        ksort($out, SORT_STRING);

        return $out;
    }

    /** Whole numbers stay integers so the CSS2 spec reads `200..800`, not `200.0..800.0`. */
    private static function num(mixed $value): int|float
    {
        $float = (float) $value;
        return $float == (int) $float ? (int) $float : $float;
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
