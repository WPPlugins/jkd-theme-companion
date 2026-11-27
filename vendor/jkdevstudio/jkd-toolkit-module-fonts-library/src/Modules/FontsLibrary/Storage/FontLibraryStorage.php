<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\Storage;

use JkdToolkit\Storage\OptionStorage;

/**
 * Per-site font library storage.
 *
 * Stored under `fonts.library` inside the theme's single `<slug>_settings`
 * wp_options row (owned by OptionStorage). Loaded only when fonts
 * functionality is active (autoload:no).
 *
 * Shape per entry (slug > data):
 * [
 *   'inter' => ['family' => 'Inter', 'source' => 'google', 'variants' => ['400','700'], 'subsets' => ['latin']],
 * ]
 */
class FontLibraryStorage
{
    private const NAMESPACE = 'fonts.library';

    private OptionStorage $storage;

    /**
     * The `$slug` parameter accepts either a bare theme slug (production
     * wiring through bootstrap.php) or an arbitrary identifier (test fixtures).
     * Either way it becomes the root key for OptionStorage.
     */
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

    public function has(string $slug): bool
    {
        return isset($this->getAll()[$slug]);
    }

    /**
     * @param array<string, mixed> $entry
     */
    public function add(string $slug, array $entry): void
    {
        $this->storage->set(self::NAMESPACE, $slug, $entry);
    }

    /**
     * @param array<string, mixed> $entry
     */
    public function update(string $slug, array $entry): void
    {
        $this->add($slug, $entry);
    }

    public function remove(string $slug): void
    {
        $this->storage->delete(self::NAMESPACE, $slug);
    }
}
