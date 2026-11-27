<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Integrations\Rest;

use JkdToolkit\Api\AppRestController;
use JkdToolkit\Support\ErrorResult;
use JkdToolkit\Modules\Integrations\IntegrationsModule;
use JkdToolkit\Modules\Integrations\IntegrationsRegistrar;
use JkdToolkit\Modules\Integrations\ManagedPluginInstaller;
use JkdToolkit\Modules\PluginInstaller\PluginInstaller;
use JkdToolkit\Services\PublicCatalogClient;
use JkdToolkit\Support\Contracts\LicenseGateInterface;
use WP_REST_Request;
use WP_REST_Response;

/**
 * Base REST endpoints owned by the Integrations module.
 *
 *  GET  /integrations                          - status list with state
 *  POST /integrations/{slug}/toggle            - enable/disable (or activate/
 *                                                deactivate a public-catalog plugin)
 *  POST /integrations/{slug}/install           - install + activate a consumer
 *                                                wp.org-plugin integration (wp_org)
 *  GET  /integrations/{slug}/install/progress  - poll install progress
 *  POST /integrations/{slug}/remove            - deactivate + delete the plugin
 *  POST /integrations/refresh                  - re-sync the public catalogue
 *
 * Install in base/Lite is limited to consumer-declared wp.org-plugin integrations
 * (`install.source = wp_org`, registered via Integrations::registerWpPlugin) - a
 * wp.org plugin must not install external code. Hub catalogue integrations are
 * GATED here and install only through the Pro authorized layer (license).
 */
class IntegrationsRestController extends AppRestController
{
    private const REFRESH_THROTTLE = 'jkd_toolkit_integrations_refresh_throttle';
    private const THROTTLE_WINDOW  = 120;

    public function __construct(
        private readonly IntegrationsModule $integrations,
        private readonly IntegrationsRegistrar $registrar,
        private readonly ?ManagedPluginInstaller $installer = null,
        private readonly ?PublicCatalogClient $catalog = null,
        ?LicenseGateInterface $licenseGate = null,
    ) {
        parent::__construct($licenseGate);
    }

    /**
     * Is the requested integration part of this licence?
     *
     * Not a tier check - the rule is per ROW and lives in
     * {@see IntegrationsRegistrar::isWithheld()}. Refusing the whole Envato tier
     * would deny the rows the studio deliberately included; letting a withheld
     * one through would put a raw upstream 403 in front of the user.
     */
    public function checkRowIncluded(WP_REST_Request $request): bool|\WP_Error
    {
        $nonceOk = $this->checkNonce($request);
        if ($nonceOk !== true) {
            return $nonceOk;
        }

        $slug = (string) $request->get_param('slug');
        if ($slug !== '' && $this->registrar->isWithheld($slug)) {
            return new \WP_Error(
                'envato_license_limit',
                __('This integration is not included with an Envato license. Upgrade your license, or buy one directly from us, to use it.', 'jkd-toolkit'),
                ['status' => 403],
            );
        }
        if ($slug !== '' && $this->integrations->isUnsupported($slug)) {
            return new \WP_Error(
                'integration_unsupported',
                __('This integration does not work with your theme.', 'jkd-toolkit'),
                ['status' => 403],
            );
        }

        return true;
    }

    public function list(WP_REST_Request $request): WP_REST_Response
    {
        return $this->successResponse([
            'integrations' => $this->integrations->getStatus(),
        ]);
    }

    public function toggle(WP_REST_Request $request): WP_REST_Response
    {
        $slug    = sanitize_key((string) $request->get_param('slug'));
        $enabled = (bool) $request->get_param('enabled');

        $result = $this->integrations->toggle($slug, $enabled);
        if ($result === null) {
            return $this->notFound($slug);
        }
        return $this->successResponse(['integrations' => $result]);
    }

    public function install(WP_REST_Request $request): WP_REST_Response
    {
        if (!current_user_can('install_plugins')) {
            return $this->errorResponse(new ErrorResult(
                code: 'cannot_install',
                message: __('You are not allowed to install plugins on this site.', 'jkd-toolkit'),
                httpStatus: 403,
            ));
        }
        $slug       = sanitize_key((string) $request->get_param('slug'));
        $descriptor = $this->registrar->get($slug);
        if ($descriptor === null) {
            return $this->notFound($slug);
        }

        // Base/Lite installs ONLY consumer-declared wp.org-plugin integrations.
        // Hub catalogue integrations are gated here - they install solely through
        // the Pro authorized layer (a wp.org plugin must not install external code).
        if ($descriptor->install === null
            || ($descriptor->install['source'] ?? null) !== \JkdToolkit\Modules\Integrations\IntegrationDescriptor::INSTALL_SOURCE_WP_ORG) {
            return $this->errorResponse(new ErrorResult(
                code: 'not_installable',
                message: __('This integration needs the Pro plugin and a license to install.', 'jkd-toolkit'),
                httpStatus: 403,
            ));
        }

        $result = $this->integrations->installWpOrg($slug);
        if (!$result['success']) {
            return $this->errorResponse(new ErrorResult(
                code: 'install_failed',
                message: $result['error'] ?? __('Install failed.', 'jkd-toolkit'),
                httpStatus: 500,
            ));
        }

        return $this->successResponse([
            'plugin_file'  => $result['plugin_file'],
            'integrations' => $this->integrations->getStatus(),
        ]);
    }

    public function installProgress(WP_REST_Request $request): WP_REST_Response
    {
        $slug     = sanitize_key((string) $request->get_param('slug'));
        $progress = $this->installer?->getProgress('integration_' . $slug);
        return $this->successResponse([
            'progress' => $progress ?? ['phase' => PluginInstaller::PHASE_PENDING],
        ]);
    }

    public function remove(WP_REST_Request $request): WP_REST_Response
    {
        if (!current_user_can('delete_plugins')) {
            return $this->errorResponse(new ErrorResult(
                code: 'cannot_delete',
                message: __('You are not allowed to delete plugins on this site.', 'jkd-toolkit'),
                httpStatus: 403,
            ));
        }
        $slug = sanitize_key((string) $request->get_param('slug'));
        if ($this->registrar->get($slug) === null) {
            return $this->notFound($slug);
        }

        $error = $this->integrations->remove($slug);
        if ($error !== null) {
            return $this->errorResponse(new ErrorResult(
                code: 'remove_failed',
                message: $error,
                httpStatus: 500,
            ));
        }

        return $this->successResponse(['integrations' => $this->integrations->getStatus()]);
    }

    public function refresh(WP_REST_Request $request): WP_REST_Response
    {
        if (get_transient(self::REFRESH_THROTTLE) !== false) {
            return $this->errorResponse(new ErrorResult(
                code: 'throttled',
                message: __('You just refreshed. Wait a moment, then try again.', 'jkd-toolkit'),
                httpStatus: 429,
            ));
        }
        set_transient(self::REFRESH_THROTTLE, 1, self::THROTTLE_WINDOW);

        $this->catalog?->flush();
        // Rebuild so the just-flushed public catalogue is re-fetched and the new
        // descriptors land in THIS response, not only on the next page load.
        $this->integrations->rebuildRegistry();

        return $this->successResponse(['integrations' => $this->integrations->getStatus()]);
    }

    private function notFound(string $slug): WP_REST_Response
    {
        return $this->errorResponse(new ErrorResult(
            code: 'integration_not_found',
            /* translators: %s: integration slug. */
            message: sprintf(__('Integration %s not found.', 'jkd-toolkit'), $slug),
            httpStatus: 404,
        ));
    }
}
