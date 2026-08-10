<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\Storage;

use JkdToolkit\Storage\OptionStorage;

/**
 * Tracks custom uploaded font files per site.
 *
 * Stored under `fonts.uploads` inside the theme's single `<slug>_settings`
 * wp_options row (owned by OptionStorage). Autoload:no.
 *
 * Shape per family (slug => data):
 * [
 *   'acme-display' => [
 *     'family'     => 'Acme Display',
 *     'slug'       => 'acme-display',
 *     'variants'   => [
 *       ['weight' => 400, 'style' => 'normal', 'file_url' => '...', 'file_path' => '...'],
 *     ],
 *     'created_at' => 1715342400,
 *   ],
 * ]
 */
class FontUploadStorage
{
    private const NAMESPACE = 'fonts.uploads';

    private OptionStorage $storage;

    public function __construct(string $slug)
    {
        $this->storage = new OptionStorage($slug);
    }

    /**
     * @return array<string, array<string, mixed>>
     */
    public function getAll(): array
    {
        return $this->storage->namespaceAll(self::NAMESPACE);
    }

    /**
     * @return array<string, mixed>|null
     */
    public function get(string $slug): ?array
    {
        return $this->getAll()[$slug] ?? null;
    }

    /**
     * @param array<string, mixed> $familyData Must have: family, slug, variants[], created_at
     */
    public function add(string $slug, array $familyData): void
    {
        $this->storage->set(self::NAMESPACE, $slug, $familyData);
    }

    /**
     * Add or replace a single variant entry for an existing or new family.
     *
     * @param array{weight: int, style: string, file_url: string, file_path: string} $variant
     */
    public function addVariant(string $slug, string $familyName, array $variant): void
    {
        $all = $this->getAll();

        if (!isset($all[$slug])) {
            $all[$slug] = [
                'family'     => $familyName,
                'slug'       => $slug,
                'variants'   => [],
                'created_at' => time(),
            ];
        }

        // Remove existing variant with same weight+style, then add
        $all[$slug]['variants'] = array_values(array_filter(
            $all[$slug]['variants'],
            fn(array $v) => !($v['weight'] === $variant['weight'] && $v['style'] === $variant['style'])
        ));
        $all[$slug]['variants'][] = $variant;

        $this->storage->set(self::NAMESPACE, $slug, $all[$slug]);
    }

    public function removeFamily(string $slug): void
    {
        $this->storage->delete(self::NAMESPACE, $slug);
    }

    public function removeVariant(string $slug, int $weight, string $style): void
    {
        $all = $this->getAll();
        if (!isset($all[$slug])) {
            return;
        }

        $all[$slug]['variants'] = array_values(array_filter(
            $all[$slug]['variants'],
            fn(array $v) => !($v['weight'] === $weight && $v['style'] === $style)
        ));

        // Clean up the family entry if no variants remain
        if ($all[$slug]['variants'] === []) {
            $this->storage->delete(self::NAMESPACE, $slug);
            return;
        }

        $this->storage->set(self::NAMESPACE, $slug, $all[$slug]);
    }
}
