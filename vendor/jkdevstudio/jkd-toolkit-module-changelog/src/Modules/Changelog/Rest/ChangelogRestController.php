<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Changelog\Rest;

use JkdToolkit\Api\AbstractRestController;
use JkdToolkit\Modules\Changelog\ChangelogModule;
use JkdToolkit\Modules\Changelog\ChangelogService;
use JkdToolkit\Modules\Changelog\LiteChangelogReader;
use WP_REST_Request;
use WP_REST_Response;

/**
 * REST endpoints owned by the Changelog module.
 *
 *  GET  /changelog          - fetch changelog entries (cached 12 hours)
 *  POST /changelog/refresh  - bust the cache and re-fetch from the public Hub
 *  GET  /changelog/lite     - the active JKD Theme Companion plugin's readme.txt changelog
 *
 * The changelog is a PUBLIC, read-only surface (no license), so the endpoints
 * are capability-only (`checkNonce`) and degrade gracefully to an empty set
 * when Hub has no release record yet (or Lite is not active).
 */
class ChangelogRestController extends AbstractRestController
{
    public function __construct(
        private readonly ChangelogService $service,
        private readonly ChangelogModule $changelog,
        private readonly LiteChangelogReader $lite,
    ) {
        parent::__construct();
    }

    /**
     * GET /changelog - cached releases (12h TTL), empty set on a graceful miss.
     */
    public function get(WP_REST_Request $request): WP_REST_Response
    {
        return $this->successResponse(['releases' => $this->service->releases()]);
    }

    /**
     * POST /changelog/refresh - invalidate cache and re-fetch.
     */
    public function refresh(WP_REST_Request $request): WP_REST_Response
    {
        return $this->successResponse($this->changelog->refresh());
    }

    /**
     * GET /changelog/lite - the active JKD Theme Companion plugin's readme.txt changelog
     * (empty when Lite is not active). Same release shape as GET /changelog.
     */
    public function lite(WP_REST_Request $request): WP_REST_Response
    {
        return $this->successResponse(['releases' => $this->lite->changelog()]);
    }
}
