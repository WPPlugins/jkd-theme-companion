<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Changelog;

use JkdToolkit\Support\Contracts\ModuleInterface;

/**
 * Changelog module - presence marker + release-payload helpers.
 *
 * Reads the split-package changelog surface tied to the V1 releases system
 * (the PUBLIC `GET /api/v1/releases/{sourceId}/changelog`, fetched by
 * {@see ChangelogService}). Each release is
 * {type, version, published_at, changelog:[...]}; `type` is `theme`|`plugin`.
 */
class ChangelogModule implements ModuleInterface
{
    public function __construct(private readonly ChangelogService $service) {}

    public function register(): void {}

    public function boot(): void {}

    /**
     * Bust the cache and re-fetch the public changelog.
     *
     * @return array<string, mixed>
     */
    public function refresh(): array
    {
        $this->service->forget();

        return ['releases' => $this->service->refresh(), 'refreshed_at' => time()];
    }

    /**
     * Pull the release list out of a Hub changelog payload, tolerating the
     * wrapper shape (`{releases:[...]}`, `{data:[...]}`, or a bare list).
     *
     * @param array<string, mixed> $result
     * @return list<mixed>
     */
    public static function extractReleases(array $result): array
    {
        if (isset($result['releases']) && is_array($result['releases'])) {
            return array_values($result['releases']);
        }
        if (isset($result['data']) && is_array($result['data'])) {
            return array_values($result['data']);
        }
        return array_is_list($result) ? $result : [];
    }
}
