<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\Rest;

use JkdToolkit\Modules\FontsLibrary\FontCatalogService;

/**
 * Pure controller (no WP_REST_Request dependency) so it can be unit-tested
 * without bootstrapping WordPress. The Routes layer adapts WP_REST_Request
 * arrays into ['key' => value] inputs.
 */
class FontsCatalogController
{
    public function __construct(
        private readonly FontCatalogService $catalog,
    ) {}

    /**
     * @param array{page?: int, per_page?: int, source?: ?string, search?: ?string} $params
     * @return array{status: int, data: array<string, mixed>}
     */
    public function list(array $params): array
    {
        $page    = max(1, (int) ($params['page'] ?? 1));
        $perPage = max(1, min(200, (int) ($params['per_page'] ?? 50)));
        $source  = $params['source'] ?? null;
        $search  = $params['search'] ?? null;

        $all   = $this->catalog->get($source ?: null, $search ?: null);
        $total = count($all);
        $slice = array_slice($all, ($page - 1) * $perPage, $perPage);

        return [
            'status' => 200,
            'data'   => [
                'total'    => $total,
                'page'     => $page,
                'per_page' => $perPage,
                'items'    => array_map(fn($f) => $f->toArray(), $slice),
                'errors'   => $this->catalog->lastErrors(),
            ],
        ];
    }

    /** @param array{provider?: ?string} $params */
    public function refresh(array $params): array
    {
        $provider = $params['provider'] ?? null;
        $this->catalog->refresh($provider ?: null);

        return [
            'status' => 200,
            'data'   => ['refreshed' => true, 'provider' => $provider],
        ];
    }
}
