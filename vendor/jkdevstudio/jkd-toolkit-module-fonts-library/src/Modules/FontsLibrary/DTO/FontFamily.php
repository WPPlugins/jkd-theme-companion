<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\DTO;

/**
 * Immutable font family with one or more variants.
 */
final class FontFamily
{
    public const VALID_SOURCES = ['google', 'typekit', 'custom', 'system', 'wordpress'];

    public readonly string $slug;

    /**
     * @param list<FontVariant> $variants
     * @param list<string>      $subsets
     */
    public function __construct(
        public readonly string $family,
        public readonly string $source,
        public readonly string $category,
        public readonly array $variants,
        public readonly array $subsets,
    ) {
        if (!in_array($source, self::VALID_SOURCES, true)) {
            throw new \InvalidArgumentException(esc_html("Invalid font source: {$source}"));
        }
        $this->slug = self::slugify($family);
    }

    private static function slugify(string $name): string
    {
        $name = strtolower($name);
        $name = preg_replace('/[^a-z0-9]+/', '-', $name) ?? '';
        return trim($name, '-');
    }

    /** @return array<string, mixed> */
    public function toArray(): array
    {
        return [
            'family'   => $this->family,
            'slug'     => $this->slug,
            'source'   => $this->source,
            'category' => $this->category,
            'subsets'  => $this->subsets,
            'variants' => array_map(fn(FontVariant $v) => $v->toArray(), $this->variants),
        ];
    }

    /** @param array<string, mixed> $data */
    public static function fromArray(array $data): self
    {
        $variants = array_map(
            fn(array $v) => FontVariant::fromArray($v),
            $data['variants'] ?? []
        );
        return new self(
            family:   (string) $data['family'],
            source:   (string) $data['source'],
            category: (string) ($data['category'] ?? ''),
            variants: $variants,
            subsets:  $data['subsets'] ?? [],
        );
    }
}
