<?php

declare(strict_types=1);

namespace JkdToolkit\Api;

use JkdToolkit\Services\NoticeService;
use JkdToolkit\Support\ErrorResult;
use WP_REST_Request;
use WP_REST_Response;

/**
 * The handful of REST endpoints that have no natural module owner.
 *
 *  GET  /ping                - public health check, no auth
 *  GET  /nonce               - refresh wp_rest nonce (logged-in users)
 *  GET  /notices             - active admin notices for the current user
 *  POST /notices/dismiss     - persist a notice dismissal
 *
 * These five endpoints share core's NoticeService (which is unconditionally
 * bound at priority 10) and stay outside the module-* packages so the
 * toolkit can ship a minimal REST surface even before any module-* is
 * required by the consumer.
 */
class CoreRestController extends AbstractRestController
{
    public function __construct(private readonly NoticeService $notices)
    {
        parent::__construct(null);
    }

    /**
     * GET /ping - public, no auth required.
     */
    public function ping(WP_REST_Request $request): WP_REST_Response
    {
        return $this->successResponse(['timestamp' => time()]);
    }

    /**
     * GET /nonce - fresh wp_rest nonce for the authenticated React SPA.
     */
    public function freshNonce(WP_REST_Request $request): WP_REST_Response
    {
        return new WP_REST_Response(['nonce' => wp_create_nonce('wp_rest')]);
    }

    public function getNotices(WP_REST_Request $request): WP_REST_Response
    {
        return $this->successResponse([
            'notices' => $this->notices->getActiveNotices(get_current_user_id()),
        ]);
    }

    /**
     * POST /notices/dismiss - body: { notice_id: string }.
     */
    public function dismissNotice(WP_REST_Request $request): WP_REST_Response
    {
        $params   = $request->get_json_params();
        $noticeId = $params['notice_id'] ?? '';

        if (empty($noticeId) || !is_string($noticeId)) {
            return $this->errorResponse(new ErrorResult(
                code: 'missing_notice_id',
                message: 'notice_id is required.',
                httpStatus: 422,
            ));
        }

        $this->notices->dismiss($noticeId, get_current_user_id());

        return $this->successResponse(['dismissed' => $noticeId]);
    }
}
