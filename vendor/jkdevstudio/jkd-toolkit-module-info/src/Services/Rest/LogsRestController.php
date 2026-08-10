<?php

declare(strict_types=1);

namespace JkdToolkit\Services\Rest;

use JkdToolkit\Api\AbstractRestController;
use JkdToolkit\Services\LogService;
use JkdToolkit\Support\Contracts\LicenseGateInterface;
use WP_REST_Request;
use WP_REST_Response;

/**
 * REST endpoints owned by the Info module for the System Info "Logs" card.
 *
 *  GET /logs           - summary (counts/size/modified) + a tail of recent records.
 *  GET /logs/download  - the full log file contents + a suggested filename.
 *
 * BASE tier: admin-only (manage_options) via checkNonce, never license-gated -
 * the toolkit log is a local diagnostic file, available in every edition.
 */
class LogsRestController extends AbstractRestController
{
    /** Records returned to the in-app viewer (newest last). */
    private const TAIL_LINES = 1000;

    public function __construct(
        private readonly LogService $logs,
        ?LicenseGateInterface $licenseGate = null,
    ) {
        parent::__construct($licenseGate);
    }

    /**
     * Summary + recent records for the card and its detail modal.
     */
    public function get(WP_REST_Request $request): WP_REST_Response
    {
        return $this->successResponse([
            'summary' => $this->logs->summary(),
            'lines'   => $this->logs->tail(self::TAIL_LINES),
        ]);
    }

    /**
     * Full log contents for the download button. The frontend turns this into a
     * Blob and saves it, so we ship the raw text plus a dated filename.
     */
    public function download(WP_REST_Request $request): WP_REST_Response
    {
        return $this->successResponse([
            'filename' => 'jkd-toolkit-log-' . gmdate('Ymd-His') . '.log',
            'content'  => $this->logs->contents(),
        ]);
    }
}
