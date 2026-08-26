<?php

declare(strict_types=1);

namespace JkdToolkit\Admin;

use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Services\ItemInfoService;

/**
 * Resolves the resource link set surfaced in the Dashboard Quick Access
 * widget (Documentation / Support / Rate / Roadmap / Community / Pricing /
 * Purchase).
 *
 * Three precedence layers, in order:
 *   1. `links` map in jkd.config.php - explicit theme overrides.
 *      Empty string = "hide this link" (theme opted out).
 *   2. Hub item-info - `docs`, `support`, `roadmap`, `marketplace` arrive
 *      from Hub (it knows the product's marketplace listing/forum URL).
 *   3. `null` - link is omitted from the resolved set.
 *
 * Edition (free/pro) is NOT consulted here - it's decided once in the
 * AssetManager bootstrap. This resolver only assembles the link URLs; the
 * theme owns any per-link labelling via its own config.
 */
final class LinksResolver
{
    public function __construct(
        private readonly ConfigManager $config,
        private readonly ?ItemInfoService $itemInfo = null,
    ) {}

    /**
     * @return array{
     *   links: array<string, string|null>,
     * }
     */
    public function resolve(): array
    {
        $overrides = $this->config->get('links', []);
        if (!is_array($overrides)) {
            $overrides = [];
        }

        $info      = $this->itemInfo?->getAll() ?? [];
        $infoLinks = is_array($info['links'] ?? null) ? $info['links'] : [];

        $pick = function (string $key, ?string $default) use ($overrides): ?string {
            if (!array_key_exists($key, $overrides)) return $default;
            $val = $overrides[$key];
            if (!is_string($val)) return $default;
            // Empty string is an explicit "hide" - theme doesn't want this link
            // surfaced even when Hub provides one.
            if ($val === '') return null;
            return $val;
        };

        return [
            'links' => [
                'docs'            => $pick('docs',            isset($infoLinks['docs'])        && is_string($infoLinks['docs'])        ? $infoLinks['docs']        : null),
                // Generic Knowledge Base landing - framework-owned (config-default).
                'knowledge_base'  => $pick('knowledge_base',  null),
                'support'         => $pick('support',         isset($infoLinks['support'])     && is_string($infoLinks['support'])     ? $infoLinks['support']     : null),
                'support_premium' => $pick('support_premium', null),
                'rate'            => $pick('rate',            isset($infoLinks['marketplace']) && is_string($infoLinks['marketplace']) ? $infoLinks['marketplace'] : null),
                'roadmap'         => $pick('roadmap',         isset($infoLinks['roadmap'])     && is_string($infoLinks['roadmap'])     ? $infoLinks['roadmap']     : null),
                'changelog'       => $pick('changelog',       isset($infoLinks['changelog'])   && is_string($infoLinks['changelog'])   ? $infoLinks['changelog']   : null),
                'main_website'    => $pick('main_website',    null),
                // Customer area on the Hub (purchases / downloads). Toolkit
                // base link - surfaced in the Resources list as "Customers Hub".
                'customers_hub'   => $pick('customers_hub',   null),
                // Bug reports - toolkit base link, last in the Resources list.
                'bug_report'      => $pick('bug_report',      null),
                // Legal links surfaced on the Upgrade page footer + FAQ.
                'privacy_policy'  => $pick('privacy_policy',  null),
                'terms_of_use'    => $pick('terms_of_use',    null),
                'refund_policy'   => $pick('refund_policy',   null),
                // Our own support policy - what the support window covers. The
                // framework links no marketplace pages.
                'support_policy'  => $pick('support_policy',  null),
                // Where an Envato customer upgrades their licence. Resolved
                // last so the `{source_id}` placeholder is substituted whether
                // the URL came from the default or from a theme override.
                'upgrade'         => $this->resolveUpgrade($pick('upgrade', null)),
            ],
        ];
    }

    /**
     * Substitute `{source_id}` in the upgrade URL with the product's own id.
     *
     * The default points at the customer's licence tab in the Hub cabinet,
     * which is per-product - so one framework default has to carry a
     * placeholder rather than a literal. A theme that overrides the link with a
     * plain URL is left alone.
     */
    private function resolveUpgrade(?string $url): ?string
    {
        if ($url === null || $url === '') {
            return null;
        }
        if (!str_contains($url, '{source_id}')) {
            return $url;
        }
        $sourceId = (string) $this->config->get('source_id', '');
        // No id, no cabinet page to land on - the Hub root would be a dead end
        // dressed as a CTA.
        return $sourceId === '' ? null : str_replace('{source_id}', rawurlencode($sourceId), $url);
    }

    /**
     * Resolve the per-page Knowledge Base URL map. The URLs live INSIDE the
     * `links` config block (siblings of docs/support/...), one per page under a
     * `kb_<page>` key - e.g. `links['kb_license']`. Only a fixed allowlist of page
     * keys is honoured; non-string / empty values are dropped. Resolved into a
     * tidy `{page => url}` map emitted as `window.__JKD_TOOLKIT__.knowledgeBase`, which
     * drives the KB link under the subtitle of each listed page.
     *
     * @return array<string, string>
     */
    public function resolveKnowledgeBase(): array
    {
        $links = $this->config->get('links', []);
        if (!is_array($links)) {
            return [];
        }

        $allowed = ['license', 'tools', 'version_control', 'integrations', 'ai', 'fonts_library', 'demo_import', 'envato_limits'];
        $out = [];
        foreach ($allowed as $key) {
            $val = $links['kb_' . $key] ?? null;
            if (is_string($val) && trim($val) !== '') {
                $out[$key] = trim($val);
            }
        }
        return $out;
    }
}
