<?php

declare(strict_types=1);

namespace JkdToolkit\Admin;

use JkdToolkit\Core\Container;

/**
 * Single source of truth for the "which JkdToolkit modules are loaded?" probe.
 *
 * Both AssetManager (frontend bootstrap data) and SubPageRegistry (WP submenu
 * filtering) read the same `slug => bool` map from here.
 */
final class AvailableModulesRegistry
{
    /**
     * Module-slug => fully-qualified class name probed via Container::has().
     *
     * When a class is registered in the container, the matching slug returns
     * true. Frontend uses this to gate sidebar entries; SubPageRegistry uses
     * it to gate WP submenu items. The slug is the cross-layer contract -
     * keep it stable, rename classes freely.
     */
    private static array $probes = [
        // Customizer extension - presence signals the native-Customizer extension
        // seam is loaded.
        'customizer'    => \JkdToolkit\Modules\Customizer\CustomizerModule::class,
        'license'       => \JkdToolkit\Modules\License\LicenseModule::class,
        'version-control' => \JkdToolkit\Modules\VersionControl\VersionControlModule::class,
        'changelog'     => \JkdToolkit\Modules\Changelog\ChangelogModule::class,
        'preferences'   => \JkdToolkit\Modules\Settings\SettingsModule::class,
        'integrations'  => \JkdToolkit\Modules\Integrations\IntegrationsModule::class,
        // Hub integration layer (Pro). Presence drives the Refresh control on
        // the Integrations page so the user can trigger the first Hub catalogue
        // sync even before any external integration has surfaced.
        'integrations_hub' => \JkdToolkit\Modules\Integrations\Hub\IntegrationsCatalogService::class,
        'demo_import'   => \JkdToolkit\Demo\DemoImportService::class,
        // Hub demo layer (Pro). Presence drives the Refresh control on the demo
        // galleries so the user can trigger the first Hub catalogue sync even
        // before any Hub-served demo has surfaced.
        'demo_import_hub' => \JkdToolkit\Demo\Hub\DemoCatalogService::class,
        // Demo-import type add-on. Presence enables the extra `pages` content
        // type and drives the Pages rail item + gallery.
        'demo_import_pages'      => \JkdToolkit\Demo\Pages\PagesModule::class,
        'custom_fields' => \JkdToolkit\Modules\CustomFields\CustomFieldsModule::class,
        // Tools (Lite + Pro) - probe one of its services.
        'tools'         => \JkdToolkit\Services\BackupService::class,
        'info'          => \JkdToolkit\Modules\Info\InfoModule::class,
        'announcements' => \JkdToolkit\Modules\Announcements\AnnouncementsModule::class,
        // Notifications - presence drives the sidebar nav item + its unread badge.
        'notifications' => \JkdToolkit\Modules\Notifications\NotificationsModule::class,
        // AI + MCP - presence drives the /ai page shell; the features inside are
        // feature-detected.
        'ai'            => \JkdToolkit\Modules\AI\AIModule::class,
        // MCP (Pro) - presence shows the AI page's MCP tab; absent = locked tab.
        'mcp'           => \JkdToolkit\Modules\Mcp\McpModule::class,
        // AI Assistant - presence gates the AI page's Assistant tab.
        'ai_assistant'  => \JkdToolkit\Modules\AIAssistant\AiAssistantModule::class,
        // Diagnostics + White-Label - the base ToolsPage renders locked mirror
        // tabs when these are absent.
        'diagnostics'   => \JkdToolkit\Services\DiagnosticsService::class,
        'white_label'   => \JkdToolkit\Services\ChildThemeService::class,
        'fonts_library' => \JkdToolkit\Modules\FontsLibrary\FontsLibraryModule::class,
        // Custom font uploads - presence of the upload service drives the locked
        // Uploads tab + the locked "Custom" provider stub in the base UI.
        'fonts_uploads' => \JkdToolkit\Modules\FontsLibrary\FontUploadService::class,
        'theme_options' => \JkdToolkit\Modules\ThemeOptions\ThemeOptionsModule::class,
        // Marker modules whose presence drives SubPageRegistry visibility via the
        // `requires` field. module-upgrade owns the Upgrade submenu + Free vs Pro
        // surface.
        'upgrade'       => \JkdToolkit\Modules\Upgrade\UpgradeModule::class,
        // Pro Bridge - presence contributes the Pro backup section (settings) via
        // the jkd-toolkit/backup/sections filter.
        'pro_bridge'    => \JkdToolkit\Modules\ProBridge\ProBridgeModule::class,
        // Lite Bridge - presence signals the Lite companion is active; does NOT
        // elevate edition.
        'lite_bridge'   => \JkdToolkit\Modules\LiteBridge\LiteBridgeModule::class,
        // Hub item info (module-hub-client, Pro). Owns `GET /item-info`; without
        // it the SPA must not ask, or every screen logs a 404.
        'item_info'     => \JkdToolkit\Services\ItemInfoService::class,
        // Migrations (Pro) - presence shows the migration screen (its nav item
        // appears only while a migration is declared).
        'migrations'    => \JkdToolkit\Modules\Migrations\MigrationsModule::class,
    ];

    /**
     * Add slug => class entries. A package that owns a module calls this from
     * its bootstrap so the slug resolves wherever the package is loaded.
     *
     * @param array<string, class-string> $map
     */
    public static function register(array $map): void
    {
        self::$probes = [...self::$probes, ...$map];
    }

    /**
     * @return array<string, bool>
     */
    public static function resolve(Container $container): array
    {
        $available = [];
        foreach (self::$probes as $slug => $class) {
            $available[$slug] = $container->has($class);
        }
        return $available;
    }

    public static function isAvailable(Container $container, string $slug): bool
    {
        $class = self::$probes[$slug] ?? null;
        if ($class === null) {
            return false;
        }
        return $container->has($class);
    }
}
