<?php

declare(strict_types=1);

namespace JkdToolkit\Support\Contracts;

interface ModuleInterface
{
    /**
     * Register hooks and container bindings.
     * No side effects - other modules may not be registered yet.
     */
    public function register(): void;

    /**
     * Perform initialization that depends on other modules being registered.
     */
    public function boot(): void;
}
