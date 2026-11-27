<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Announcements;

use JkdToolkit\Support\Contracts\ModuleInterface;

/**
 * Announcements / What's New module.
 *
 * A thin marker module: its presence in the container lights up the
 * `announcements` slug in AvailableModulesRegistry (the sidebar What's New
 * launcher).
 * All work lives in AnnouncementsService (fetch + cache) and the REST
 * controller, so register()/boot() are empty.
 */
class AnnouncementsModule implements ModuleInterface
{
    public function register(): void {}

    public function boot(): void {}
}
