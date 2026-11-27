<?php

declare(strict_types=1);

namespace JkdToolkit\Services;

use JkdToolkit\Config\ConfigManager;
use JkdToolkit\Storage\OptionStorage;

/**
 * Onboarding setup-progress assembler - BASE tier.
 *
 * Single source of truth for the setup checklist. Builds a list of setup steps
 * with their done-state computed server-side from WP data (license state,
 * `<slug>_settings` buckets, custom logo, demo-import history), runs it through
 * the `jkd-toolkit/onboarding/steps` filter so any module - base or Pro - can append
 * or refine steps, then derives the completion percentage.
 *
 * The same payload feeds two surfaces: the rail checklist (SetupHealth) and the
 * progress badge in the dashboard WelcomeBanner.
 *
 * Step shape:
 *   id          string   stable identifier
 *   label       string   short title
 *   description string   one-line hint
 *   gated       bool     true when the step is a gated companion-delivered
 *                        feature; the client padlocks it while its delivering
 *                        module is absent (route === null)
 *   optional    bool     true to EXCLUDE the step from the progress denominator
 *   done        bool     completion state
 *   route       ?string  in-app hash route, or null when not directly actionable
 *   icon        string   Lucide icon name (resolved client-side via iconRegistry)
 *
 * Progress denominator: every non-optional step counts - including gated steps
 * (even when locked in a base build). A base install therefore never reads 100%
 * until the companion is connected, keeping the checklist an upsell. Optional
 * steps (e.g. AI Features) never count and never block completion.
 */
final class OnboardingService
{
    /**
     * @param array<string, bool> $availableModules Module-slug => present map
     *        (from AvailableModulesRegistry), used to gate step routes.
     */
    public function __construct(
        private readonly ConfigManager $config,
        private readonly array $availableModules = [],
    ) {}

    /**
     * Assemble the full progress payload.
     *
     * @return array{steps: list<array<string, mixed>>, completed: int, total: int, pct: int}
     */
    public function progress(): array
    {
        $edition = $this->config->edition();

        $steps = $this->buildSteps();

        if (function_exists('apply_filters')) {
            $filtered = apply_filters('jkd-toolkit/onboarding/steps', $steps, $edition);
            if (is_array($filtered)) {
                $steps = $filtered;
            }
        }

        $steps = $this->normalize($steps);

        $completed = 0;
        $total     = 0;
        foreach ($steps as $step) {
            // Optional steps never count. Gated steps DO count (even when locked
            // in a base build) so a base install can never read 100% until the
            // companion is connected - the checklist stays an upsell until then.
            if ($step['optional']) {
                continue;
            }
            $total++;
            if ($step['done']) {
                $completed++;
            }
        }

        $pct = $total > 0 ? (int) round(($completed / $total) * 100) : 0;

        return [
            'steps'     => $steps,
            'completed' => $completed,
            'total'     => $total,
            'pct'       => $pct,
        ];
    }

    // -------------------------------------------------------------------------
    // Step definitions
    // -------------------------------------------------------------------------

