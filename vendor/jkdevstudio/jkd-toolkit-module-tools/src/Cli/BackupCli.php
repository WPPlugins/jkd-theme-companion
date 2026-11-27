<?php

declare(strict_types=1);

namespace JkdToolkit\Cli;

use JkdToolkit\Services\BackupService;
use WP_CLI;

/**
 * `wp jkd-toolkit backup <verb>` - thin adapter over {@see BackupService}.
 */
final class BackupCli
{
    public function __construct(private readonly BackupService $service) {}

    /**
     * Export backup sections as JSON.
     *
     * ## OPTIONS
     *
     * [--sections=<list>]
     * : Comma-separated section ids. Defaults to all available sections.
     *
     * ## EXAMPLES
     *     wp jkd-toolkit backup export --sections=theme_options,settings
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function export(array $args, array $assoc): void
    {
        $sections = isset($assoc['sections']) && $assoc['sections'] !== ''
            ? array_map('trim', explode(',', (string) $assoc['sections']))
            : $this->service->availableSections();

        $licensed = BackupService::licensed(
            array_values($sections),
            class_exists(\JkdToolkit\License::class) && \JkdToolkit\License::isActive(),
        );

        WP_CLI::line((string) wp_json_encode($this->service->export($licensed)));
    }
}
