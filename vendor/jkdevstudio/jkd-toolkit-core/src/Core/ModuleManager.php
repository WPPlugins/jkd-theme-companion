<?php

declare(strict_types=1);

namespace JkdToolkit\Core;

use JkdToolkit\Support\Contracts\ModuleInterface;

class ModuleManager
{
    /** @var list<array{module: ModuleInterface, predicate: ?\Closure}> */
    private array $entries = [];

    /**
     * Register an unconditional (mandatory) module.
     */
    public function register(ModuleInterface $module): void
    {
        $this->entries[] = ['module' => $module, 'predicate' => null];
    }

    /**
     * Register an optional module behind a boolean predicate. The predicate is
     * evaluated at boot() time so config can be loaded after registration.
     */
    public function registerIf(ModuleInterface $module, \Closure $predicate): void
    {
        $this->entries[] = ['module' => $module, 'predicate' => $predicate];
    }

    /**
     * Two-phase lifecycle: register > boot. Disabled modules are skipped
     * before register() so no hooks attach and no REST routes register.
     */
    public function boot(): void
    {
        $active = [];

        foreach ($this->entries as $entry) {
            $predicate = $entry['predicate'];
            if ($predicate !== null && !$predicate()) {
                continue;
            }
            $active[] = $entry['module'];
        }

        foreach ($active as $module) {
            $module->register();
        }

        foreach ($active as $module) {
            $module->boot();
        }
    }
}
