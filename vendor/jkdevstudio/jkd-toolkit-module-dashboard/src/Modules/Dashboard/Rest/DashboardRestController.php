<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Dashboard\Rest;

use JkdToolkit\Api\AppRestController;
use JkdToolkit\Modules\Dashboard\StudioCatalog;
use JkdToolkit\Services\OnboardingService;
use WP_REST_Request;
use WP_REST_Response;

/**
 * REST endpoints owned by the Dashboard module.
 *
 *  GET  /dashboard/featured  - featured studio themes (empty unless licensed)
 *  GET  /onboarding          - setup-progress payload (steps + pct) for the checklist
 *
 * Stays on `checkNonce` so the admin SPA's landing view loads even on
 * unlicensed installs.
 */
class DashboardRestController extends AppRestController
{
    public function __construct(
        private readonly ?StudioCatalog $studio = null,
        private readonly ?OnboardingService $onboarding = null,
    ) {
        parent::__construct(null);
    }

    public function featured(WP_REST_Request $request): WP_REST_Response
    {
        return $this->successResponse($this->studio?->featured() ?? []);
    }

    public function onboarding(WP_REST_Request $request): WP_REST_Response
    {
        return $this->successResponse($this->onboarding?->progress() ?? []);
    }
}
