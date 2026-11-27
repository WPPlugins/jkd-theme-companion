<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\Integrations\Cli;

use JkdToolkit\Modules\Integrations\IntegrationsModule;
use WP_CLI;

/**
 * `wp jkd-toolkit integrations <verb>` - thin adapters over {@see IntegrationsModule}.
 */
final class IntegrationsCli
{
    public function __construct(private readonly IntegrationsModule $module) {}

    /**
     * List integrations + toggle state as JSON.
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function list(array $args, array $assoc): void
    {
        WP_CLI::line((string) wp_json_encode($this->module->getStatus()));
    }

    /**
     * Enable or disable an integration.
     *
     * ## OPTIONS
     *
     * <slug>
     * : The integration slug.
     *
     * [--on]
     * : Enable the integration (default).
     *
     * [--off]
     * : Disable the integration.
     *
     * ## EXAMPLES
     *     wp jkd-toolkit integrations toggle woocommerce --on
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function toggle(array $args, array $assoc): void
    {
        $slug    = (string) ($args[0] ?? '');
        $enabled = !array_key_exists('off', $assoc);
        $result  = $this->module->toggle($slug, $enabled);
        if ($result === null) {
            WP_CLI::error($this->module->isUnsupported($slug)
                ? 'This integration does not work with your theme: ' . $slug
                : 'Unknown integration: ' . $slug);
            return;
        }
        WP_CLI::success(sprintf('Integration "%s" %s.', $slug, $enabled ? 'enabled' : 'disabled'));
    }
}
