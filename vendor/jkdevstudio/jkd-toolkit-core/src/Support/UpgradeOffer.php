<?php

declare(strict_types=1);

namespace JkdToolkit\Support;

use JkdToolkit\Config\ConfigManager;

/**
 * What the theme offers on top of the free build, read from jkd.config.php:
 * the Upgrade call to action, the Free / companion / Pro feature rows and the
 * FAQ. One reader for the admin app payload and the free theme page.
 */
final class UpgradeOffer
{
    public function __construct(private readonly ConfigManager $config) {}

    public function purchaseUrl(): string
    {
        $url = $this->config->get('upgrade_cta.url', null);

        return is_string($url) ? trim($url) : '';
    }

    public function cta(): array
    {
        $url = $this->config->get('upgrade_cta.url', null);
        $url = is_string($url) ? trim($url) : null;

        $rawBanner = $this->config->get('upgrade_cta.banner', []);
        $rawBanner = is_array($rawBanner) ? $rawBanner : [];
        $rawFeatures = $rawBanner['features'] ?? [];
        if (!is_array($rawFeatures)) {
            $rawFeatures = [];
        }
        $features = [];
        foreach (array_slice(array_values($rawFeatures), 0, 5) as $feat) {
            if (is_string($feat) && trim($feat) !== '') {
                $features[] = trim($feat);
            }
        }

        $directUrl = $this->config->get('upgrade_cta.direct_url', null);
        $directUrl = is_string($directUrl) ? trim($directUrl) : null;

        return [
            'enabled'    => (bool) $this->config->get('upgrade_cta.enabled', true),
            'label'      => (string) $this->config->get('upgrade_cta.label', 'Upgrade to Pro'),
            'icon'       => (string) $this->config->get('upgrade_cta.icon', 'Crown'),
            'url'        => $url === '' ? '' : ($url ?? null),
            'direct_url' => $directUrl === '' ? null : $directUrl,
            'price'      => trim((string) $this->config->get('upgrade_cta.price', '')),
            'message'    => trim((string) $this->config->get('upgrade_cta.message', '')),
            'banner'     => [
                'title'    => trim((string) ($rawBanner['title'] ?? '')),
                'subtitle' => trim((string) ($rawBanner['subtitle'] ?? '')),
                'image'    => trim((string) ($rawBanner['image'] ?? '')),
                'features' => $features,
            ],
        ];
    }

    /**
     * The unified 3-tier feature list (Free vs Pro rows).
     *
     * Reads the top-level `features` config array. Each row carries a `feature`
     * label plus a per-tier value for `base`/`lite`/`pro` (bool renders as a
     * check/cross, non-empty string as a label) and a `brief` flag for the
     * compact Upgrade-page list. The `jkd-toolkit/upgrade/features` filter lets
     * themes/modules add or replace rows.
     *
     * @return list<array{feature:string,base:bool|string,lite:bool|string,pro:bool|string,brief:bool}>
     */
    public function features(): array
    {
        $raw = $this->config->get('features', []);
        if (!is_array($raw)) {
            $raw = [];
        }
        $out = [];
        foreach ($raw as $row) {
            if (!is_array($row)) {
                continue;
            }
            $feature = trim((string) ($row['feature'] ?? ''));
            if ($feature === '') {
                continue;
            }
            $out[] = [
                'feature' => $feature,
                'base'    => $this->normalizeTierValue($row['base'] ?? false),
                'lite'    => $this->normalizeTierValue($row['lite'] ?? false),
                'pro'     => $this->normalizeTierValue($row['pro'] ?? true),
                'brief'   => !empty($row['brief']),
            ];
        }
        if (function_exists('apply_filters')) {
            $out = apply_filters('jkd-toolkit/upgrade/features', $out, $this->config);
        }
        return is_array($out) ? array_values($out) : [];
    }

    /**
     * The Upgrade-page FAQ: toolkit copy, the same for every theme. A product
     * links its own FAQ page through `links.faq`.
     *
     * @return list<array{q:string,a:string}>
     */
    public function faq(): array
    {
        return [
            [
                'q' => __('What do I get with Pro?', 'jkd-toolkit'),
                'a' => __('Pro gives you everything you see on the Pro demo: all premium features and every demo. You also get the toolkit\'s paid features and the customer hub, where you manage licenses, download updates and open support requests.', 'jkd-toolkit'),
            ],
            [
                'q' => __('How does JKD Theme Companion relate to Pro?', 'jkd-toolkit'),
                'a' => __('JKD Theme Companion is a free companion plugin that adds the functional pages kept out of the free theme (demo import, integrations, tools, and more). Pro is a separate paid plugin that builds on top and unlocks every premium feature. You do not need Lite to use Pro.', 'jkd-toolkit'),
            ],
            [
                'q' => __('How many sites can I use my license on?', 'jkd-toolkit'),
                'a' => __('It depends on the license you buy. You can move a license to another site at any time on the License page.', 'jkd-toolkit'),
            ],
            [
                'q' => __('Will my settings carry over when I upgrade?', 'jkd-toolkit'),
                'a' => __('Yes. Your theme options, fonts, and content stay exactly as they are. Activating Pro only unlocks additional features - nothing you have already configured is reset.', 'jkd-toolkit'),
            ],
            [
                'q' => __('How do updates work?', 'jkd-toolkit'),
                'a' => __('Updates arrive through the native WordPress Updates screen once your license is active. Version control also lets you roll back to a previous version if you ever need to.', 'jkd-toolkit'),
            ],
            [
                'q' => __('Do you offer support and refunds?', 'jkd-toolkit'),
                'a' => __('Pro includes priority support. Refunds follow our standard refund policy - see the link in the page footer for the full terms.', 'jkd-toolkit'),
            ],
        ];
    }

    /** bool stays bool (check/cross); non-empty string stays string (label). */
    private function normalizeTierValue($value): bool|string
    {
        if (is_string($value)) {
            $trimmed = trim($value);
            return $trimmed === '' ? false : $trimmed;
        }
        return (bool) $value;
    }
}
