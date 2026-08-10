<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

/**
 * Minimal logger contract for HubClient and other services.
 *
 * Using a local interface (rather than PSR-3) keeps the plugin dependency-free
 * while still enabling test doubles without extending the final LogService class.
 */
interface LoggerInterface
{
    /**
     * Log a warning-level message.
     *
     * @param string               $message
     * @param array<string, mixed> $context
     */
    public function warning(string $message, array $context = []): void;

    /**
     * Log an error-level message.
     *
     * @param string               $message
     * @param array<string, mixed> $context
     */
    public function error(string $message, array $context = []): void;
}
