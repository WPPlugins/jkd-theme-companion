<?php

declare(strict_types=1);

namespace JkdToolkit\Cli;

use JkdToolkit\Services\CustomizerService;
use WP_CLI;

/**
 * `wp jkd-toolkit customizer <verb>` - thin adapter over {@see CustomizerService},
 * the same methods the abilities delegate to.
 */
final class CustomizerCli
{
    public function __construct(private readonly CustomizerService $service) {}

    /**
     * Print the Customizer styling values as JSON.
     *
     * ## OPTIONS
     *
     * [--schema]
     * : Include the control schema alongside the values.
     *
     * ## EXAMPLES
     *     wp jkd-toolkit customizer get
     *     wp jkd-toolkit customizer get --schema
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function get(array $args, array $assoc): void
    {
        $out = ['values' => $this->service->exportValues()];
        if (isset($assoc['schema'])) {
            $out['schema'] = $this->service->fields();
        }

        WP_CLI::line((string) wp_json_encode($out));
    }

    /**
     * Save Customizer styling values from a JSON object.
     *
     * ## OPTIONS
     *
     * <json>
     * : A JSON object of control id => value. Use `-` to read it from stdin.
     *
     * ## EXAMPLES
     *     wp jkd-toolkit customizer save '{"primary":"#235251"}'
     *     cat look.json | wp jkd-toolkit customizer save -
     *
     * @when after_wp_load
     *
     * @param array<int,string>    $args
     * @param array<string,string> $assoc
     */
    public function save(array $args, array $assoc): void
    {
        $raw = (string) ($args[0] ?? '');
        if ($raw === '-') {
            $raw = (string) \WP_CLI::get_value_from_arg_or_stdin([], 0);
        }

        $values = json_decode($raw, true);
        if (!is_array($values)) {
            WP_CLI::error('Expected a JSON object of control id => value.');
        }

        // Strict: a bad value is refused, with its field id, rather than written and rendered.
        $report = $this->service->write($values);
        if (!$report->written && $report->errors() !== []) {
            $lines = [];
            foreach ($report->errors() as $id => $reason) {
                $lines[] = "{$id}: {$reason}";
            }
            WP_CLI::error('Nothing saved. ' . implode('; ', $lines));
            return;
        }

        $saved = array_intersect_key($this->service->exportValues(), $report->values());

        WP_CLI::line((string) wp_json_encode(['saved' => $saved]));
    }
}
