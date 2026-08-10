<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Integrations;

/**
 * Verifies that an integration plugin genuinely declares itself as a registered
 * JkdToolkit integration.
 *
 * Any WordPress plugin can be listed as an integration on the Hub, so the Hub
 * slug alone is not proof that the installed plugin is the real thing. The
 * integration plugin must carry a declaration header in its main file:
 *
 *     JkdToolkit Integration: <slug>
 *
 * The header is read natively with `get_file_data()` (no plugin execution
 * needed), so it can be checked both at install time and on every status read.
 * A plugin whose declaration is missing or names a different slug is treated as
 * an invalid integration and highlighted in the UI.
 */
final class IntegrationVerifier
{
    /**
     * Plugin-header field the integration plugin must declare. Its value is the
     * integration slug it claims to be.
     */
    public const DECLARATION_HEADER = 'JkdToolkit Integration';

    /**
     * True when the plugin file declares itself as the given integration slug.
     *
     * @param string $absoluteFile Absolute path to the plugin's main file.
     */
    public function verify(string $absoluteFile, string $slug): bool
    {
        if ($absoluteFile === '' || !function_exists('get_file_data') || !is_readable($absoluteFile)) {
            return false;
        }

        $data     = get_file_data($absoluteFile, ['declaration' => self::DECLARATION_HEADER]);
        $declared = isset($data['declaration']) ? (string) $data['declaration'] : '';
        if ($declared === '') {
            return false;
        }

        $declared = function_exists('sanitize_key') ? sanitize_key($declared) : strtolower($declared);

        return $declared === $slug;
    }
}
