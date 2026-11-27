<?php

declare(strict_types=1);

namespace JkdToolkit\Admin;

use JkdToolkit\Config\ConfigManager;

/**
 * Resolves the resource link set read by the welcome notice, the theme page
 * and the admin app (Documentation / Support / forum / Rate / FAQ / legal pages).
 *
 * Two precedence layers, in order:
 *   1. `links` map of the merged config (jkd.config.php plus the toolkit
 *      defaults in config-default.php). Empty string = "hide this link".
 *   2. `null` - link is omitted from the resolved set.
 *
 * Edition (free/pro) is NOT consulted here - it's decided once in the
 * AssetManager bootstrap. This resolver only assembles the link URLs; the
 * theme owns any per-link labelling via its own config.
 *
 * The resolved set passes through the `jkd-toolkit/links/resolved` filter, so
 * another package can add, replace or drop a link (a link the theme left unset
 * resolves to null, which a package may fill in).
 */
final class LinksResolver
{
    public function __construct(
        private readonly ConfigManager $config,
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

        $pick = function (string $key, ?string $default) use ($overrides): ?string {
            // The per-key filter `jkd-toolkit/config.links.<key>` is documented
            // on ConfigManager::get(), but the links are read as one array, so it
            // has to be applied here or it never fires.
            $val = apply_filters('jkd-toolkit/config.links.' . $key, $overrides[$key] ?? null);
            if (!is_string($val)) return $default;
            // Empty string is an explicit "hide" - theme doesn't want this link
            // surfaced even when another package could provide one.
            if ($val === '') return null;
            return $val;
        };

        $links = [
            'docs'            => $pick('docs',            null),
            // Generic Knowledge Base landing (config-default).
            'knowledge_base'  => $pick('knowledge_base',  null),
            'support'         => $pick('support',         null),
            // The theme's wp.org forum. No default; a theme that sets it may
            // use a `{slug}` placeholder. Null when the theme has no slug to
            // substitute.
            'support_forum'   => $this->resolveSlugUrl($pick('support_forum', null)),
            // The theme's own `links.rate` (its listing), hidden when it has none.
            'rate'            => $pick('rate', null),
            // Per-product FAQ page, from the theme's `links.faq`. Hidden when unset.
            'faq'             => $pick('faq',             null),
            'changelog'       => $pick('changelog',       null),
            'main_website'    => $pick('main_website',    null),
            // Bug reports - last in the Resources list. A prefilled new
            // ticket; the plain support page without a source_id.
            'bug_report'      => $this->resolveBugReport($pick('bug_report', null)),
            // Legal links.
            'privacy_policy'  => $pick('privacy_policy',  null),
            'terms_of_use'    => $pick('terms_of_use',    null),
            'refund_policy'   => $pick('refund_policy',   null),
        ];

        return ['links' => apply_filters('jkd-toolkit/links/resolved', $links)];
    }

    /**
     * Substitute `{slug}` with the theme's own slug (the wp.org forum URL).
     *
     * Same shape as the bug-report link's `{source_id}`: one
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

    /** The bug-report URL, falling back to the plain support page when the product has no id. */
    private function resolveBugReport(?string $url): ?string
    {
        if ($url === null) {
            return null;
        }

        return $this->resolveSourceIdUrl($url) ?? 'https://hub.jkdevstudio.com/support';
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
        // No id, no product page to land on - the site root would be a dead end
        // dressed as a CTA.
        return $sourceId === '' ? null : str_replace('{source_id}', rawurlencode($sourceId), $url);
    }
}
