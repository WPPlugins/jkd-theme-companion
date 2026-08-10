<?php

declare(strict_types=1);

namespace JkdToolkit;

use JkdToolkit\Modules\License\LicenseModule;

/**
 * Read-only license API.
 *
 * The canonical, stable surface theme/integration code (and a Pro companion)
 * uses to gate premium content on the license state, WITHOUT reaching into the
 * container or re-implementing any license logic.
 *
 * Declared in core so a base build still answers `isActive()` (false) - the
 * richer readers resolve the Pro License module through the container and
 * degrade to safe "not licensed" defaults when it is absent or called before
 * boot.
 *
 *   if (JkdToolkit\License::isActive()) {
 *       // render / enable the Pro feature
 *   } elseif (JkdToolkit\License::inGrace()) {
 *       // still allowed, but nudge the user to re-verify
 *   } else {
 *       // deactivated / expired - cut off the Pro content
 *   }
 */
final class License
{
    /**
     * Whether the site currently holds a valid, active (or grace-period)
     * license. The canonical read for gating PRO functionality.
     *
     * License-module-backed via the `jkd-toolkit/license/active` filter; in a base
     * build nothing answers the filter and it returns false.
     */
    public static function isActive(): bool
    {
        return function_exists('apply_filters')
            ? (bool) apply_filters('jkd-toolkit/license/active', false)
            : false;
    }

    /**
     * Current license state. One of: 'active', 'grace_period', 'inactive',
     * 'expired', 'blocked', 'unverified'. Returns 'inactive' when the License
     * module is unavailable.
     */
    public static function status(): string
    {
        $module = self::module();
        if ($module === null) {
            return 'inactive';
        }
        return (string) ($module->getStatus()['status'] ?? 'inactive');
    }

    /**
     * Whether the license is in the verification grace period - access is still
     * granted, but verification is failing and will lapse if not recovered.
     */
    public static function inGrace(): bool
    {
        return self::status() === 'grace_period';
    }

    /**
     * Whether there is no active license to grant access. The inverse of
     * isActive() (excluding the transient grace window, which isActive() covers).
     */
    public static function isDeactivated(): bool
    {
        return !self::isActive();
    }

    /**
     * Full read-only status snapshot (purchase code stripped). Returns a minimal
     * inactive shape when the License module is unavailable.
     *
     * @return array<string, mixed>
     */
    public static function snapshot(): array
    {
        $module = self::module();
        if ($module === null) {
            return ['status' => 'inactive'];
        }
        $status                  = $module->getStatus();
        $status['purchase_code'] = '';
        return $status;
    }

    /**
     * Resolve the License module from the container, or null when unavailable
     * (module absent, or called before the container is built).
     */
    private static function module(): ?LicenseModule
    {
        if (!class_exists(Bootstrap::class)) {
            return null;
        }
        $container = Bootstrap::container();
        if ($container === null || !$container->has(LicenseModule::class)) {
            return null;
        }
        return $container->make(LicenseModule::class);
    }
}
