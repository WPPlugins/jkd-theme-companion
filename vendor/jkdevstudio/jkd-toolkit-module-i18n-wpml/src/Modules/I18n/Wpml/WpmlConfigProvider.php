<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\I18n\Wpml;

use JkdToolkit\Modules\I18n\TranslationSources;

/**
 * Feeds JkdToolkit's translation declarations to WPML at runtime via the
 * `wpml_config_array` filter - the runtime equivalent of shipping a
 * wpml-config.xml, but built from keys themes register dynamically.
 *
 * The array mirrors WPML's parsed-XML shape (`icl_xml2array`): repeated nodes
 * become numeric lists of `['value' => ..., 'attr' => [...]]`. Existing entries
 * (from other plugins / a physical config) are preserved.
 *
 * Live behaviour is verified in the deferred WPML smoke test; the array SHAPE
 * is locked by unit tests on {@see buildConfig()}.
 */
class WpmlConfigProvider
{
    public function __construct(private readonly TranslationSources $sources) {}

    public function register(): void
    {
        if (!function_exists('add_filter')) {
            return;
        }

        add_filter('wpml_config_array', function ($config) {
            return $this->buildConfig(is_array($config) ? $config : [], $this->sources->collect());
        });
    }

    /**
     * Pure merge of the normalized sources into a WPML config array.
     *
     * @param array<string, mixed> $config
     * @param array<string, mixed> $sources
     * @return array<string, mixed>
     */
    public function buildConfig(array $config, array $sources): array
    {
        foreach ($this->pairs($sources['custom_fields'] ?? []) as $key => $action) {
            $config['wpml-config']['custom-fields']['custom-field'][] = [
                'value' => $key,
                'attr'  => ['action' => $action],
            ];
        }

        foreach ($this->pairs($sources['custom_term_fields'] ?? []) as $key => $action) {
            $config['wpml-config']['custom-term-fields']['custom-term-field'][] = [
                'value' => $key,
                'attr'  => ['action' => $action],
            ];
        }

        $adminTexts = $sources['admin_texts'] ?? [];
        if (is_array($adminTexts)) {
            foreach ($adminTexts as $option => $namespaces) {
                $config['wpml-config']['admin-texts']['key'][] = $this->adminTextNode((string) $option, $namespaces);
            }
        }

        return $config;
    }

    /**
     * @param array<int|string, mixed> $value
     * @return array<string, mixed>
     */
    private function adminTextNode(string $name, mixed $value): array
    {
        $node = ['attr' => ['name' => $name]];

        if (is_array($value) && $value !== []) {
            $children = [];
            foreach ($value as $childKey => $childValue) {
                if (is_int($childKey)) {
                    $children[] = ['attr' => ['name' => (string) $childValue]];
                    continue;
                }
                $children[] = $this->adminTextNode((string) $childKey, $childValue);
            }
            $node['key'] = $children;
        }

        return $node;
    }

    /**
     * @param array<string, mixed> $pairs
     * @return array<string, string>
     */
    private function pairs(array $pairs): array
    {
        $out = [];
        foreach ($pairs as $key => $action) {
            $key    = (string) $key;
            $action = (string) $action;
            if ($key === '' || $action === '' || $action === 'ignore') {
                continue;
            }
            $out[$key] = $action;
        }

        return $out;
    }
}
