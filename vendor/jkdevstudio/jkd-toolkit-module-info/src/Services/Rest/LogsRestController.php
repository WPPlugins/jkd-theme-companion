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
    /**
     * How many records the detail modal receives.
     *
     * The FILE is allowed to grow (50MB); this is the admin screen's limit, and
     * the two are separate on purpose - truncating the log to keep a modal fast
     * throws away the history somebody is about to need. 300 rows render
     * instantly and cover any single run; the full file is one Download away.
     */
    private const TAIL_LINES = 300;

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
     * The log file itself, streamed.
     *
     * Deliberately NOT a JSON envelope: the file may be 50MB, and putting that in
     * a response body means the string, its JSON-escaped copy and WP's
     * serialization all in memory at once. The browser saves the stream straight
     * to disk; the filename rides in Content-Disposition.
     */
    public function download(WP_REST_Request $request): WP_REST_Response
    {
        $filename = 'jkd-toolkit-log-' . gmdate('Ymd-His') . '.log';

        add_filter('rest_pre_serve_request', function (bool $served) use ($filename): bool {
            // Another plugin printing a notice before us is not our failure to
            // report; the body still streams, the browser just names the file
            // from the URL.
            if (!headers_sent()) {
                header('Content-Type: text/plain; charset=utf-8');
                header('Content-Disposition: attachment; filename="' . $filename . '"');
            }

            $this->logs->stream();

            return true;
        });

        return new WP_REST_Response(null, 200);
    }
}
