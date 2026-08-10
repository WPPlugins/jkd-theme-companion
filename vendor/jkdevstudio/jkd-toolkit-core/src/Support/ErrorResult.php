<?php

declare(strict_types=1);

namespace JkdToolkit\Support;

/**
 * Immutable, transport-agnostic error DTO used across the whole toolkit.
 *
 * This lives in core (always present in every build) so base-tier code -
 * child-theme generation, backup import, theme-options validation, the core
 * REST controller - can return structured errors without depending on the
 * Pro-only Hub client. {@see \JkdToolkit\Api\HubApiError} is the Hub-flavored
 * subclass used by Hub-consuming Pro modules.
 *
 * Machine-readable codes are caller-defined (e.g. network_error, rate_limited,
 * hub_error, missing_name, slug_already_exists).
 */
class ErrorResult
{
    public function __construct(
        public readonly string $code,
        public readonly string $message,
        public readonly int    $httpStatus,
        public readonly bool   $isRetryable = false,
        public readonly mixed  $data = null,
    ) {}
}
