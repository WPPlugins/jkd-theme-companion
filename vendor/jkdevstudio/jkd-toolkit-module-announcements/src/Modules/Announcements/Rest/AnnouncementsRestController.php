<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Announcements\Rest;

use JkdToolkit\Api\AbstractRestController;
use JkdToolkit\Modules\Announcements\AnnouncementsService;
use WP_REST_Response;

/**
 * REST surface for the Announcements / What's New feed (capability-only):
 *   GET  /announcements          - cached feed items (newest-first)
 *   POST /announcements/refresh  - force a live Hub re-fetch, then return them
 */
final class AnnouncementsRestController extends AbstractRestController
{
    public function __construct(private readonly AnnouncementsService $service)
    {
    }

    public function get(): WP_REST_Response
    {
        return $this->successResponse(['items' => $this->service->items()]);
    }

    public function refresh(): WP_REST_Response
    {
        return $this->successResponse(['items' => $this->service->refresh()]);
    }
}
