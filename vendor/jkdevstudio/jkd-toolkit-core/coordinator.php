<?php
/**
 * JkdToolkit multi-consumer coordinator (class-free).
 *
 * Required by each consumer's loader before Composer autoload. Every consumer
 * registers a candidate; on after_setup_theme:1 the highest-version
 * vendor/autoload.php is required first so its autoloader wins shared
 * \JkdToolkit\* classes, then every consumer's module bootstrap.php runs
 * additively and one Bootstrap::init() boots from the newest copy.
 *
 * function_exists-guarded so loading it from more than one consumer's vendor/ is
 * a no-op after the first.
 */

defined('ABSPATH') || exit;

if (!function_exists('jkd_toolkit_register_candidate')) {
    $GLOBALS['__jkd_toolkit'] = ['candidates' => [], 'booted' => false];

    /**
     * @param array{autoload:string,slug:string,context:string,vendorDir:string,vendorUrl:string,version?:string} $c
     */
    function jkd_toolkit_register_candidate(array $c): void
    {
        if (!isset($c['version'])) {
            // Class-free version, read before any class autoloads.
            $file = ($c['vendorDir'] ?? '') . 'jkdevstudio/jkd-toolkit-core/version.php';
            $c['version'] = is_readable($file) ? (string) (require $file) : '0.0.0';
        }
        $GLOBALS['__jkd_toolkit']['candidates'][] = $c;
    }

    function jkd_toolkit_elect_and_boot(): void
    {
        $e = &$GLOBALS['__jkd_toolkit'];
        if (!empty($e['booted']) || empty($e['candidates'])) {
            return;
        }
        $e['booted'] = true;

        // Newest first; context breaks ties (plugin > lite > theme).
        $rank  = ['plugin' => 2, 'lite' => 1, 'theme' => 0];
        $cands = $e['candidates'];
        usort($cands, static function (array $a, array $b) use ($rank): int {
            $v = version_compare((string) $b['version'], (string) $a['version']);
            return $v !== 0 ? $v : (($rank[$b['context'] ?? ''] ?? 0) <=> ($rank[$a['context'] ?? ''] ?? 0));
        });

        // Require every consumer's autoload.php newest-first; Composer's
        // autoload.files fires each module bootstrap.php additively.
        foreach ($cands as $c) {
            if (is_file((string) $c['autoload'])) {
                require_once $c['autoload'];
            }
        }

        $w = $cands[0];
        if (!defined('JKD_TOOLKIT_VERSION')) {
            define('JKD_TOOLKIT_VERSION', (string) $w['version']);
        }
        if (class_exists(\JkdToolkit\Bootstrap::class)) {
            // Register every active consumer's vendor root so a package hosted
            // only in a non-elected vendor still resolves its assets to the real
            // location instead of 404ing.
            \JkdToolkit\Bootstrap::registerVendors(array_map(
                static fn(array $c): array => [
                    'dir' => (string) ($c['vendorDir'] ?? ''),
                    'url' => (string) ($c['vendorUrl'] ?? ''),
                ],
                $cands
            ));
            \JkdToolkit\Bootstrap::init(
                (string) ($w['slug'] ?? ''),
                (string) ($w['vendorDir'] ?? ''),
                (string) ($w['vendorUrl'] ?? ''),
                (string) ($w['context'] ?? '')
            );
        }
    }

    if (function_exists('add_action')) {
        add_action('after_setup_theme', 'jkd_toolkit_elect_and_boot', 1);
    }
}
