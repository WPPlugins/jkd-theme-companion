<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\Rest;

class FontsRoutes
{
    public function __construct(
        private readonly FontsCatalogController $catalog,
        private readonly FontsProvidersController $providers,
        private readonly ?FontsLibraryController $library = null,
        private readonly ?FontsSettingsController $settings = null,
    ) {}

    public function register(string $namespace): void
    {
        // Base-tier Fonts Library is free functionality (system + self-hosted
        // Google fonts, library curation, settings). Capability-only auth - it
        // must never depend on the Pro License module. Pro features (custom
        // uploads, provider API keys) are gated at their own layer: the upload
        // routes ship in module-fonts-uploads behind an active license, and the
        // SPA renders locked placeholders for the Pro providers/tabs.
        $permission = static function () {
            return current_user_can('edit_theme_options');
        };

        register_rest_route($namespace, '/fonts/catalog', [
            'methods'             => 'GET',
            'permission_callback' => $permission,
            'callback'            => function (\WP_REST_Request $r) {
                $out = $this->catalog->list([
                    'page'     => (int) $r->get_param('page'),
                    'per_page' => (int) $r->get_param('per_page'),
                    'source'   => $r->get_param('source'),
                    'search'   => $r->get_param('search'),
                ]);
                return new \WP_REST_Response($out['data'], $out['status']);
            },
        ]);

        register_rest_route($namespace, '/fonts/catalog/refresh', [
            'methods'             => 'POST',
            'permission_callback' => $permission,
            'callback'            => function (\WP_REST_Request $r) {
                $out = $this->catalog->refresh(['provider' => $r->get_param('provider')]);
                return new \WP_REST_Response($out['data'], $out['status']);
            },
        ]);

        register_rest_route($namespace, '/fonts/providers', [
            'methods'             => 'GET',
            'permission_callback' => $permission,
            'callback'            => function () {
                $out = $this->providers->list();
                return new \WP_REST_Response($out['data'], $out['status']);
            },
        ]);

        register_rest_route($namespace, '/fonts/providers/(?P<slug>[a-z0-9_-]+)/configure', [
            'methods'             => 'POST',
            'permission_callback' => $permission,
            'callback'            => function (\WP_REST_Request $r) {
                $out = $this->providers->configure((string) $r->get_param('slug'), (array) $r->get_json_params());
                return new \WP_REST_Response($out['data'], $out['status']);
            },
        ]);

        register_rest_route($namespace, '/fonts/providers/(?P<slug>[a-z0-9_-]+)/test', [
            'methods'             => 'POST',
            'permission_callback' => $permission,
            'callback'            => function (\WP_REST_Request $r) {
                $out = $this->providers->test((string) $r->get_param('slug'));
                return new \WP_REST_Response($out['data'], $out['status']);
            },
        ]);

        if ($this->library !== null) {
            $lib = $this->library;

            register_rest_route($namespace, '/fonts/library', [
                'methods'             => 'GET',
                'permission_callback' => $permission,
                'callback'            => function () use ($lib) {
                    $out = $lib->list();
                    return new \WP_REST_Response($out['data'], $out['status']);
                },
            ]);

            register_rest_route($namespace, '/fonts/library', [
                'methods'             => 'POST',
                'permission_callback' => $permission,
                'callback'            => function (\WP_REST_Request $r) use ($lib) {
                    $out = $lib->add((array) $r->get_json_params());
                    return new \WP_REST_Response($out['data'], $out['status']);
                },
            ]);

            register_rest_route($namespace, '/fonts/library/(?P<slug>[a-z0-9_-]+)', [
                'methods'             => 'PATCH',
                'permission_callback' => $permission,
                'callback'            => function (\WP_REST_Request $r) use ($lib) {
                    $params = array_merge((array) $r->get_json_params(), ['slug' => $r->get_param('slug')]);
                    $out = $lib->update($params);
                    return new \WP_REST_Response($out['data'], $out['status']);
                },
            ]);

            register_rest_route($namespace, '/fonts/library/(?P<slug>[a-z0-9_-]+)', [
                'methods'             => 'DELETE',
                'permission_callback' => $permission,
                'callback'            => function (\WP_REST_Request $r) use ($lib) {
                    $out = $lib->remove(['slug' => $r->get_param('slug')]);
                    return new \WP_REST_Response($out['data'], $out['status']);
                },
            ]);
        }

        if ($this->settings !== null) {
            $st = $this->settings;

            register_rest_route($namespace, '/fonts/settings', [
                'methods'             => 'GET',
                'permission_callback' => $permission,
                'callback'            => function () use ($st) {
                    $out = $st->get();
                    return new \WP_REST_Response($out['data'], $out['status']);
                },
            ]);

            register_rest_route($namespace, '/fonts/settings', [
                'methods'             => 'POST',
                'permission_callback' => $permission,
                'callback'            => function (\WP_REST_Request $r) use ($st) {
                    $out = $st->update((array) $r->get_json_params());
                    return new \WP_REST_Response($out['data'], $out['status']);
                },
            ]);

            register_rest_route($namespace, '/fonts/cache/flush', [
                'methods'             => 'POST',
                'permission_callback' => $permission,
                'callback'            => function () use ($st) {
                    $out = $st->flush();
                    return new \WP_REST_Response($out['data'], $out['status']);
                },
            ]);
        }
    }
}
