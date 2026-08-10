<?php

declare(strict_types=1);

namespace JkdToolkit\Services\Rest;

use JkdToolkit\Api\AbstractRestController;
use JkdToolkit\Services\BackupService;
use JkdToolkit\Support\Contracts\LicenseGateInterface;
use JkdToolkit\Support\ErrorResult;
use WP_REST_Request;
use WP_REST_Response;

/**
 * REST endpoints owned by the Tools module - Backup.
 *
 *  GET  /backup/export - sections=theme_options,settings,integrations
 *  POST /backup/import - validate + apply a JSON payload
 */
class BackupRestController extends AbstractRestController
{
    public function __construct(
        private readonly BackupService $backup,
        ?LicenseGateInterface $licenseGate = null,
    ) {
        parent::__construct($licenseGate);
    }

    /**
     * GET /backup/export - produces { _meta, theme_options, settings, integrations }.
     */
    public function export(WP_REST_Request $request): WP_REST_Response
    {
        $raw      = $request->get_param('sections') ?? implode(',', $this->backup->availableSections());
        $sections = $this->licenseFilter($this->parseSections((string) $raw));

        if (empty($sections)) {
            return $this->errorResponse(new ErrorResult(
                code: 'no_sections',
                message: 'Select at least one section to export.',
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
                message: 'Request body must be a valid JSON object.',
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

    /** Free sections that are never license-gated. */
    private const FREE_SECTIONS = ['theme_options', 'customizer'];

    /**
     * Drop premium sections unless the license is active. The free sections
     * always survive; every other section requires an active license.
     *
     * @param array<int, string> $sections
     * @return array<int, string>
     */
    private function licenseFilter(array $sections): array
    {
        $licensed = $this->licenseGate !== null && $this->licenseGate->isActive();

        return array_values(array_filter(
            $sections,
            static fn(string $s): bool => in_array($s, self::FREE_SECTIONS, true) || $licensed
        ));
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
