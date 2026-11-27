<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\AI;

use JkdToolkit\Support\Contracts\ModuleInterface;

/**
 * AI page marker module.
 *
 * Its presence lights up the `ai` slug in AvailableModulesRegistry (the SPA /ai
 * page + nav). bootstrap.php wires the rest:
 *   - StatusAbility - registers the `jkd-toolkit/get-status` core Ability
 *                     (-> REST wp-abilities/v1, and an MCP tool when module-mcp
 *                     is present).
 *   - StatusCli     - `wp jkd-toolkit status`.
 *
 * The MCP server lives in module-mcp. register()/boot() stay empty (all wiring
 * is in bootstrap.php).
 */
class AIModule implements ModuleInterface
{
    public function register(): void {}

    public function boot(): void {}
}
