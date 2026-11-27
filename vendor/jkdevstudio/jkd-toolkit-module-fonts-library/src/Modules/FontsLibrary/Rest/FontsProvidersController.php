<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\FontsLibrary\Rest;

use JkdToolkit\Modules\FontsLibrary\ProviderRegistry;
use JkdToolkit\Modules\FontsLibrary\Providers\ProviderException;
use JkdToolkit\Modules\FontsLibrary\Storage\FontProviderConfigStorage;

class FontsProvidersController
{
    /** Whitelist of credential keys we accept per provider. Extend as new providers land. */
    private const CREDENTIAL_KEYS = [
        'google'  => ['api_key'],
        'typekit' => ['project_id'],
    ];

    public function __construct(
        private readonly ProviderRegistry $registry,
        private readonly FontProviderConfigStorage $config,
    ) {}

    /** @return array{status: int, data: array<string, mixed>} */
    public function list(): array
    {
        $items = [];
        foreach ($this->registry->all() as $provider) {
            $slug = $provider->slug();
            // The native WordPress provider IS surfaced here (informational): its
            // fonts (Appearance > Fonts) are always available in font pickers as a
            // separate group alongside the Fonts Library - both usable at once. The
            // card is read-only (no credentials), with a deep link to the native
            // Font Library screen; the front-end renders it specially (see
            // FontsProvidersPage / ProviderIcon).
            $items[] = [
                'slug'        => $slug,
                'label'       => $provider->label(),
                'enabled'     => true, // the static availability map enables every registered provider
                'needs_auth'  => $provider->needsAuth(),
                'configured'  => $provider->isConfigured(),
                'credentials' => $this->maskedCredentials($slug),
            ];
        }
        return ['status' => 200, 'data' => ['providers' => $items]];
    }

    /**
     * Store provider credentials - but ONLY when they actually work.
     *
     * The supplied credentials are written, then validated live by exercising
     * the provider (fetch()). If validation fails the previous values are
     * restored and a 422 is returned, so a broken key is never persisted.
     *
     * @param array<string, mixed> $payload
     */
    public function configure(string $slug, array $payload): array
    {
        $provider = $this->registry->get($slug);
        if ($provider === null) {
            return ['status' => 404, 'data' => ['error' => __('This font source is not available.', 'jkd-toolkit')]];
        }
        $allowed = self::CREDENTIAL_KEYS[$slug] ?? [];

        // Snapshot current values so a failed validation can be rolled back.
        $previous = [];
        foreach ($allowed as $key) {
            $previous[$key] = $this->config->get($slug, $key, null);
        }

        foreach ($allowed as $key) {
            if (array_key_exists($key, $payload)) {
                $this->config->set($slug, $key, (string) $payload[$key]);
            }
        }

        // Validate by exercising the provider with the new credentials. Persist
        // only when it works; otherwise roll back and report the failure.
        try {
            $provider->fetch();
        } catch (ProviderException $e) {
            foreach ($allowed as $key) {
                $prior = $previous[$key];
                $this->config->set($slug, $key, $prior === null ? '' : (string) $prior);
            }
            return ['status' => 422, 'data' => ['error' => $e->getMessage()]];
        }

        return [
            'status' => 200,
            'data'   => ['slug' => $slug, 'credentials' => $this->maskedCredentials($slug)],
        ];
    }

    public function test(string $slug): array
    {
        $provider = $this->registry->get($slug);
        if ($provider === null) {
            return ['status' => 404, 'data' => ['error' => __('This font source is not available.', 'jkd-toolkit')]];
        }
        try {
            $provider->fetch();
            return ['status' => 200, 'data' => ['ok' => true, 'error' => null]];
        } catch (ProviderException $e) {
            return ['status' => 200, 'data' => ['ok' => false, 'error' => $e->getMessage()]];
        }
    }

    /** @return array<string, string> */
    private function maskedCredentials(string $slug): array
    {
        $out = [];
        foreach (self::CREDENTIAL_KEYS[$slug] ?? [] as $key) {
            $out[$key] = $this->config->mask($slug, $key);
        }
        return $out;
    }
}
