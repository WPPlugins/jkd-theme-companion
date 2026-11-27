<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

use JkdToolkit\Support\Hub;

/**
 * Stops every request to the Hub for a short pause once the Hub is down.
 *
 * A request to a Hub that hangs costs the full timeout, and nothing above the
 * transport remembered that: each page load asked again and waited again, often
 * several times per load, so an outage on our side turned into slow or dead
 * customer sites.
 *
 * It sits on the WordPress HTTP API rather than in a client, so ONE rule covers
 * every path that reaches the Hub - the public readers, HubClient, the license
 * client, the update checker and signed downloads alike:
 *   - `http_api_debug` sees every finished request; a transport failure (timeout,
 *     refused connection, DNS) or a gateway/maintenance status opens the breaker;
 *   - `pre_http_request` answers any Hub request with a WP_Error while it is open,
 *     without touching the network. It closes by itself when the pause expires.
 *
 * A plain 500 or a 4xx does not open it: those come from one endpoint of a Hub
 * that is up and answering. A site transient, because reachability belongs to the
 * server, not to one site of a network.
 *
 * A user action still gets ONE real attempt while it is open (a REST write - an
 * install, an import step, an activation - or a WP-CLI command), and any good Hub
 * answer closes it. Otherwise one slow background check failed every install the
 * user clicked for the next 15 minutes, with nothing in the log saying why.
 */
final class HubCircuitBreaker
{
    public const ERROR_CODE = 'jkd_toolkit_hub_unavailable';

    private const KEY   = 'jkd_toolkit_hub_unavailable';
    private const PAUSE = 15 * MINUTE_IN_SECONDS;

    /** Whether this request already spent its one attempt past an open breaker. */
    private static bool $probed = false;

    /** Statuses a proxy or a Hub in maintenance returns - the whole host is out. */
    private const DOWN_STATUSES = [502, 503, 504, 520, 521, 522, 523, 524];

    public static function register(): void
    {
        add_filter('pre_http_request', [self::class, 'shortCircuit'], 10, 3);
        add_action('http_api_debug', [self::class, 'observe'], 10, 5);
    }

    public static function isOpen(): bool
    {
        return get_site_transient(self::KEY) !== false && !self::mayProbe();
    }

    /**
     * Hook arguments are untyped on purpose: any plugin can fire these hooks itself,
     * and a TypeError here would take down every HTTP request on the site.
     *
     * @return false|array<string, mixed>|\WP_Error
     */
    public static function shortCircuit(mixed $pre, mixed $args = [], mixed $url = ''): mixed
    {
        if ($pre !== false || !self::isHubUrl($url) || get_site_transient(self::KEY) === false) {
            return $pre;
        }
        if (self::mayProbe()) {
            self::$probed = true;
            return $pre;
        }

        return new \WP_Error(self::ERROR_CODE, self::message());
    }

    /** Names the cause that opened the breaker - a slow answer is not an outage. */
    public static function message(): string
    {
        return get_site_transient(self::KEY) === 'timeout'
            ? __('Our server took too long to answer. Try again in a few minutes.', 'jkd-toolkit')
            : __('Our server is not responding right now. Try again in a few minutes.', 'jkd-toolkit');
    }

    public static function observe(mixed $response, mixed $context = '', mixed $class = '', mixed $args = [], mixed $url = ''): void
    {
        if ($context !== 'response' || !self::isHubUrl($url)) {
            return;
        }

        $down = is_wp_error($response)
            || (is_array($response) && in_array((int) wp_remote_retrieve_response_code($response), self::DOWN_STATUSES, true));

        if (!$down) {
            // The Hub answered: whatever opened the breaker is over.
            if (get_site_transient(self::KEY) !== false) {
                delete_site_transient(self::KEY);
            }
            return;
        }

        $timeout = is_wp_error($response) && preg_match('/timed out|cURL error 28\b/i', $response->get_error_message());
        set_site_transient(self::KEY, $timeout ? 'timeout' : 'down', self::PAUSE);

        $container = class_exists(\JkdToolkit\Bootstrap::class) ? \JkdToolkit\Bootstrap::container() : null;
        if ($container !== null && $container->has(LogService::class)) {
            $container->make(LogService::class)->warning('Hub unreachable, pausing Hub requests for 15 minutes', [
                'path'  => (string) wp_parse_url((string) $url, PHP_URL_PATH),
                'error' => is_wp_error($response)
                    ? $response->get_error_message()
                    : 'HTTP ' . wp_remote_retrieve_response_code($response),
            ]);
        }
    }

    /** A user action that has not yet tried the Hub during this request. */
    private static function mayProbe(): bool
    {
        if (self::$probed) {
            return false;
        }
        if (defined('WP_CLI') && WP_CLI) {
            return true;
        }

        // wp_is_serving_rest_request() is WP 6.5+; the toolkit supports 6.0.
        $rest = function_exists('wp_is_serving_rest_request')
            ? wp_is_serving_rest_request()
            : defined('REST_REQUEST') && REST_REQUEST;

        // phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- compared against a constant, never output.
        return $rest && strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET')) !== 'GET';
    }

    /** Test seam: start a fresh request. */
    public static function reset(): void
    {
        self::$probed = false;
    }

    private static function isHubUrl(mixed $url): bool
    {
        $host = is_string($url) ? wp_parse_url($url, PHP_URL_HOST) : null;
        return is_string($host) && strcasecmp($host, (string) wp_parse_url(Hub::URL, PHP_URL_HOST)) === 0;
    }
}
