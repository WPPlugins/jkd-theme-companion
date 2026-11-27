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
 * Declared in core-app (bundled, Lite, Pro; absent from the free theme on its
 * own, so code the free theme can run guards with class_exists()). Without the
 * License module `isActive()` answers false, and the richer readers resolve the
 * Pro License module through the container and degrade to safe "not licensed"
 * defaults when it is absent or called before boot.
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
     * License-module-backed via the `jkd-toolkit/license/active` filter; without
     * the License module nothing answers the filter and it returns false.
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
     * The COMMERCIAL tier of the active licence: 'regular' (the Envato
     * marketplace tier), 'premium' or 'agency', or 'free' for a product given
     * away (its own state, not a rung of that ladder). Empty string when unknown -
     * no License module, no licence, or a licence activated before Hub started
     * reporting the tier and not yet re-verified.
     *
     * The tier is NOT the source: an Envato-sourced key that was upgraded stays
     * `source = envato` forever and only the tier moves. Never answer "what did
     * they buy" from the source.
     */
    public static function tier(): string
    {
        $module = self::module();
        if ($module === null) {
            return '';
        }
        return (string) ($module->getStatus()['tier'] ?? '');
    }

    /**
     * Whether the licence includes automatic updates.
     *
     * Reads Hub's own flag rather than testing the tier by hand - the
     * entitlement ladder is Hub's to move, and it has moved once already.
     * Defaults to TRUE when unknown: this gates a marketing lock, not access,
     * and Hub re-decides entitlement server-side on every update and download
     * call. Locking a customer out on missing data would be the worse failure.
     */
    public static function automaticUpdates(): bool
    {
        $module = self::module();
        if ($module === null) {
            return true;
        }
        $flag = $module->getStatus()['automatic_updates'] ?? null;
        return $flag === null ? true : (bool) $flag;
    }

    /**
     * Whether the site runs on the marketplace (Envato Regular) tier, whose
     * entitlements exclude integrations, automatic updates, rollback and demos
     * published after the marketplace release.
     *
     * FAILS OPEN by design. It is true only for an ACTIVE licence that reports
     * `tier === 'regular'`; an unknown tier, an inactive licence and a base
     * build all read false. An unlicensed install is already gated by the Pro
     * lock, and a licence that has not re-verified since the tier shipped must
     * not lose features it paid for while it waits for the next cron run.
     */
    public static function isMarketplaceTier(): bool
    {
        return self::isActive() && self::tier() === 'regular';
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
