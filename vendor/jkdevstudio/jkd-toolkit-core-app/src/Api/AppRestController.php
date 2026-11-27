<?php

declare(strict_types=1);

namespace JkdToolkit\Api;

use JkdToolkit\Support\Contracts\LicenseGateInterface;
use JkdToolkit\Support\ErrorResult;
use WP_Error;
use WP_REST_Request;
use WP_REST_Response;

/**
 * REST controller base for the admin app: adds the permission callbacks that
 * depend on the license (an active license, the marketplace tier) or on site
 * administration rights, and the Hub data-missing rule.
 *
 * checkLicensed degrades to checkNonce when no LicenseGateInterface is bound.
 */
abstract class AppRestController extends AbstractRestController
{
    public function __construct(
        protected readonly ?LicenseGateInterface $licenseGate = null,
    ) {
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
                __('You must be logged in.', 'jkd-toolkit'),
                ['status' => 401]
            );
        }

        return true;
    }

    /**
     * Build the standardized error envelope from an ErrorResult.
     *
     * Carries the ErrorResult $data payload (e.g. preflight failure lists)
     * under a top-level `data` key when present. Accepts any ErrorResult,
     * including its subclasses.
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
     * Unwrap a service result into the standard envelope: an ErrorResult (or a
     * subclass) becomes the error envelope, anything else the success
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
     * For actions a theme editor must not take even though the page is theirs:
     * installing updates or rollbacks, wiping or importing all toolkit data,
     * letting an outside AI client in. Sites often give editors
     * edit_theme_options for menus and widgets; these need manage_options too.
     *
     * @return true|WP_Error
     */
    public function checkSiteAdmin(WP_REST_Request $request): bool|WP_Error
    {
        $ok = $this->checkNonce($request);
        if ($ok !== true) {
            return $ok;
        }

        return current_user_can('manage_options')
            ? true
            : new WP_Error('rest_forbidden', __('You do not have permission.', 'jkd-toolkit'), ['status' => 403]);
    }

    /**
     * Require (1) edit_theme_options capability and (2) an active license.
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
                __('An active license is required to use this feature.', 'jkd-toolkit'),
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

        if (class_exists(\JkdToolkit\License::class) && \JkdToolkit\License::isMarketplaceTier()) {
            return new WP_Error(
                'envato_license_limit',
                __('This feature is not included with an Envato license. Upgrade your license, or buy one directly from us, to use it.', 'jkd-toolkit'),
                ['status' => 403]
            );
        }

        return true;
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
