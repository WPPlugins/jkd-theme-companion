<?php

declare(strict_types=1);

namespace JkdToolkit\Api;

use WP_Error;
use WP_REST_Request;
use WP_REST_Response;

/**
 * Base class for all per-module REST controllers under the jkd-toolkit/v1 namespace.
 *
 * Owns:
 *  - The capability callback (checkNonce) used by route registrations to gate
 *    access.
 *  - The standardized success shape, { success, data }. The error shapes and the
 *    login check live in AppRestController.
 *
 * Per-module controllers extend this class and only carry endpoint-specific
 * dependencies + handlers.
 */
abstract class AbstractRestController
{
    /**
     * Require edit_theme_options capability (admin only).
     *
     * WP REST automatically validates the X-WP-Nonce header via its own
     * rest_cookie_check_errors middleware, so no manual nonce check is needed.
     *
     * @return true|WP_Error
     */
    public function checkNonce(WP_REST_Request $request): bool|WP_Error
    {
        if (!current_user_can('edit_theme_options')) {
            return new WP_Error(
                'rest_forbidden',
                'You do not have permission.',
                ['status' => 403]
            );
        }

        return true;
    }

    /**
     * Build the standardized success envelope: { success: true, data: <payload> }.
     */
    protected function successResponse(array $data): WP_REST_Response
    {
        return new WP_REST_Response(['success' => true, 'data' => $data]);
    }
}
