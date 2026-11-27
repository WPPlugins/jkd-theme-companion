<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\Providers;

use JkdToolkit\Modules\FontsLibrary\DTO\FontFamily;
use JkdToolkit\Modules\FontsLibrary\DTO\FontVariant;
use JkdToolkit\Modules\FontsLibrary\Storage\FontUploadStorage;

/**
 * Provides font families from custom-uploaded files.
 *
 * Does not extend AbstractFontProvider as it needs FontUploadStorage,
 * not FontProviderConfigStorage.
 */
class CustomUploadsProvider implements FontProviderInterface
{
    public function __construct(
        private readonly FontUploadStorage $storage,
    ) {}

    public function slug(): string  { return 'custom'; }
    public function label(): string { return __('Custom uploads', 'jkd-toolkit'); }
    public function needsAuth(): bool { return false; }
    public function isConfigured(): bool { return true; }

    /**
     * @return list<FontFamily>
     */
    public function fetch(): array
    {
        $families = [];

        foreach ($this->storage->getAll() as $data) {
            $variants = [];
            foreach ($data['variants'] ?? [] as $v) {
                try {
                    $variants[] = new FontVariant(
                        (int) $v['weight'],
                        (string) ($v['style'] ?? 'normal'),
                        (string) ($v['file_url'] ?? ''),
                    );
                } catch (\InvalidArgumentException) {
                    // Skip malformed variant
                    continue;
                }
            }

            if ($variants === []) {
                continue;
            }

            try {
                $families[] = new FontFamily(
                    family:   (string) $data['family'],
                    source:   'custom',
                    category: 'custom',
                    variants: $variants,
                    subsets:  [],
                );
            } catch (\InvalidArgumentException) {
                continue;
            }
        }

        return $families;
    }
}
