<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\Providers;

use JkdToolkit\Modules\FontsLibrary\Storage\FontProviderConfigStorage;

abstract class AbstractFontProvider implements FontProviderInterface
{
    /** @var \Closure(string):string */
    protected readonly \Closure $fetcher;

    public function __construct(
        protected readonly FontProviderConfigStorage $config,
        ?\Closure $fetcher = null,
    ) {
        // Default HTTP fetcher: GET the URL and return the body, throwing
        // ProviderException on transport error. Tests inject a fake fetcher.
        $this->fetcher = $fetcher ?? static function (string $url): string {
            $response = wp_remote_get($url, ['timeout' => 15]);
            if (is_wp_error($response)) {
                throw new ProviderException(esc_html($response->get_error_message()));
            }
            return (string) wp_remote_retrieve_body($response);
        };
    }

    public function needsAuth(): bool
    {
        return false;
    }

    public function isConfigured(): bool
    {
        return true;
    }

    /**
     * Convenience: get a config value scoped to this provider's slug.
     */
    protected function getConfig(string $key, mixed $default = null): mixed
    {
        return $this->config->get($this->slug(), $key, $default);
    }
}
