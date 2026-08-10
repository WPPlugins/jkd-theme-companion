<?php

declare(strict_types=1);

namespace JkdToolkit\Services\Rest;

use JkdToolkit\Api\AbstractRestController;
use JkdToolkit\Services\InfoService;
use JkdToolkit\Support\Contracts\LicenseGateInterface;
use WP_REST_Request;
use WP_REST_Response;

/**
 * REST endpoint owned by the Info module.
 *
 *  GET /info - environment + status blocks (extensible via jkd-toolkit/info/blocks).
 *
 * BASE tier: admin-only (manage_options) via checkNonce, never license-gated -
 * the gate is module presence, not an active license.
 */
class InfoRestController extends AbstractRestController
{
    public function __construct(
        private readonly InfoService $info,
        ?LicenseGateInterface $licenseGate = null,
    ) {
        parent::__construct($licenseGate);
    }

    public function get(WP_REST_Request $request): WP_REST_Response
    {
        return $this->successResponse($this->info->get());
    }
}
