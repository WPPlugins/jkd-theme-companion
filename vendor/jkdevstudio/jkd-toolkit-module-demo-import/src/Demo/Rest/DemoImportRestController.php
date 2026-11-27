<?php

declare(strict_types=1);

namespace JkdToolkit\Demo\Rest;

use JkdToolkit\Api\AppRestController;
use JkdToolkit\Api\HubApiError;
use JkdToolkit\Demo\AdHocPack;
use JkdToolkit\Demo\DemoImportService;
use JkdToolkit\Demo\PackCache;
use JkdToolkit\Demo\Export\ExportService;
use JkdToolkit\Demo\Pack\PackImportService;
use JkdToolkit\Support\Contracts\LicenseGateInterface;
use WP_REST_Request;
use WP_REST_Response;

/**
 * REST endpoints owned by the Demo Import module.
 *
 *  GET  /demo/catalog        - the typed catalogue backing the SPA galleries
 *  GET|POST /demo/settings   - import-tuning settings
 *  GET  /demo/progress       - current import job state
 *  POST /demo/cancel         - cancel the current import job
 *  POST /demo/rollback       - undo the most recent import via the ledger
 *  POST /demo/pack/upload    - keep a pack file for the import modal (Tools > Import)
 *  POST /demo/pack/analyze   - selectable groups + preflight for the Install modal
 *  POST /demo/pack/conflicts - read-only collision scan
 *  POST /demo/pack/import    - one step of the typed-pack step machine
 *  GET  /demo/export/content - exportable content for the export builder
 *  POST /demo/export/build   - build a pack
 *
 * EVERY route is capability-only (`checkNonce` = nonce + edit_theme_options), NEVER
 * license-gated. The module ships in Lite, which has no license - gating the route
 * surface would break it. The one per-demo check, a design the licence does not
 * cover (`locked`), runs in {@see envatoLimit()} on analyze and on the `init` step.
 */
class DemoImportRestController extends AppRestController
{
    public function __construct(
        private readonly DemoImportService $demoImport,
        private readonly ExportService $export,
        private readonly PackImportService $packImport,
        ?LicenseGateInterface $licenseGate = null,
    ) {
        parent::__construct($licenseGate);
    }

    /**
     * GET /demo/catalog - the typed catalogue (demos / pages) backing the SPA
     * galleries.
     */
    public function catalog(WP_REST_Request $request): WP_REST_Response
    {
        return $this->successResponse($this->demoImport->getCatalog());
    }

    /**
     * GET /demo/settings - effective import-tuning settings.
     */
    public function settings(WP_REST_Request $request): WP_REST_Response
    {
        return $this->successResponse($this->demoImport->getSettings());
    }

    /**
     * POST /demo/settings - persist import-tuning overrides.
     */
    public function saveSettings(WP_REST_Request $request): WP_REST_Response
    {
        $params = $request->get_json_params();
        $params = is_array($params) ? $params : [];

        return $this->successResponse($this->demoImport->saveSettings($params));
    }

    public function progress(WP_REST_Request $request): WP_REST_Response
    {
        return $this->successResponse($this->demoImport->getProgress());
    }

    public function cancel(WP_REST_Request $request): WP_REST_Response
    {
        return $this->successResponse($this->demoImport->cancel());
    }

    public function rollback(WP_REST_Request $request): WP_REST_Response
    {
        try {
            return $this->successResponse($this->demoImport->rollback());
        } catch (\RuntimeException $e) {
            return $this->errorResponse(new HubApiError(
                code: 'import_running',
                message: $e->getMessage(),
                httpStatus: 409,
            ));
        }
    }

    // -------------------------------------------------------------------------
    // Typed JSON pack import (Install modal).
    // -------------------------------------------------------------------------