    /**
     * @return list<array<string, mixed>>
     */
    private function buildSteps(): array
    {
        $modules = $this->availableModules;

        $steps = [];

        // Activate license - ONLY when the License module is present. Activating
        // a license is possible exclusively in a bundle state (the License module
        // ships), so a pure free theme without it must not advertise an
        // activation step it cannot fulfil. When present but not yet active the
        // row renders locked (padlock, routes to the License page); once active
        // it reads as done.
        if (($modules['license'] ?? false) === true) {
            $steps[] = [
                'id'          => 'activate-license',
                'label'       => __('Activate theme license', 'jkd-toolkit'),
                'description' => __('Get automatic updates, priority support, and every premium feature.', 'jkd-toolkit'),
                'gated'       => true,
                'optional'    => false,
                'done'        => $this->isLicenseActive(),
                'route'       => '/license',
                'icon'        => 'KeyRound',
            ];
        }

        // The install step is edition-aware. In a bundle/Pro build (License
        // module present) it is the per-theme Companion; in a pure free build it
        // is the generic free JKD Theme Companion that delivers fonts, demo
        // import, backup, translation support and more. Both count toward the denominator.
        if (($modules['license'] ?? false) === true) {
            // Install the Companion plugin - a Pro point: locked upsell row until
            // the license is active (counts toward the denominator, never done in
            // base). The License module refines `done` from the actual plugin
            // state; base has no Companion concept so it stays false here.
            $steps[] = [
                'id'          => 'install-companion',
                'label'       => sprintf(/* translators: %s: Pro plugin name */ __('Install %s', 'jkd-toolkit'), \JkdToolkit\Support\ProName::of($this->config)),
                'description' => __('Add premium demos, theme options, and updates.', 'jkd-toolkit'),
                'gated'       => true,
                'optional'    => false,
                'done'        => false,
                'route'       => null,
                'icon'        => 'PackagePlus',
            ];
        } else {
            // Install the free JKD Theme Companion - an actionable FREE step
            // (not a Pro teaser); done once Lite is active. The client links the
            // row to the one-click install + activate URL (LitePlugin::installActivateUrl()).
            $steps[] = [
                'id'          => 'install-lite',
                'label'       => __('Install JKD Theme Companion', 'jkd-toolkit'),
                'description' => __('Free plugin: a fonts library, starter demos, settings backup, translation support and more.', 'jkd-toolkit'),
                'gated'       => false,
                'optional'    => false,
                'done'        => ($modules['lite_bridge'] ?? false) === true,
                'route'       => null,
                'icon'        => 'PackagePlus',
            ];
        }

        // Starter Templates - the FREE demo content, delivered by JKD Theme Companion.
        // Free-only (omitted in a bundle, where the "premium demos" step below
        // fully replaces it) AND only once Lite's demo-import module is actually
        // on - so a pure free build shows no inert, unreachable row.
        if (($modules['license'] ?? false) !== true && ($modules['demo_import'] ?? false) === true) {
            $steps[] = [
                'id'          => 'starter-templates',
                'label'       => __('Import Starter Templates', 'jkd-toolkit'),
                'description' => __('Import the free starter content that comes with your theme.', 'jkd-toolkit'),
                'gated'       => false,
                'optional'    => false,
                'done'        => $this->hasImportedDemo(),
                'route'       => ($modules['demo_import'] ?? false) ? '/demo-import' : null,
                'icon'        => 'Download',
            ];
        }

        // Premium demos - the licensed/Companion-backed demo library. Locked
        // upsell in base; the real, fuller importer once licensed + Companion on.
        $steps[] = [
            'id'          => 'demo-import',
            'label'       => __('Import premium demos', 'jkd-toolkit'),
            'description' => __('Import a complete, ready-made demo site in one click.', 'jkd-toolkit'),
            'gated'       => true,
            'optional'    => false,
            'done'        => $this->hasImportedDemo(),
            'route'       => ($modules['demo_import'] ?? false) ? '/demo-import' : null,
            'icon'        => 'Crown',
        ];

        // Theme Options is Pro/Companion-delivered (absent from the free base and
        // Lite). It reads as gated until its module is present - `gated` plus a null
        // route (no delivering module) make the client lock it.
        if (!\JkdToolkit\Bootstrap::moduleDisabled('theme_options')) {
            $steps[] = [
                'id'          => 'theme-options',
                'label'       => __('Customize theme options', 'jkd-toolkit'),
                'description' => __('Adjust your theme\'s design with site-wide options.', 'jkd-toolkit'),
                'gated'       => true,
                'optional'    => false,
                'done'        => $this->isThemeOptionsTouched(),
                'route'       => ($modules['theme_options'] ?? false) ? '/theme-options' : null,
                'icon'        => 'SlidersHorizontal',
            ];
        }

        // Fonts Library is delivered by JKD Theme Companion / the Companion. Gated until
        // its module is present (locked padlock in a pure free build); once Lite
        // is active the module loads, the route resolves, and it unlocks.
        if (!\JkdToolkit\Bootstrap::moduleDisabled('fonts_library')) {
            $steps[] = [
                'id'          => 'fonts',
                'label'       => __('Set up fonts', 'jkd-toolkit'),
                'description' => __('Build your font library and set fonts across your site.', 'jkd-toolkit'),
                'gated'       => true,
                'optional'    => false,
                'done'        => $this->hasFonts(),
                'route'       => ($modules['fonts_library'] ?? false) ? '/fonts/library' : null,
                'icon'        => 'Type',
            ];
        }

        $steps[] = [
            'id'          => 'integrations',
            'label'       => __('Configure integrations', 'jkd-toolkit'),
            'description' => __('Connect your favorite plugins, tools, and services.', 'jkd-toolkit'),
            'gated'       => true,
            'optional'    => true,
            'done'        => $this->hasEnabledIntegration(),
            'route'       => ($modules['integrations'] ?? false) ? '/integrations' : null,
            'icon'        => 'Plug',
        ];

        // AI Features - optional (never blocks completion). Locked in base
        // (shown as a Pro upsell, like demo-import); unlocked with an "Optional"
        // badge in pro.
        $steps[] = [
            'id'          => 'ai-features',
            'label'       => __('Explore AI features', 'jkd-toolkit'),
            'description' => __('Let AI help you set up and manage your site faster.', 'jkd-toolkit'),
            'gated'       => true,
            'optional'    => true,
            'done'        => $this->hasAiConfigured(),
            'route'       => ($modules['ai'] ?? false) ? '/ai' : null,
            'icon'        => 'Sparkles',
        ];

        return $steps;
    }

