<?php

declare(strict_types=1);

namespace JkdToolkit\Api\Rest;

use JkdToolkit\Api\AbstractRestController;
use JkdToolkit\Support\ErrorResult;
use WP_REST_Request;
use WP_REST_Response;

/**
 * The two manual refresh passes on Preferences > Advanced.
 *
 * `POST /caches/invalidate` clears + re-syncs the DOWNLOADED data (item info,
 * catalogues, public feeds). `POST /css/regenerate` drops the generated
 * front-end CSS so the next visitor rebuilds it.
 *
 * They are separate on purpose. Downloaded data is a network pass that can fail
 * on a site with no route to Hub; regenerating CSS is local and always works. A
 * broken layout must not require a Hub round trip to fix, and a Hub refresh must
 * not silently re-download every self-hosted font file.
 *
 * Orchestration only, both of them: each fires its action and each owner clears
 * its own store. A cache re-sync keeps the last good data on a fetch error, so a
 * partial run leaves valid (stale) data, never empty.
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

    // The CSS pass gets its OWN lock and throttle: it is local and fast, so
    // sharing the network pass's 90-second window would make a layout fix wait
    // on a catalogue refresh the user did not ask for.
    public const CSS_LOCK     = 'jkd_toolkit_css_regenerate_lock';
    public const CSS_THROTTLE = 'jkd_toolkit_css_regenerate_throttle';
    public const CSS_WINDOW   = 15; // seconds between manual runs.

    /**
     * Drop every cached stylesheet the toolkit generates - Theme Options tokens,
     * the Customizer's front-end CSS, the Style Kits catalogue and the local
     * font CSS - so the next front-end request rebuilds them from current values.
     *
     * It regenerates by INVALIDATING, not by building here: the generators need a
     * front-end request (enqueued handles, the theme's own stylesheets), so
     * building in wp-admin would produce a different stylesheet from the one the
     * visitor gets.
     */
    public function regenerateCss(WP_REST_Request $request): WP_REST_Response
    {
        if (get_transient(self::CSS_THROTTLE) !== false) {
            return $this->errorResponse(new ErrorResult(
                code: 'throttled',
                message: 'You just rebuilt the styles. Wait a moment before trying again.',
                httpStatus: 429,
            ));
        }

        if (get_transient(self::CSS_LOCK) !== false) {
            return $this->errorResponse(new ErrorResult(
                code: 'in_progress',
                message: 'A rebuild is already running.',
                httpStatus: 409,
            ));
        }

        set_transient(self::CSS_LOCK, 1, 60);

        do_action('jkd-toolkit/css/regenerate');

        delete_transient(self::CSS_LOCK);
        set_transient(self::CSS_THROTTLE, 1, self::CSS_WINDOW);

        return $this->successResponse(['regenerated' => true]);
    }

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