    /**
     * POST /demo/pack/upload - the body IS the pack. Checks it, keeps it under the
     * toolkit's uploads folder and answers the slug and type the import modal then
     * runs it under, through the same analyze / conflicts / step routes as a
     * catalogue demo.
     */
    public function packUpload(WP_REST_Request $request): WP_REST_Response
    {
        // An uploaded pack writes widgets, meta and theme mods as they come; only
        // kses-filtered post content is safe for a user without unfiltered_html.
        if (!current_user_can('unfiltered_html')) {
            return $this->errorResponse(new HubApiError(
                code: 'forbidden',
                message: __('Only a site administrator who may add any HTML can import a file.', 'jkd-toolkit'),
                httpStatus: 403,
            ));
        }

        $pack = $request->get_json_params();
        $type = is_array($pack) ? (string) ($pack['type'] ?? '') : '';
        if (!in_array($type, ExportService::TYPES, true)) {
            return $this->errorResponse(new HubApiError(
                code: 'invalid_pack',
                message: __("This file isn't a demo or page export.", 'jkd-toolkit'),
                httpStatus: 422,
            ));
        }

        $problem = PackCache::problem($pack);
        if ($problem !== null) {
            return $this->errorResponse(new HubApiError(code: 'invalid_pack', message: $problem, httpStatus: 422));
        }

        $json = wp_json_encode($pack);
        $slug = $json !== false ? AdHocPack::store($json) : null;
        if ($slug === null) {
            return $this->errorResponse(new HubApiError(
                code: 'upload_failed',
                message: __('Could not save the file. Check that the uploads folder is writable.', 'jkd-toolkit'),
                httpStatus: 500,
            ));
        }

        return $this->successResponse([
            'slug' => $slug,
            'type' => $type === 'page' ? 'pages' : 'demos',
            'name' => (string) ($pack['site']['name'] ?? ''),
        ]);
    }

    /**
     * POST /demo/pack/analyze - { slug: string, type?: string }. Downloads the
     * pack and returns the selectable data groups the Install modal renders.
     */
    public function packAnalyze(WP_REST_Request $request): WP_REST_Response
    {
        $params = $request->get_json_params();
        $slug   = sanitize_text_field((string) ($params['slug'] ?? ''));
        $type   = sanitize_text_field((string) ($params['type'] ?? 'demos'));

        if ($slug === '') {
            return $this->errorResponse(new HubApiError(
                code: 'missing_slug',
                message: 'slug is required.',
                httpStatus: 422,
            ));
        }

        AdHocPack::adopt($slug);
        $limited = $this->envatoLimit($slug, $type);
        if ($limited !== null) {
            return $limited;
        }

        $result = $this->packImport->analyze($slug, $type);
        if (isset($result['error'])) {
            return $this->errorResponse(new HubApiError(
                code: 'pack_unavailable',
                message: (string) $result['error'],
                httpStatus: 422,
            ));
        }

        return $this->successResponse($result);
    }

    /**
     * Refuse a design the current licence does not cover, or null to continue.
     *
     * Hub answers the catalogue for an Envato licence and withholds the download
     * on designs published after the marketplace release, so the entry is listed
     * and marked `locked`. Both entry points into an import check it: the modal
     * opens through analyze, but a second tab or a replayed request can post
     * straight to the batch step.
     *
     * These routes are capability-only by design (the module ships in Lite,
     * which has no licence), so the check lives here at the service edge rather
     * than on the route.
     */
    private function envatoLimit(string $slug, string $type): ?WP_REST_Response
    {
        foreach ($this->demoImport->getCatalog()[$type] ?? [] as $entry) {
            if (!is_array($entry) || ($entry['slug'] ?? '') !== $slug) {
                continue;
            }
            if (empty($entry['locked'])) {
                return null;
            }
            return $this->errorResponse(new HubApiError(
                code: 'envato_license_limit',
                message: __('This design is not included with an Envato license. It was published after the version on Envato. Upgrade your license, or buy one directly from us, to import it.', 'jkd-toolkit'),
                httpStatus: 403,
            ));
        }

        return null;
    }

    /**
     * POST /demo/pack/conflicts - { slug, type?, selection? }. Read-only scan for
     * content that already exists (same slug + post_type) so the modal can prompt
     * overwrite / duplicate before the import runs.
     */
    public function packConflicts(WP_REST_Request $request): WP_REST_Response
    {
        $params    = $request->get_json_params();
        $slug      = sanitize_text_field((string) ($params['slug'] ?? ''));
        $type      = sanitize_text_field((string) ($params['type'] ?? 'demos'));
        $selection = is_array($params['selection'] ?? null) ? $params['selection'] : [];

        if ($slug === '') {
            return $this->errorResponse(new HubApiError(
                code: 'missing_slug',
                message: 'slug is required.',
                httpStatus: 422,
            ));
        }

        AdHocPack::adopt($slug);

        return $this->successResponse($this->packImport->findConflicts($slug, $type, $selection));
    }

