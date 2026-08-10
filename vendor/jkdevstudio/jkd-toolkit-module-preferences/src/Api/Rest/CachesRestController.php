<?php

declare(strict_types=1);

namespace JkdToolkit\Api\Rest;

use JkdToolkit\Api\AbstractRestController;
use JkdToolkit\Support\ErrorResult;
use WP_REST_Request;
use WP_REST_Response;

/**
 * POST /caches/invalidate - clear + re-sync every cache in one pass.
 *
 * Orchestration only: it fires the `jkd-toolkit/caches/invalidate` action and
 * each cache owner clears + re-syncs its own store. Each re-sync keeps the last
 * good data on a fetch error, so a partial run leaves valid (stale) data, never
 * empty.
 *
 * Capability-gated (manage_options via checkNonce), not license-gated. Safe
 * under double-submit: a transient lock blocks a concurrent run and a short
 * throttle blocks rapid re-clicks (a 429 toast tells the user to wait).
 */
class CachesRestController extends AbstractRestController
{
    // Public because the `caches-invalidate` Ability runs the same pass. Two
    // copies of these keys would mean two locks that cannot see each other, and
    // a caller could start a second refresh through the ability while the REST
    // route was mid-run.
    public const LOCK     = 'jkd_toolkit_caches_invalidate_lock';
    public const THROTTLE = 'jkd_toolkit_caches_invalidate_throttle';
    public const WINDOW   = 90; // seconds between manual runs.

    public function invalidate(WP_REST_Request $request): WP_REST_Response
    {
        if (get_transient(self::THROTTLE) !== false) {
            return $this->errorResponse(new ErrorResult(
                code: 'throttled',
                message: 'You just refreshed the caches - please wait a moment before trying again.',
                httpStatus: 429,
            ));
        }

        if (get_transient(self::LOCK) !== false) {
            return $this->errorResponse(new ErrorResult(
                code: 'in_progress',
                message: 'A cache refresh is already running.',
                httpStatus: 409,
            ));
        }

        // Lock first so a closed tab / double-submit cannot double-run.
        set_transient(self::LOCK, 1, 120);

        do_action('jkd-toolkit/caches/invalidate');

        delete_transient(self::LOCK);
        set_transient(self::THROTTLE, 1, self::WINDOW);

        return $this->successResponse(['invalidated' => true]);
    }
}
