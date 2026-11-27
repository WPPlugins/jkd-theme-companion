<?php

declare(strict_types=1);

namespace JkdToolkit\Api\Rest;

use JkdToolkit\Api\AppRestController;
use JkdToolkit\Services\CustomizerService;
use WP_REST_Request;
use WP_REST_Response;

/**
 * POST /customizer/reset - the SPA-side alias of the native Customizer "Reset to
 * defaults" control. Clears every declared Customizer field's stored value (reads
 * then fall back to the field defaults), touching ONLY the customizer.* container
 * - never Theme Options (options.*).
 *
 * Capability-gated (edit_theme_options via checkNonce); the Customizer is always active.
 */
class CustomizerRestController extends AppRestController
{
    public function __construct(private readonly CustomizerService $customizer)
    {
        parent::__construct(null);
    }

    public function reset(WP_REST_Request $request): WP_REST_Response
    {
        $this->customizer->resetToDefaults();

        return $this->successResponse(['reset' => true]);
    }
}
