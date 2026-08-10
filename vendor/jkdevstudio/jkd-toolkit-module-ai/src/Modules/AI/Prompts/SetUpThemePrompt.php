<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\AI\Prompts;

use WP\MCP\Domain\Prompts\McpPromptBuilder;

/**
 * "Set this theme up for me."
 *
 * The single most-asked job, and the one an assistant improvises worst: without
 * direction it starts writing theme options before it has read the schema, or
 * installs integrations nobody asked for. The order below is the order that
 * works - read the whole picture first, propose, then write once.
 */
final class SetUpThemePrompt extends McpPromptBuilder
{
    protected function configure(): void
    {
        $this->name        = 'set-up-theme';
        $this->title       = __('Set up this theme', 'jkd-toolkit');
        $this->description = __('Walk through the theme settings for a new site and suggest what to change.', 'jkd-toolkit');
        $this->add_argument('site_description', __('What the site is for', 'jkd-toolkit'), false);
    }

    /**
     * @param array<string,mixed> $arguments
     * @return array<string,mixed>
     */
    public function handle(array $arguments): array
    {
        $about = isset($arguments['site_description']) ? trim((string) $arguments['site_description']) : '';

        $text = "Help set up this WordPress theme.\n\n"
            . "Work in this order:\n"
            . "1. Read jkd-toolkit/get-status, jkd-toolkit/theme-options-get and jkd-toolkit/customizer-get before changing anything. The schema tells you which fields exist and what they accept; do not guess field ids.\n"
            . "2. Read jkd-toolkit/integrations-list and jkd-toolkit/fonts-list to see what is already available.\n"
            . "3. Show the user the changes you intend to make, grouped by area, and wait for them to agree.\n"
            . "4. Apply them in one jkd-toolkit/theme-options-save and one jkd-toolkit/customizer-save rather than a field at a time.\n\n"
            . "Theme options control how the site behaves. The customizer controls how it looks. They are stored separately, so do not copy values between them.\n\n"
            . "Leave anything you are unsure about alone and say so.";

        if ($about !== '') {
            $text .= "\n\nThe site is for: " . $about;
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
