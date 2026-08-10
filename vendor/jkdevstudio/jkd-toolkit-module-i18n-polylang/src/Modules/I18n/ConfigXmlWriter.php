<?php

declare(strict_types=1);

namespace JkdToolkit\Modules\I18n;

/**
 * Renders a normalized translation-sources array into a `wpml-config.xml`
 * document - the stable contract read by BOTH WPML and Polylang from a physical
 * file. Pure: no WordPress calls, so it is fully unit-testable.
 *
 * Sources shape:
 *   [
 *     'custom_fields'      => [ meta_key => action ],   // post-level
 *     'custom_term_fields' => [ meta_key => action ],
 *     'admin_texts'        => [ option => [ namespace => [keys] ] ],
 *   ]
 */
class ConfigXmlWriter
{
    public function toXml(array $sources): string
    {
        $lines = ['<wpml-config>'];

        $cf = $this->normalizePairs($sources['custom_fields'] ?? []);
        if ($cf !== []) {
            $lines[] = '  <custom-fields>';
            foreach ($cf as $key => $action) {
                $lines[] = sprintf(
                    '    <custom-field action="%s">%s</custom-field>',
                    $this->esc($action),
                    $this->esc($key),
                );
            }
            $lines[] = '  </custom-fields>';
        }

        $ctf = $this->normalizePairs($sources['custom_term_fields'] ?? []);
        if ($ctf !== []) {
            $lines[] = '  <custom-term-fields>';
            foreach ($ctf as $key => $action) {
                $lines[] = sprintf(
                    '    <custom-term-field action="%s">%s</custom-term-field>',
                    $this->esc($action),
                    $this->esc($key),
                );
            }
            $lines[] = '  </custom-term-fields>';
        }

        $adminTexts = $sources['admin_texts'] ?? [];
        if (is_array($adminTexts) && $adminTexts !== []) {
            $lines[] = '  <admin-texts>';
            foreach ($adminTexts as $option => $namespaces) {
                $lines = array_merge($lines, $this->adminTextNode((string) $option, $namespaces, 2));
            }
            $lines[] = '  </admin-texts>';
        }

        $lines[] = '</wpml-config>';

        return implode("\n", $lines) . "\n";
    }

    /**
     * Stable signature of the sources - used to skip rewriting an unchanged
     * Polylang config file. Recursively sorted so key order never affects it.
     */
    public function signature(array $sources): string
    {
        $normalized = $sources;
        $this->ksortRecursive($normalized);

        return sha1((string) json_encode($normalized));
    }

    /**
     * Render one `<key name="option">` node. A leaf list (numeric array of
     * strings) becomes self-closing `<key name="x" />` children; a nested map
     * recurses.
     *
     * @param array<int|string, mixed> $value
     * @return list<string>
     */
    private function adminTextNode(string $name, mixed $value, int $depth): array
    {
        $pad = str_repeat('  ', $depth);

        if (!is_array($value) || $value === []) {
            return [sprintf('%s<key name="%s" />', $pad, $this->esc($name))];
        }

        $lines = [sprintf('%s<key name="%s">', $pad, $this->esc($name))];

        foreach ($value as $childKey => $childValue) {
            if (is_int($childKey)) {
                // Leaf entry: the value itself is the key name.
                $lines[] = sprintf('%s  <key name="%s" />', $pad, $this->esc((string) $childValue));
                continue;
            }
            $lines = array_merge($lines, $this->adminTextNode((string) $childKey, $childValue, $depth + 1));
        }

        $lines[] = sprintf('%s</key>', $pad);

        return $lines;
    }

    /**
     * Drop `ignore`/empty entries and coerce to [string key => string action].
     *
     * @param array<string, mixed> $pairs
     * @return array<string, string>
     */
    private function normalizePairs(array $pairs): array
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

    private function esc(string $value): string
    {
        return htmlspecialchars($value, ENT_QUOTES | ENT_XML1, 'UTF-8');
    }

    private function ksortRecursive(array &$array): void
    {
        ksort($array);
        foreach ($array as &$value) {
            if (is_array($value)) {
                $this->ksortRecursive($value);
            }
        }
    }
}
