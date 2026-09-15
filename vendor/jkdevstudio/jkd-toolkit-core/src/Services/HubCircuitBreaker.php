<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

use JkdToolkit\Config\ConfigManager;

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
 */
final class HubCircuitBreaker
{
    public const ERROR_CODE = 'jkd_toolkit_hub_unavailable';

    private const KEY   = 'jkd_toolkit_hub_unavailable';
    private const PAUSE = 15 * MINUTE_IN_SECONDS;

    /** Statuses a proxy or a Hub in maintenance returns - the whole host is out. */
    private const DOWN_STATUSES = [502, 503, 504, 520, 521, 522, 523, 524];

    public static function register(): void
    {
        add_filter('pre_http_request', [self::class, 'shortCircuit'], 10, 3);
        add_action('http_api_debug', [self::class, 'observe'], 10, 5);
    }

    public static function isOpen(): bool
    {
        return get_site_transient(self::KEY) !== false;
    }

    /**
     * Hook arguments are untyped on purpose: any plugin can fire these hooks itself,
     * and a TypeError here would take down every HTTP request on the site.
     *
     * @return false|array<string, mixed>|\WP_Error
     */
    public static function shortCircuit(mixed $pre, mixed $args = [], mixed $url = ''): mixed
    {
        if ($pre !== false || !self::isHubUrl($url) || !self::isOpen()) {
            return $pre;
        }

        return new \WP_Error(self::ERROR_CODE, self::message());
    }

    public static function message(): string
    {
        return __('Our server is not responding right now. Try again in a few minutes.', 'jkd-toolkit');
    }

    public static function observe(mixed $response, mixed $context = '', mixed $class = '', mixed $args = [], mixed $url = ''): void
    {
        if ($context !== 'response' || !self::isHubUrl($url)) {
            return;
        }

        $down = is_wp_error($response)
            || (is_array($response) && in_array((int) wp_remote_retrieve_response_code($response), self::DOWN_STATUSES, true));

        if ($down) {
            set_site_transient(self::KEY, time(), self::PAUSE);
        }
    }

    private static function isHubUrl(mixed $url): bool
    {
        $host = is_string($url) ? wp_parse_url($url, PHP_URL_HOST) : null;
        return is_string($host) && strcasecmp($host, (string) wp_parse_url(ConfigManager::HUB_URL, PHP_URL_HOST)) === 0;
    }
}
