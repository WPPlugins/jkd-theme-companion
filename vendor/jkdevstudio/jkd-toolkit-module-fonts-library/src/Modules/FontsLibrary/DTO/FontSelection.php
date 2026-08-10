<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\DTO;

/**
 * Immutable value object representing a font_picker control selection.
 *
 * Shape stored in Theme Options / Custom Fields:
 *   ['family' => string, 'source' => string, 'variant' => string, 'subsets' => list<string>]
 *
 * `variant` is one weight ('400', '700italic') OR several weights when a family is
 * used at multiple weights (e.g. headings at h1=600 / h6=400) - authored as a comma
 * string ('400,600') or an array (['400','600']), both normalized by the sanitizer to
 * the stored comma string; all listed weights load. `subsets` likewise accepts a
 * comma string or an array. Weights the family lacks are dropped when the family is
 * installed (FontLibraryService::add intersects with the catalog).
 */
final class FontSelection
{
    /**
     * @param list<string> $subsets
     */
    public function __construct(
        public readonly string $family,
        public readonly string $source,
        public readonly string $variant = '400',
        public readonly array $subsets = [],
    ) {
        if ($source !== '' && !in_array($source, FontFamily::VALID_SOURCES, true)) {
            throw new \InvalidArgumentException(esc_html("Invalid font source: {$source}"));
        }
    }

    /** @return array{family: string, source: string, variant: string, subsets: list<string>} */
    public function toArray(): array
    {
        return [
            'family'  => $this->family,
            'source'  => $this->source,
            'variant' => $this->variant,
            'subsets' => $this->subsets,
        ];
    }

    /** @param array<string, mixed> $data */
    public static function fromArray(array $data): self
    {
        $subsets = is_array($data['subsets'] ?? null)
            ? array_values(array_filter(array_map('strval', $data['subsets']), fn(string $s) => $s !== ''))
            : [];

        return new self(
            family:  (string) ($data['family'] ?? ''),
            source:  (string) ($data['source'] ?? 'system'),
            variant: (string) ($data['variant'] ?? '400'),
            subsets: $subsets,
        );
    }
}
