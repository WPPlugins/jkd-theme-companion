<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\Rest;

use JkdToolkit\Modules\FontsLibrary\LocalFontsCacheService;
use JkdToolkit\Storage\OptionStorage;

/**
 * REST controller for site-wide fonts settings:
 *   GET  /fonts/settings        -> { load_locally: bool, preload: bool }
 *   POST /fonts/settings        -> partial update; same shape on response
 *   POST /fonts/cache/flush     -> wipe the local fonts cache directory
 *
 * Settings persist under `<slug>_settings.fonts.local_cache.*`.
 */
class FontsSettingsController
{
    private const NAMESPACE = 'fonts.local_cache';

    public function __construct(
        private readonly OptionStorage $options,
        private readonly LocalFontsCacheService $cache,
    ) {
    }

    /**
     * @return array{status: int, data: array{load_locally: bool, preload: bool}}
     */
    public function get(): array
    {
        return ['status' => 200, 'data' => $this->readSettings()];
    }

    /**
     * @param array<string, mixed> $payload
     * @return array{status: int, data: array{load_locally: bool, preload: bool}}
     */
    public function update(array $payload): array
    {
        $current = $this->readSettings();
        $next    = [
            'load_locally' => array_key_exists('load_locally', $payload)
                ? (bool) $payload['load_locally']
                : $current['load_locally'],
            'preload'      => array_key_exists('preload', $payload)
                ? (bool) $payload['preload']
                : $current['preload'],
        ];

        $this->options->set(self::NAMESPACE, '', $next);

        return ['status' => 200, 'data' => $next];
    }

    /**
     * @return array{status: int, data: array{flushed: true}}
     */
    public function flush(): array
    {
        $this->cache->flush();
        return ['status' => 200, 'data' => ['flushed' => true]];
    }

    /**
     * @return array{load_locally: bool, preload: bool}
     */
    private function readSettings(): array
    {
        $raw = $this->options->get(self::NAMESPACE, '', []);
        if (!is_array($raw)) {
            $raw = [];
        }
        return [
            'load_locally' => !empty($raw['load_locally']),
            'preload'      => !empty($raw['preload']),
        ];
    }
}
