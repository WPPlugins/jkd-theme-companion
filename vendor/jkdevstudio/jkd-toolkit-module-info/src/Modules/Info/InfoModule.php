<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Info;

use JkdToolkit\Support\Contracts\ModuleInterface;

/**
 * Info / Status module - BASE tier.
 *
 * A thin marker module: its only job is to exist in the container so
 * `AvailableModulesRegistry` (slug `info`) lights up the in-app sidebar nav
 * item and the SPA renders the Info page. All real work lives in InfoService
 * (payload assembly) + InfoRestController (GET /info). No lifecycle hooks are
 * needed, so register()/boot() are intentionally empty.
 */
class InfoModule implements ModuleInterface
{
    public function register(): void {}

    public function boot(): void {}
}
