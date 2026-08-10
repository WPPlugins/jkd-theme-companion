<?php

declare(strict_types=1);

namespace JkdToolkit;

use JkdToolkit\Services\AI\AiClientInterface;
use JkdToolkit\Services\AI\AiSettingsStorage;

/**
 * Theme-facing AI API - the stable seam for building AI features in a theme.
 *
 * A thin, tier-safe layer over the AI Assistant module (which itself wraps the
 * WordPress 7.0 AI Client). Theme/integration code calls these static methods and
 * never reaches into the container, the WP AI globals, or the model-selection /
 * rate-limit / PII-redaction logic - those all run centrally in the backing
 * client. The site admin configures the provider + key once under
 * Settings > Connectors and picks the model in the AI page; this facade carries
 * none of that.
 *
 * Declared in core so EVERY build answers safely. In a base theme (no AI module)
 * or on WordPress < 7.0, `isAvailable()` returns false, `generate()` /
 * `feature()` return null, and `generateOrFail()` throws {@see AiException} - so a
 * theme can ship AI-feature code unconditionally and it simply no-ops until the
 * Pro AI module + a provider are present.
 *
 *   if (\JkdToolkit\AI::isAvailable()) {
 *       $alt = \JkdToolkit\AI::generate('Write concise alt text for: ' . $caption, [
 *           'system'  => 'You write accessible, factual image alt text.',
 *           'feature' => 'alt_text', // lets the admin pin a per-feature model
 *       ]);
 *       if ($alt !== null) { update_post_meta($id, '_wp_attachment_image_alt', $alt); }
 *   }
 *
 * Model resolution (handled by the backing client): per-call `model` ->
 * admin per-feature override (keyed by `feature`) -> a registered feature's
 * default `model` -> admin global model -> built-in default.
 *
 * Reusable features: declare them once via the `jkd-toolkit/ai/features` filter
 * (key => { label, system, description, model }) and call them by key with
 * {@see AI::feature()}. The feature's `system` instruction is applied
 * automatically and the admin can assign a model per feature.
 */
final class AI
{
    /**
     * Whether AI calls can succeed right now: the AI module is active, the WP AI
     * Client exists (WordPress 7.0+), AND a provider/credentials are configured.
     * Gate any AI UI/feature on this.
     */
    public static function isAvailable(): bool
    {
        $client = self::client();

        return $client !== null && $client->isAvailable();
    }

    /**
     * Generate text for $prompt. NULL-SAFE: returns null when AI is unavailable
     * or the call fails (rate-limited, provider error, ...) - never throws. This
     * is the everyday method; use it when a missing result just means "skip the
     * AI bit".
     *
     * Opts (all optional):
     *   - `system`  string  system instruction / persona for this call.
     *   - `model`   string  a model id (overrides admin selection for this call).
     *   - `feature` string  a stable key: enables the admin per-feature model
     *                        override and labels the call for the feature registry.
     *
     * @param array<string, mixed> $opts
     */
    public static function generate(string $prompt, array $opts = []): ?string
    {
        $client = self::client();
        if ($client === null) {
            return null;
        }

        try {
            return $client->generateText($prompt, $opts);
        } catch (\Throwable $e) {
            return null;
        }
    }

    /**
     * Generate text, THROWING {@see AiException} on any failure (unavailable,
     * rate-limited, provider error). Use when you want to surface the error to the
     * admin; otherwise prefer {@see AI::generate()}. Same opts as generate().
     *
     * @param array<string, mixed> $opts
     * @throws AiException
     */
    public static function generateOrFail(string $prompt, array $opts = []): string
    {
        $client = self::client();
        if ($client === null) {
            throw new AiException(
                'Toolkit AI is unavailable (the AI module is not active, or the site runs WordPress < 7.0).'
            );
        }

        try {
            return $client->generateText($prompt, $opts);
        } catch (\Throwable $e) {
            // Re-wrap the backing client's exception so callers depend only on the
            // core AiException type, never the Pro AI package's internals.
            throw new AiException($e->getMessage(), (int) $e->getCode(), $e);
        }
    }

