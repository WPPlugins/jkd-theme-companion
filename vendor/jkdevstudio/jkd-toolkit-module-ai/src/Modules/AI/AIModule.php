<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\AI;

use JkdToolkit\Support\Contracts\ModuleInterface;

/**
 * AI + MCP marker module.
 *
 * Its presence lights up the `ai` slug in AvailableModulesRegistry (the SPA /ai
 * page + nav). The real work is split across feature-detected adapters wired in
 * bootstrap.php:
 *   - StatusAbility    - registers the `jkd-toolkit/get-status` core Ability
 *                        (-> REST wp-abilities/v1 + MCP tool).
 *   - JkdToolkitMcpServer  - stands up the JkdToolkit MCP server (wordpress/mcp-adapter).
 *
 * Everything degrades cleanly when the AI/MCP pieces are absent, so
 * register()/boot() stay empty (all wiring is in bootstrap.php).
 */
class AIModule implements ModuleInterface
{
    public function register(): void {}

    public function boot(): void {}
}
