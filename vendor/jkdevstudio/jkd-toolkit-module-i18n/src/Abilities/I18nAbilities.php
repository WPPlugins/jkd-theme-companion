<?php

declare(strict_types=1);

namespace JkdToolkit\Abilities;

use JkdToolkit\I18n;

/**
 * Which translation plugin, if any, is running.
 *
 * Small, but it answers a question that changes what every other answer means:
 * on a WPML or Polylang site the theme options a caller reads back are the ones
 * for the current language, and a value written without knowing that lands in a
 * language nobody was looking at.
 *
 * MCP exposure is owned by module-mcp's FrameworkTools list.
 */
final class I18nAbilities
{
    public function register(): void
    {
        wp_register_ability('jkd-toolkit/i18n-status', [
            'label'               => __('Get translation status', 'jkd-toolkit'),
            'description'         => __('Reports whether a translation plugin is running on this site.', 'jkd-toolkit'),
            'category'            => 'jkd-toolkit',
            'input_schema'        => ['type' => 'object', 'properties' => (object) [], 'additionalProperties' => false],
            'output_schema'       => [
                'type'       => 'object',
                'properties' => [
                    'multilingual' => ['type' => 'boolean'],
                    'wpml'         => ['type' => 'boolean'],
                    'polylang'     => ['type' => 'boolean'],
                    'locale'       => ['type' => 'string'],
                ],
            ],
            'permission_callback' => static fn(): bool => current_user_can('edit_theme_options'),
            'execute_callback'    => static function (array $input = []): array {
                $wpml     = I18n::wpmlActive();
                $polylang = I18n::polylangActive();

                return [
                    'multilingual' => $wpml || $polylang,
                    'wpml'         => $wpml,
                    'polylang'     => $polylang,
                    'locale'       => function_exists('get_locale') ? (string) get_locale() : '',
                ];
            },
            'meta'                => ['show_in_rest' => true],
        ]);
    }
}
