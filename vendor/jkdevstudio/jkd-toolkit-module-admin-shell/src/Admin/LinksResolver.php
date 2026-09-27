<?php

declare(strict_types=1);

namespace JkdToolkit\Admin;

use JkdToolkit\Bootstrap;
use JkdToolkit\Config\ConfigManager;
use JkdToolkit\License;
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
 *
 * ONE exception, and it earns it: `support_forum` (the theme's wp.org board) is
 * dropped when the License module is present. A licensed or bundled customer
 * has our own support desk and no reason to be pointed at a public forum, and
 * the rule has to hold for every consumer - the SPA payload, the welcome banner
 * and the Upgrade page all read this one resolver.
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
                // The theme's wp.org forum. Resolved like `upgrade` because it
                // carries a `{slug}` placeholder - one framework default, every
                // product. Null when the theme has no slug to substitute; the
                // SPA hides it once the License module is present anyway.
                'support_forum'   => $this->hasLicenseModule()
                    ? null
                    : $this->resolveSlugUrl($pick('support_forum', null)),
                // Licensed: the Hub cabinet review tab. Otherwise the theme's
                // own `links.rate` (its free listing), hidden when it has none.
                'rate'            => License::isActive()
                    ? $this->resolveSourceIdUrl($pick('rate_licensed', null))
                    : $pick('rate', null),
                // Per-product FAQ page, from the theme's `links.faq`. Hidden when unset.
                'faq'             => $pick('faq',             null),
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
                'upgrade'         => $this->resolveSourceIdUrl($pick('upgrade', null)),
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
    /** Whether the License module is loaded - i.e. this is not the free edition. */
    private function hasLicenseModule(): bool
    {
        $container = Bootstrap::container();

        return $container !== null && AvailableModulesRegistry::isAvailable($container, 'license');
    }

    /**
     * Substitute `{slug}` with the theme's own slug (the wp.org forum URL).
     *
     * Same shape as the upgrade link's `{source_id}`: one framework-owned
     * default serves every product, and a theme that overrides it with a plain
     * URL is left alone. No slug means no forum to point at, so the link is
     * dropped rather than rendered against a broken path.
     */
    private function resolveSlugUrl(?string $url): ?string
    {
        if ($url === null || $url === '') {
            return null;
        }
        if (!str_contains($url, '{slug}')) {
            return $url;
        }
        $slug = (string) $this->config->get('slug', '');

        return $slug === '' ? null : str_replace('{slug}', rawurlencode($slug), $url);
    }

    private function resolveSourceIdUrl(?string $url): ?string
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
