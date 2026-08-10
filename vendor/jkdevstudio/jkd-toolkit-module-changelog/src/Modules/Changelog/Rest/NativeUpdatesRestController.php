<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Changelog\Rest;

use JkdToolkit\Api\AbstractRestController;
use JkdToolkit\Modules\Changelog\NativeUpdatesService;
use WP_REST_Request;
use WP_REST_Response;

/**
 * REST for the native (wordpress.org) Updates surface available in JKD Theme Companion.
 *
 *  GET  /updates/native      - theme + JKD Theme Companion versions + update-available
 *                              flags (checkNonce - read-only state).
 *  POST /updates/native/run  - run the native upgrade for one artifact
 *                              (`{target: 'theme'|'plugin'}`); capability-checked.
 *
 * Provider-independent + license-free: the Pro PUC Updates surface lives in
 * module-version-control and is preferred when that module is present.
 */
class NativeUpdatesRestController extends AbstractRestController
{
    public function __construct(private readonly NativeUpdatesService $service)
    {
        parent::__construct(null);
    }

    public function status(WP_REST_Request $request): WP_REST_Response
    {
        return $this->successResponse($this->service->status());
    }

    public function run(WP_REST_Request $request): WP_REST_Response
    {
        $target = sanitize_text_field((string) $request->get_param('target'));

        $cap = $target === 'theme' ? 'update_themes' : 'update_plugins';
        if (!current_user_can($cap)) {
            return new WP_REST_Response([
                'success' => false,
                'message' => __('You are not allowed to run updates.', 'jkd-toolkit'),
                'code'    => 'forbidden',
            ], 403);
        }

        $result = $this->service->run($target);

        return new WP_REST_Response(
            ['success' => $result['success'], 'data' => $result, 'message' => $result['message']],
            $result['success'] ? 200 : 500,
        );
    }
}
