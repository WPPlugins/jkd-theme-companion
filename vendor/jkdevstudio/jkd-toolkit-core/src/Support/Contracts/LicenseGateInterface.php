<?php

declare(strict_types=1);

namespace JkdToolkit\Support\Contracts;

/**
 * Contract for license activation state queried by license-gated REST endpoints.
 *
 * Implemented by `JkdToolkit\Modules\License\LicenseModule` in the module-license
 * package (Pro tier). In base-tier distributions where module-license is not
 * installed, no implementation is bound and AbstractRestController treats every
 * caller as licensed (admin nonce remains the only gate).
 *
 * This contract is intentionally minimal: keeping it to one boolean method
 * avoids leaking license business rules - status enums, grace-period semantics,
 * Hub round-trips - into base-tier code that has no notion of licensing.
 */
interface LicenseGateInterface
{
    /**
     * Whether the current install holds a valid, active license.
     *
     * Implementations should return true for active *and* grace-period states
     * and false for everything else (inactive, expired, blocked, unverified).
     */
    public function isActive(): bool;
}
