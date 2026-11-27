<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\Rest;

use JkdToolkit\Modules\FontsLibrary\FontLibraryService;

/**
 * Pure controller for /fonts/library REST endpoints.
 *
 * Input comes as plain arrays (Routes adapts WP_REST_Request); output is
 * a standardized {status, data} array.
 */
class FontsLibraryController
{
    public function __construct(
        private readonly FontLibraryService $service,
    ) {}

    /** @return array{status: int, data: array<string, mixed>} */
    public function list(): array
    {
        return [
            'status' => 200,
            'data'   => [
                'items' => $this->service->listDetailed(),
                // Native WordPress fonts (Appearance > Fonts), exposed only to the
                // font pickers - the editable Library page reads `items` only.
                'native' => $this->service->nativeWordPressItems(),
            ],
        ];
    }

    /**
     * @param array{slug?: string, variants?: list<string>, subsets?: list<string>, variable?: bool} $params
     * @return array{status: int, data: array<string, mixed>}
     */
    public function add(array $params): array
    {
        $slug     = trim((string) ($params['slug'] ?? ''));
        $variants = is_array($params['variants'] ?? null) ? $params['variants'] : [];
        $subsets  = is_array($params['subsets'] ?? null) ? $params['subsets'] : [];

        if ($slug === '') {
            return ['status' => 400, 'data' => ['error' => __('Choose a font.', 'jkd-toolkit')]];
        }

        try {
            $family = $this->service->add($slug, $variants, $subsets, !empty($params['variable']));
            return ['status' => 200, 'data' => ['added' => true, 'family' => $family->toArray()]];
        } catch (\InvalidArgumentException $e) {
            return ['status' => 404, 'data' => ['error' => $e->getMessage()]];
        }
    }

    /**
     * @param array{slug?: string, variants?: list<string>, subsets?: list<string>, variable?: bool} $params
     * @return array{status: int, data: array<string, mixed>}
     */
    public function update(array $params): array
    {
        $slug     = trim((string) ($params['slug'] ?? ''));
        $variants = is_array($params['variants'] ?? null) ? $params['variants'] : [];
        $subsets  = is_array($params['subsets'] ?? null) ? $params['subsets'] : [];
        // Absent means "leave the stored choice alone" - a caller that only edits
        // variants must not silently turn the variable file off.
        $variable = array_key_exists('variable', $params) ? (bool) $params['variable'] : null;

        if ($slug === '') {
            return ['status' => 400, 'data' => ['error' => __('Choose a font.', 'jkd-toolkit')]];
        }

        $this->service->update($slug, $variants, $subsets, $variable);
        return ['status' => 200, 'data' => ['updated' => true, 'slug' => $slug]];
    }

    /**
     * @param array{slug?: string} $params
     * @return array{status: int, data: array<string, mixed>}
     */
    public function remove(array $params): array
    {
        $slug = trim((string) ($params['slug'] ?? ''));

        if ($slug === '') {
            return ['status' => 400, 'data' => ['error' => __('Choose a font.', 'jkd-toolkit')]];
        }

        $this->service->remove($slug);
        return ['status' => 200, 'data' => ['removed' => true, 'slug' => $slug]];
    }
}
