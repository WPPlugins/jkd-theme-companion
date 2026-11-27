<?php

declare(strict_types=1);

namespace JkdToolkit\Services\Rest;

use JkdToolkit\Api\AppRestController;
use JkdToolkit\Services\BackupService;
use JkdToolkit\Support\Contracts\LicenseGateInterface;
use JkdToolkit\Support\ErrorResult;
use WP_REST_Request;
use WP_REST_Response;

/**
 * REST endpoints owned by the Tools module - Backup.
 *
 *  GET  /backup/export - ?sections=<comma list>, default every registered section
 *  POST /backup/import - validate + apply a JSON payload
 */
class BackupRestController extends AppRestController
{
    public function __construct(
        private readonly BackupService $backup,
        ?LicenseGateInterface $licenseGate = null,
    ) {
        parent::__construct($licenseGate);
    }

    /**
     * GET /backup/export - produces { _meta, <section>: data, ... }.
     */
    public function export(WP_REST_Request $request): WP_REST_Response
    {
        $raw      = $request->get_param('sections') ?? implode(',', $this->backup->availableSections());
        $sections = $this->licenseFilter($this->parseSections((string) $raw));

        if (empty($sections)) {
            return $this->errorResponse(new ErrorResult(
                code: 'no_sections',
                message: __('Select at least one section to export.', 'jkd-toolkit'),
                httpStatus: 422,
            ));
        }

        return $this->successResponse($this->backup->export($sections));
    }

    /**
     * POST /backup/import - validates the payload's _meta envelope, applies
     * the requested sections (or those present in the payload by default),
     * and surfaces validation warnings on success.
     */
    public function import(WP_REST_Request $request): WP_REST_Response
    {
        $payload = $request->get_json_params();

        if (empty($payload) || !is_array($payload)) {
            return $this->errorResponse(new ErrorResult(
                code: 'invalid_body',
                message: __('This file is not a valid backup.', 'jkd-toolkit'),
                httpStatus: 422,
            ));
        }

        $validation = $this->backup->validateImport($payload);

        if (!$validation->accepted) {
            return $this->errorResponse(new ErrorResult(
                code: $validation->errorCode,
                message: $validation->errorMessage,
                httpStatus: 422,
            ));
        }

        $rawSections = $request->get_param('sections') ?? '';

        if (!empty($rawSections)) {
            $sections = $this->parseSections((string) $rawSections);
        } else {
            // Default: apply every registered section present in the payload.
            $sections = array_values(array_filter(
                $this->backup->availableSections(),
                static fn(string $s): bool => isset($payload[$s])
            ));
        }

        $sections = $this->licenseFilter($sections);

        $result             = $this->backup->import($payload, $sections);
        $result['warnings'] = $validation->warnings;

        return $this->successResponse($result);
    }

    /**
     * @param array<int, string> $sections
     * @return array<int, string>
     */
    private function licenseFilter(array $sections): array
    {
        return BackupService::licensed($sections, $this->licenseGate !== null && $this->licenseGate->isActive());
    }

    /**
     * Comma-separated section list -> array of validated sanitize_key()d entries.
     *
     * @return array<int, string>
     */
    private function parseSections(string $raw): array
    {
        $allowed = $this->backup->availableSections();

        return array_values(array_filter(
            array_map('sanitize_key', explode(',', $raw)),
            static fn(string $s): bool => in_array($s, $allowed, true)
        ));
    }
}