    /**
     * POST /demo/pack/import -
     *   { slug: string, type?: string, step: string, selection?: object }.
     * Processes one step of the typed JSON pack import.
     */
    public function packImportBatch(WP_REST_Request $request): WP_REST_Response
    {
        $params = $request->get_json_params();
        $slug   = sanitize_text_field((string) ($params['slug'] ?? ''));
        $type   = sanitize_text_field((string) ($params['type'] ?? 'demos'));
        $step   = sanitize_text_field((string) ($params['step'] ?? ''));
        $selection = is_array($params['selection'] ?? null) ? $params['selection'] : [];

        // Checked where a run starts, not on every batch: the catalogue read behind
        // it runs the whole hub_catalog filter chain, a cost each of the hundreds
        // of batch requests paid again. A later step only continues the running
        // job, whatever slug it names, and that job passed this check at its init.
        if ($step === 'init') {
            AdHocPack::adopt($slug);
            $limited = $this->envatoLimit($slug, $type);
            if ($limited !== null) {
                return $limited;
            }
        }

        if ($slug === '' || $step === '') {
            return $this->errorResponse(new HubApiError(
                code: 'missing_params',
                message: 'slug and step are required.',
                httpStatus: 422,
            ));
        }

        try {
            $result = $this->packImport->processBatch($slug, $type, $step, $selection);
        } catch (\InvalidArgumentException $e) {
            return $this->errorResponse(new HubApiError(
                code: 'invalid_step',
                message: $e->getMessage(),
                httpStatus: 422,
            ));
        }

        return $this->successResponse($result);
    }

    // -------------------------------------------------------------------------
    // Export builder (gated by edit_theme_options, NOT the license).
    // -------------------------------------------------------------------------

    /**
     * GET /demo/export/content - hand-pickable content grouped by post type.
     */
    public function exportContent(WP_REST_Request $request): WP_REST_Response
    {
        return $this->successResponse($this->export->getExportableContent());
    }

    /**
     * POST /demo/export/build -
     *   { type?: string, post_ids: int[], media?: 'used'|'all'|'none', settings?: bool,
     *     widgets?: bool, theme_options?: bool, customizer?: bool, menus?: bool,
     *     templates?: bool, fonts?: bool,
     *     required_plugins?: string[], required_integrations?: string[] }.
     * Returns the validated, typed JSON pack plus a summary; the SPA downloads it
     * client-side.
     */
    public function exportBuild(WP_REST_Request $request): WP_REST_Response
    {
        $params = $request->get_json_params();

        $rawIds = $params['post_ids'] ?? [];
        if (!is_array($rawIds)) {
            $rawIds = [];
        }
        $postIds = array_map('intval', $rawIds);

        $type     = isset($params['type']) ? (string) $params['type'] : 'demo';
        $media    = isset($params['media']) ? (string) $params['media'] : 'all';
        $settings = !empty($params['settings']);

        $widgets      = !empty($params['widgets']);
        $themeOptions = !empty($params['theme_options']);
        $customizer   = !empty($params['customizer']);
        $fonts        = !empty($params['fonts']);
        // Menus and templates are whole-block opt-ins: nobody hand-picks individual
        // menu items or template parts, and a half-exported menu is not a menu.
        $menus     = !empty($params['menus']);
        $templates = !empty($params['templates']);

        $reqPlugins      = is_array($params['required_plugins'] ?? null)
            ? array_map('strval', $params['required_plugins'])
            : [];
        $reqIntegrations = is_array($params['required_integrations'] ?? null)
            ? array_map('strval', $params['required_integrations'])
            : [];

        // A pack needs at least one thing to ship - content OR a standalone block.
        // This lets you export just the Theme Options, or just the site templates.
        $hasContent = array_filter($postIds, static fn(int $id): bool => $id > 0) !== [];
        if (!$hasContent && !$widgets && !$themeOptions && !$customizer && !$menus && !$templates && !$fonts) {
            return $this->errorResponse(new HubApiError(
                code: 'no_selection',
                message: __('Select at least one item or data block to export.', 'jkd-toolkit'),
                httpStatus: 422,
            ));
        }

        try {
            return $this->successResponse(
                $this->export->build(
                    $type, $postIds, $media, $settings, $reqPlugins, $reqIntegrations,
                    $widgets, $themeOptions, $customizer, $menus, $templates, $fonts,
                )
            );
        } catch (\RuntimeException $e) {
            return $this->errorResponse(new HubApiError(
                code: 'export_failed',
                message: $e->getMessage(),
                httpStatus: 422,
            ));
        }
    }
}
