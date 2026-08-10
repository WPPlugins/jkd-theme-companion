<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\AI\Prompts;

use WP\MCP\Domain\Prompts\McpPromptBuilder;

/**
 * "Look over my settings and tell me what is wrong."
 *
 * A read-only second opinion. The instruction not to write anything is the point:
 * asked to review, an assistant will otherwise start fixing, and the user gets
 * changes they never approved along with the answer they wanted.
 */
final class ReviewThemeSettingsPrompt extends McpPromptBuilder
{
    protected function configure(): void
    {
        $this->name        = 'review-theme-settings';
        $this->title       = __('Review my settings', 'jkd-toolkit');
        $this->description = __('Read the current settings and point out problems, without changing anything.', 'jkd-toolkit');
        $this->add_argument('focus', __('What to look at: accessibility, performance, or leave empty for everything', 'jkd-toolkit'), false);
    }

    /**
     * @param array<string,mixed> $arguments
     * @return array<string,mixed>
     */
    public function handle(array $arguments): array
    {
        $focus = isset($arguments['focus']) ? trim((string) $arguments['focus']) : '';

        $text = "Review this WordPress theme's current settings and report back. Do not change anything.\n\n"
            . "Read jkd-toolkit/theme-options-get, jkd-toolkit/customizer-get, jkd-toolkit/fonts-list and jkd-toolkit/diagnostics-run.\n\n"
            . "Then list what you find, worst first. For each one give the field, what is set now, and why it is a problem. Skip anything that is merely a matter of taste.\n\n"
            . "If everything looks fine, say so rather than inventing findings.";

        if ($focus !== '') {
            $text .= "\n\nFocus on: " . $focus;
        }

        return ['text' => $text];
    }

    /**
     * @param array<string,mixed> $arguments
     */
    public function has_permission(array $arguments): bool
    {
        return current_user_can('manage_options');
    }
}
