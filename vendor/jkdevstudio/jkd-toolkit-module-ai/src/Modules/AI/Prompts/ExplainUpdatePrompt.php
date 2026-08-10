<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\AI\Prompts;

use WP\MCP\Domain\Prompts\McpPromptBuilder;

/**
 * "What changed, and does it affect me?"
 *
 * A changelog is written for whoever ships the theme, not for whoever runs the
 * site. This turns one into the answer the site owner actually wants: whether
 * anything they have configured is about to behave differently.
 */
final class ExplainUpdatePrompt extends McpPromptBuilder
{
    protected function configure(): void
    {
        $this->name        = 'explain-update';
        $this->title       = __('Explain the latest update', 'jkd-toolkit');
        $this->description = __('Turn the changelog into plain language and say what it means for this site.', 'jkd-toolkit');
    }

    /**
     * @param array<string,mixed> $arguments
     * @return array<string,mixed>
     */
    public function handle(array $arguments): array
    {
        return ['text' =>
            "Explain the latest theme update to the person who runs this site.\n\n"
            . "Read jkd-toolkit/updates-status and jkd-toolkit/changelog-get, then jkd-toolkit/theme-options-get so you know what is actually configured here.\n\n"
            . "Answer three things:\n"
            . "- What changed, in plain language. No version numbers in the summary.\n"
            . "- Whether any of it touches a setting this site uses. Name the setting.\n"
            . "- Whether anything needs doing before updating.\n\n"
            . "If the update is routine and touches nothing they have set, say that in one line and stop.",
        ];
    }

    /**
     * @param array<string,mixed> $arguments
     */
    public function has_permission(array $arguments): bool
    {
        return current_user_can('manage_options');
    }
}
