<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

/**
 * Value object representing the result of a backup import validation.
 */
class ValidationResult
{
    public function __construct(
        public readonly bool   $accepted,
        public readonly string $errorCode    = '',
        public readonly string $errorMessage = '',
        public readonly array  $warnings     = [],
    ) {}

    public static function reject(string $code, string $message): self
    {
        return new self(accepted: false, errorCode: $code, errorMessage: $message);
    }

    public static function pass(array $warnings = []): self
    {
        return new self(accepted: true, warnings: $warnings);
    }
}
