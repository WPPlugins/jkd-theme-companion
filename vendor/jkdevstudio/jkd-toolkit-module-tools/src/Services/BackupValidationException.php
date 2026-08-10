<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

use RuntimeException;

/**
 * Thrown when a backup payload fails structural validation. Carries the
 * ValidationResult so callers can surface the reject code/message.
 */
final class BackupValidationException extends RuntimeException
{
    public function __construct(public readonly ValidationResult $result)
    {
        parent::__construct($result->errorMessage !== '' ? $result->errorMessage : 'Backup payload failed validation.');
    }
}
