<?php

declare(strict_types=1);

namespace JkdToolkit\Admin;

use JkdToolkit\Api\AppRestController;
use WP_Error;
use WP_REST_Request;
use WP_REST_Response;

/**
 * REST endpoint for dismissing promo surfaces.
 *
 *   POST /dismissals { key } - remember the key as dismissed for the current
 *                              user; returns the full dismissed list.
 *
 * Uses checkNonce so a surface can be dismissed on unlicensed installs - the
 * audience of most promos is users who have not upgraded.
 */
final class DismissalRestController extends AppRestController
{
    public function __construct(private readonly DismissalService $dismissal)
    {
        parent::__construct(null);
    }

    public function dismiss(WP_REST_Request $request): WP_REST_Response|WP_Error
    {
        $userId = get_current_user_id();
        if ($userId === 0) {
            return new WP_Error('rest_not_logged_in', __('You must be logged in.', 'jkd-toolkit'), ['status' => 401]);
        }

        $key = $request->get_param('key');
        if (!is_string($key) || !$this->dismissal->dismiss($userId, $key)) {
            return new WP_Error('jkd_toolkit_invalid_key', __('Invalid key.', 'jkd-toolkit'), ['status' => 400]);
        }

        return $this->successResponse(['dismissed' => $this->dismissal->dismissed($userId)]);
    }
}
