<?php

declare(strict_types=1);

namespace JkdToolkit\Admin;

use JkdToolkit\Api\AbstractRestController;
use WP_Error;
use WP_REST_Request;
use WP_REST_Response;

/**
 * REST endpoint for the global Upgrade-to-Pro Promo Bar dismissal.
 *
 *   POST /upgrade-cta/dismiss - mark the bar dismissed for the current user
 *                               for 48 hours; returns the dismissed_until ts.
 *
 * Uses checkNonce (matches the deleted PromoRestController's stance) so the
 * bar can be dismissed even on unlicensed installs - its whole audience is
 * users who haven't upgraded yet.
 */
final class UpgradeCtaRestController extends AbstractRestController
{
    public function __construct(private readonly UpgradeCtaDismissalService $dismissal)
    {
        parent::__construct(null);
    }

    public function dismiss(WP_REST_Request $request): WP_REST_Response|WP_Error
    {
        $userId = get_current_user_id();
        if ($userId === 0) {
            return new WP_Error('rest_not_logged_in', 'You must be logged in.', ['status' => 401]);
        }

        $this->dismissal->markDismissed($userId);

        return $this->successResponse([
            'dismissed_until' => $this->dismissal->dismissedUntil($userId),
        ]);
    }
}
