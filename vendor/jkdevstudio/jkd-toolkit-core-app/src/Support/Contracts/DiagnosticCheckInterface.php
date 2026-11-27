<?php

declare(strict_types=1);

namespace JkdToolkit\Support\Contracts;

interface DiagnosticCheckInterface
{
    /**
     * Run the diagnostic check.
     *
     * Returns array with keys:
     *   - id       (string)           Unique check identifier (e.g. 'redis_check')
     *   - label    (string)           Human-readable name for the check
     *   - status   (pass|warning|fail) Result severity
     *   - message  (string)           Short description of the current state
     *   - hint     (string|null)      Actionable remediation tip - null on pass
     *   - category (server|wordpress|theme|plugins|hub) Category for grouping
     *
     * @return array<string, mixed>
     */
    public function run(): array;
}
