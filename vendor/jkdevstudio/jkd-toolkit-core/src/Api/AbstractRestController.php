<?php

declare(strict_types=1);

namespace JkdToolkit\Api;

use JkdToolkit\Support\Contracts\LicenseGateInterface;
use JkdToolkit\Support\ErrorResult;
use WP_Error;
use WP_REST_Request;
use WP_REST_Response;

/**
 * Base class for all per-module REST controllers under the jkd-toolkit/v1 namespace.
 *
 * Owns:
 *  - Permission callbacks (checkNonce, checkLicensed, isLoggedIn) used by route
 *    registrations to gate access. checkLicensed gracefully degrades to
 *    checkNonce when no LicenseGateInterface implementation is bound (base
 *    tier installs without module-license).
 *  - Standardized response shapes (success / error) so every JkdToolkit REST
 *    endpoint speaks the same JSON contract: { success, data | message+code }.
 *
 * Per-module controllers (LicenseRestController, UpdatesRestController, etc.)
 * extend this class and only carry endpoint-specific dependencies + handlers.
 */
abstract class AbstractRestController
{
    public function __construct(
        protected readonly ?LicenseGateInterface $licenseGate = null,
    ) {}

    /**
     * Require manage_options capability (admin only).
     *
     * WP REST automatically validates the X-WP-Nonce header via its own
     * rest_cookie_check_errors middleware, so no manual nonce check is needed.
     *
     * @return true|WP_Error
     */
    public function checkNonce(WP_REST_Request $request): bool|WP_Error
    {
        if (!current_user_can('manage_options')) {
            return new WP_Error(
                'rest_forbidden',
                'You do not have permission.',
                ['status' => 403]
            );
        }

        return true;
    }

    /**
     * Require (1) manage_options capability and (2) an active license.
     *
     * Base-tier installs without module-license have no LicenseGateInterface
     * binding, in which case this falls through to the nonce/capability check
     * only. Pro-tier installs receive a LicenseModule binding via the module's
     * bootstrap.php and the full license gate applies.
     *
     * @return true|WP_Error
     */
    public function checkLicensed(WP_REST_Request $request): bool|WP_Error
    {
        $nonceOk = $this->checkNonce($request);
        if ($nonceOk !== true) {
            return $nonceOk;
        }

        if ($this->licenseGate !== null && !$this->licenseGate->isActive()) {
            return new WP_Error(
                'license_inactive',
                'An active license is required to use this feature.',
                ['status' => 403]
            );
        }

        return true;
    }

    /**
     * Require a licence that is NOT the Envato marketplace tier.
     *
     * The server-side half of the Envato limits. The SPA already replaces these
     * surfaces with an explanation, so nobody reaches this in normal use - it is
     * here because a REST route is a public door and a stale tab, a cached SPA
     * bundle or a direct call must not walk through it.
     *
     * Composes with `checkLicensed`: this checks the TIER, that one checks that
     * a licence exists at all. Routes that need both list both.
     *
     * @return true|WP_Error
     */
    public function checkNotMarketplaceTier(WP_REST_Request $request): bool|WP_Error
    {
        $nonceOk = $this->checkNonce($request);
        if ($nonceOk !== true) {
            return $nonceOk;
        }

        if (\JkdToolkit\License::isMarketplaceTier()) {
            return new WP_Error(
                'envato_license_limit',
                'This feature is not included with an Envato license. Upgrade your license, or buy one directly from us, to use it.',
                ['status' => 403]
            );
        }

        return true;
    }

    /**
     * Require a logged-in user (used for the /nonce refresh endpoint).
     *
     * @return true|WP_Error
     */
    public function isLoggedIn(WP_REST_Request $request): bool|WP_Error
    {
        if (!is_user_logged_in()) {
            return new WP_Error(
                'rest_not_logged_in',
                'You must be logged in.',
                ['status' => 401]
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

    /**
     * Build the standardized error envelope from an ErrorResult.
     *
     * Carries the ErrorResult $data payload (e.g. preflight failure lists)
     * under a top-level `data` key when present. Accepts any ErrorResult,
     * including its Hub-flavored subclass HubApiError.
     */
    protected function errorResponse(ErrorResult $error): WP_REST_Response
    {
        $status = $error->httpStatus >= 100 ? $error->httpStatus : 503;

        $body = [
            'success' => false,
            'message' => $error->message,
            'code'    => $error->code,
        ];

        if ($error->data !== null) {
            $body['data'] = $error->data;
        }

        return new WP_REST_Response($body, $status);
    }

    /**
     * Unwrap a service result into the standard envelope: an ErrorResult (or its
     * HubApiError subclass) becomes the error envelope, anything else the success
     * envelope. Collapses the `if ($x instanceof ErrorResult) return
     * errorResponse($x); return successResponse($x)` idiom every handler repeated.
     */
    protected function respond(ErrorResult|array $result): WP_REST_Response
    {
        return $result instanceof ErrorResult
            ? $this->errorResponse($result)
            : $this->successResponse($result);
    }

    /**
     * Whether an error represents "data not yet available on Hub"
     * (pre-release / unpublished item) rather than a real failure.
     *
     * Used by Hub-consuming endpoints (Version Control, Changelog, ...) to
     * degrade gracefully to an empty / no-op response instead of forwarding
     * the error. Network errors, timeouts, rate limits, and 5xx keep surfacing
     * as errors so the user / cron can react.
     */
    protected function isHubDataMissing(ErrorResult $error): bool
    {
        // 404 = no record for this source_id on Hub.
        // 422 = Hub validation rejects because the underlying item config /
        //       release record is missing.
        if (in_array($error->code, ['network_error', 'rate_limited', 'wp_error', 'timeout'], true)) {
            return false;
        }
        return in_array($error->httpStatus, [404, 422], true);
    }
}