    // -------------------------------------------------------------------------
    // Done-state probes
    // -------------------------------------------------------------------------

    private function storage(): ?OptionStorage
    {
        $slug = (string) $this->config->get('slug', '');
        if ($slug === '') {
            return null;
        }
        return new OptionStorage($slug);
    }

    private function isLicenseActive(): bool
    {
        // Reached only when the License module is present; the facade answers
        // false without it, so a leftover option never reads as activated.
        return class_exists(\JkdToolkit\License::class) && \JkdToolkit\License::isActive();
    }

    private function isThemeOptionsTouched(): bool
    {
        $storage = $this->storage();
        if ($storage === null) {
            return false;
        }
        $options = $storage->get('options', '', []);
        return is_array($options) && $options !== [];
    }

    private function hasFonts(): bool
    {
        $storage = $this->storage();
        if ($storage === null) {
            return false;
        }
        $library = $storage->get('fonts', 'library', []);
        return is_array($library) && $library !== [];
    }

    private function hasImportedDemo(): bool
    {
        $sourceId = (string) $this->config->get('source_id', '');
        if ($sourceId === '') {
            return false;
        }
        $history = get_option('JkdToolkit_import_history_' . $sourceId, []);
        return is_array($history) && $history !== [];
    }

    private function hasEnabledIntegration(): bool
    {
        $storage = $this->storage();
        if ($storage === null) {
            return false;
        }
        $toggles = $storage->namespaceAll('integrations');
        foreach ($toggles as $enabled) {
            if ($enabled) {
                return true;
            }
        }
        return false;
    }

    private function hasAiConfigured(): bool
    {
        $storage = $this->storage();
        if ($storage === null) {
            return false;
        }
        return (string) $storage->get('ai', 'model', '') !== '';
    }

    // -------------------------------------------------------------------------
    // Normalisation
    // -------------------------------------------------------------------------

    /**
     * Coerce every (possibly filter-supplied) step into the canonical shape,
     * dropping malformed rows.
     *
     * @param array<int|string, mixed> $steps
     * @return list<array<string, mixed>>
     */
    private function normalize(array $steps): array
    {
        $out = [];
        foreach ($steps as $step) {
            if (!is_array($step) || !isset($step['id'], $step['label'])) {
                continue;
            }

            $route = $step['route'] ?? null;
            $route = is_string($route) && $route !== '' ? $route : null;

            $out[] = [
                'id'          => (string) $step['id'],
                'label'       => (string) $step['label'],
                'description' => (string) ($step['description'] ?? ''),
                'gated'       => (bool) ($step['gated'] ?? false),
                'optional'    => (bool) ($step['optional'] ?? false),
                'done'        => (bool) ($step['done'] ?? false),
                'route'       => $route,
                'icon'        => (string) ($step['icon'] ?? 'Circle'),
            ];
        }
        return $out;
    }
}