    /**
     * Run a registered AI feature by key with $input as the prompt. Merges the
     * feature's declared `system` instruction (unless the call overrides it) and
     * sets `opts['feature']` so the admin's per-feature model override applies.
     * NULL-SAFE (see {@see AI::generate()}).
     *
     * @param array<string, mixed> $opts Per-call overrides (win over the feature def).
     */
    public static function feature(string $key, string $input, array $opts = []): ?string
    {
        return self::generate($input, self::applyFeature($key, $opts));
    }

    /**
     * Registered AI features, read from the `jkd-toolkit/ai/features` filter. Each
     * is normalized to `{ key, label, description, system, model }`. Powers the
     * (admin-side) per-feature model assignment and {@see AI::feature()}.
     *
     * Themes register features:
     *   add_filter('jkd-toolkit/ai/features', function (array $f): array {
     *       $f['alt_text'] = [
     *           'label'       => __('Image alt text', 'mytheme'),
     *           'description' => __('Generate accessible alt text for images.', 'mytheme'),
     *           'system'      => 'You write accessible, factual image alt text.',
     *       ];
     *       return $f;
     *   });
     *
     * @return array<string, array{key:string,label:string,description:string,system:string,model:string}>
     */
    public static function features(): array
    {
        $raw = function_exists('apply_filters') ? apply_filters('jkd-toolkit/ai/features', []) : [];
        if (!is_array($raw)) {
            return [];
        }

        $out = [];
        foreach ($raw as $key => $def) {
            $key = (string) $key;
            if ($key === '' || !is_array($def)) {
                continue;
            }
            $out[$key] = [
                'key'         => $key,
                'label'       => (string) ($def['label'] ?? $key),
                'description' => (string) ($def['description'] ?? ''),
                'system'      => (string) ($def['system'] ?? ''),
                'model'       => (string) ($def['model'] ?? ''),
            ];
        }

        return $out;
    }

    /**
     * Merge a registered feature's defaults into per-call opts (per-call wins).
     * Always sets `feature` so the admin override + rate accounting key flow.
     *
     * @param array<string, mixed> $opts
     * @return array<string, mixed>
     */
    private static function applyFeature(string $key, array $opts): array
    {
        $opts['feature'] = $key;

        $def = self::features()[$key] ?? null;
        if ($def === null) {
            return $opts;
        }

        if (($opts['system'] ?? '') === '' && $def['system'] !== '') {
            $opts['system'] = $def['system'];
        }

        // Inject the feature's code-declared default model ONLY when the caller did
        // not force one AND the admin set no per-feature override (which the client
        // applies via opts['feature']). This preserves the precedence: per-call ->
        // admin override -> feature default -> admin global -> built-in.
        if (($opts['model'] ?? '') === '' && $def['model'] !== '') {
            $settings = self::settings();
            $override = $settings !== null ? $settings->getModelOverride($key) : '';
            if ($override === '') {
                $opts['model'] = $def['model'];
            }
        }

        return $opts;
    }

    /**
     * Resolve the AI client from the container, or null when unavailable (AI
     * module absent, or called before the toolkit booted).
     */
    private static function client(): ?AiClientInterface
    {
        if (!class_exists(Bootstrap::class) || !Bootstrap::isBooted()) {
            return null;
        }

        $container = Bootstrap::container();
        if ($container === null || !$container->has(AiClientInterface::class)) {
            return null;
        }

        return $container->make(AiClientInterface::class);
    }

    /**
     * Resolve the AI settings store, or null when the AI module is absent. Used
     * only to honour an admin per-feature model override before a feature default.
     */
    private static function settings(): ?AiSettingsStorage
    {
        if (!class_exists(Bootstrap::class) || !Bootstrap::isBooted()) {
            return null;
        }

        $container = Bootstrap::container();
        if ($container === null || !$container->has(AiSettingsStorage::class)) {
            return null;
        }

        return $container->make(AiSettingsStorage::class);
    }
}
