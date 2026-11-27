<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\DTO;

/**
 * Immutable font family with one or more variants.
 */
final class FontFamily
{
    public const VALID_SOURCES = \JkdToolkit\Controls\Sanitizers\FontPickerSanitizer::SOURCES;

    public readonly string $slug;

    /**
     * @param list<FontVariant>                        $variants
     * @param list<string>                             $subsets
     * @param array<string, array{0:float|int,1:float|int}> $axes Variable axis ranges, tag => [min, max].
     * @param bool $variable Load the family's variable file instead of one static face per weight.
     */
    public function __construct(
        public readonly string $family,
        public readonly string $source,
        public readonly string $category,
        public readonly array $variants,
        public readonly array $subsets,
        public readonly array $axes = [],
        public readonly bool $variable = false,
    ) {
        if (!in_array($source, self::VALID_SOURCES, true)) {
            throw new \InvalidArgumentException(esc_html("Invalid font source: {$source}"));
        }
        $this->slug = self::slugify($family);
    }

    /**
     * The slug a family name resolves to - public so a provider can key side data by it.
     * A name with no ASCII letter or digit (a Cyrillic or CJK name) gets a stable hash slug, so it
     * still has a library key and an upload folder of its own. The hash ignores case, like the
     * ASCII rule does. StyleKitsService::slugifyFamily() repeats this rule: keep the two identical.
     */
    public static function slugify(string $name): string
    {
        $slug = trim((string) preg_replace('/[^a-z0-9]+/', '-', strtolower($name)), '-');
        if ($slug !== '') {
            return $slug;
        }
        $name = trim($name);
        return 'font-' . substr(md5(function_exists('mb_strtolower') ? mb_strtolower($name, 'UTF-8') : strtolower($name)), 0, 8);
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
            'axes'     => $this->axes,
            'variable' => $this->variable,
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
            axes:     is_array($data['axes'] ?? null) ? $data['axes'] : [],
            variable: !empty($data['variable']),
        );
    }
}
