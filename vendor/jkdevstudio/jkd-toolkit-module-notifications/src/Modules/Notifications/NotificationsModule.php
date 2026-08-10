<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Notifications;

use JkdToolkit\Support\Contracts\ModuleInterface;

/**
 * Notifications module.
 *
 * A thin marker module: its presence registers the `notifications` slug
 * (sidebar nav + unread badge) and makes the SPA render the inbox page. The
 * real work lives in NotificationsService (store + dedupe + read-state) and
 * NotificationsRestController (REST); pushing is done via the
 * `\JkdToolkit\Notices::push()` helper. No lifecycle hooks are needed, so
 * register()/boot() are intentionally empty.
 */
class NotificationsModule implements ModuleInterface
{
    public function register(): void {}

    public function boot(): void {}
}
