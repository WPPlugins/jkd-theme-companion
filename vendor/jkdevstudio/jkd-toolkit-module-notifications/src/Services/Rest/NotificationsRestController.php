<?php

declare(strict_types=1);

namespace JkdToolkit\Services\Rest;

use JkdToolkit\Api\AbstractRestController;
use JkdToolkit\Services\NotificationsService;
use JkdToolkit\Support\Contracts\LicenseGateInterface;
use WP_REST_Request;
use WP_REST_Response;

/**
 * REST endpoints owned by the Notifications module - read/state only.
 *
 *  GET  /notifications          inbox history + unread count
 *  POST /notifications/read     mark given ids read        { ids: string[] }
 *  POST /notifications/read-all mark every notification read
 *  POST /notifications/dismiss  hide one entry from the banner { id: string }
 *
 * There is deliberately NO push endpoint: notifications are pushed from PHP via
 * `\JkdToolkit\Notices::push()` only, so the web surface cannot inject arbitrary
 * admin messages. Admin-only (manage_options) via checkNonce, never
 * license-gated.
 */
class NotificationsRestController extends AbstractRestController
{
    public function __construct(
        private readonly NotificationsService $notifications,
        ?LicenseGateInterface $licenseGate = null,
    ) {
        parent::__construct($licenseGate);
    }

    public function get(WP_REST_Request $request): WP_REST_Response
    {
        $userId = get_current_user_id();
        return $this->successResponse([
            'items'  => $this->notifications->all($userId),
            'unread' => $this->notifications->unreadCount($userId),
        ]);
    }

    public function read(WP_REST_Request $request): WP_REST_Response
    {
        $ids    = $request->get_param('ids');
        $ids    = is_array($ids) ? array_map('strval', $ids) : [];
        $userId = get_current_user_id();

        $this->notifications->markRead($userId, $ids);

        return $this->successResponse(['unread' => $this->notifications->unreadCount($userId)]);
    }

    public function readAll(WP_REST_Request $request): WP_REST_Response
    {
        $userId = get_current_user_id();
        $this->notifications->markAllRead($userId);

        return $this->successResponse(['unread' => 0]);
    }

    public function dismiss(WP_REST_Request $request): WP_REST_Response
    {
        $id = (string) $request->get_param('id');
        $this->notifications->dismissBanner(get_current_user_id(), $id);

        return $this->successResponse(['dismissed' => $id]);
    }
}
