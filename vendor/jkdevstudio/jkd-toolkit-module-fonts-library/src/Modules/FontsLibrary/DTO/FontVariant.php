<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\DTO;

/**
 * Immutable variant within a font family. Weight follows CSS numeric
 * weights (100..900 in steps of 100). Style is 'normal' or 'italic'.
 */
final class FontVariant
{
    private const VALID_WEIGHTS = [100, 200, 300, 400, 500, 600, 700, 800, 900];
    private const VALID_STYLES  = ['normal', 'italic'];

    public function __construct(
        public readonly int $weight,
        public readonly string $style,
        public readonly string $fileUrl,
    ) {
        if (!in_array($weight, self::VALID_WEIGHTS, true)) {
            throw new \InvalidArgumentException(esc_html("Invalid font weight: {$weight}"));
        }
        if (!in_array($style, self::VALID_STYLES, true)) {
            throw new \InvalidArgumentException(esc_html("Invalid font style: {$style}"));
        }
    }

    /**
     * Google-style label: '400', '400italic', '700italic'.
     */
    public function label(): string
    {
        return $this->style === 'italic'
            ? $this->weight . 'italic'
            : (string) $this->weight;
    }

    /** @return array{weight: int, style: string, file_url: string} */
    public function toArray(): array
    {
        return [
            'weight'   => $this->weight,
            'style'    => $this->style,
            'file_url' => $this->fileUrl,
        ];
    }

    /** @param array{weight: int, style: string, file_url: string} $data */
    public static function fromArray(array $data): self
    {
        return new self($data['weight'], $data['style'], $data['file_url']);
    }
}
