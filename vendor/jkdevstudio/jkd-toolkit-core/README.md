# jkdevstudio/jkd-toolkit-core

## What it does

The base layer of the toolkit: the boot sequence, a small DI container, the module
lifecycle, theme config loading (`jkd.config.php`), the single-row settings store, the
theme-side read API (`\JkdToolkit\Theme`, `\JkdToolkit\Icons`) and the shared control
engine (sanitizers, CSS emitters, breakpoints, icon packs) that the Customizer and the
other settings stores run on.

Bundles (`extra.jkd-toolkit.bundles`): `base` (the free theme), `bundled`, `pro`. The
`lite` bundle (the JKD Theme Companion plugin) gets it as a Composer dependency of
`jkd-toolkit-core-app`.

## Where it runs

- Boot: `coordinator.php` hooks `after_setup_theme` priority 1, picks the newest
  registered vendor copy and calls `Bootstrap::init()`.
- Every request: loads the `jkd-toolkit` text domain on `init`.
- Front end: prints settings a theme marked `expose_to_js` on `wp_enqueue_scripts`
  priority 99 (`Frontend\SettingsBridge`), only when a theme called
  `Theme::exposeSettingsTo()`.
- Admin screens: the companion install notice (`admin_notices`, `admin_enqueue_scripts`
  for `assets/js/install-notice.js`, admin-ajax `jkd_toolkit_install_notice_dismiss`),
  shown only while the admin app is absent. Config errors print an admin notice.
- Admin and WP-Cron requests: `Services\CronReaper` on `wp_loaded`.
- Block editor (admin only): icon font stylesheets a theme declared, on
  `enqueue_block_assets`.
- Updates: `Support\DevLinkGuard` on `upgrader_source_selection`.
- REST: core registers no route. `Api\RestRouteRegistry` hooks `rest_api_init` and
  runs the route callbacks other packages add.
- No AJAX, admin-post or WP-CLI entry points.

## Data it stores

- Option `<slug>_settings` (autoload `no`): one row for all toolkit settings, read and
  written through `Storage\OptionStorage`. Core itself writes nothing into it; the
  Customizer and onboarding packages do. Deleted by core's uninstall callback.
- User meta `<slug>_install_notice_dismissed`: `'1'` once a user dismisses the
  companion install notice. Deleted on uninstall.
- `Services\NativeFontLibrary`, when another package calls it: `wp_font_family` and
  `wp_font_face` posts, `_wp_font_face_file` post meta and the font files in
  `wp_get_font_dir()`.
- `CronReaper` unschedules events whose hook starts with `JkdToolkit_` or
  `jkd_toolkit_` and has no listener.
- `Bootstrap::purge()` deletes the option `<source_id or slug>_preferences` (written by
  the Preferences module) after the other packages' cleanup callbacks.

## Network requests

None on page load. The free theme's own code makes no request on a front-end or admin
page view.

- `NativeFontLibrary::installGoogle()` requests `https://fonts.googleapis.com/css2`
  (`wp_remote_get`) and downloads each listed font file (`download_url`, the
  `fonts.gstatic.com` URLs in that CSS). It runs only when a caller asks; in the free
  theme that is the Customizer's font install AJAX action, started by an admin
  applying a style kit.
- Config links (`config-default.php`) point to `jkdevstudio.com` and
  `hub.jkdevstudio.com`. They are rendered as links only; nothing fetches them.

## Security

- Install notice: shown to users with `install_plugins`, as a core
  `notice notice-info is-dismissible`. WordPress's close button hides it; the script
  posts the close to admin-ajax with a nonce (`jkd_toolkit_install_notice_dismiss`,
  checked with `check_ajax_referer`), which stores it for the current user.
- `Api\AbstractRestController::checkNonce()` is the permission callback other packages
  use: `edit_theme_options`. WordPress checks the REST cookie nonce (`X-WP-Nonce`).
- Settings values pass through `Controls\Sanitizers\FieldPipeline`, one sanitizer per
  control type (`sanitize_text_field`, `esc_url_raw`, `wp_kses_post`, id and choice
  checks).
- Generated CSS: `CssOutputGenerator` strips `; { } < >` and `expression`,
  `javascript`, `@import`, `@charset` from every value, and limits property names to
  `[A-Za-z0-9-_]`.
- `SettingsBridge` encodes with `JSON_HEX_TAG | JSON_HEX_AMP` and accepts only a plain
  JS identifier as the object name. Secret control types are never exposed.
- Config error notices go through `wp_kses_post`. The theme slug must match
  `^[a-z][a-z0-9_]*$`.
- File access goes through WP_Filesystem (`Support\Filesystem`).

## Hooks

Actions it fires:
- `jkd-toolkit/register_modules` - every package wires its services here.
- `jkd-toolkit/register_uninstall` - packages add cleanup callbacks.
- `jkd-toolkit/config/schema` - packages declare config defaults, types and protected keys.
- `jkd-toolkit/config/providers` - the only way to set protected config keys.

Filters it applies:
- `jkd-toolkit/config`, `jkd-toolkit/config.<dot.path>` - change config values.
- `jkd-toolkit/disabled_modules` - a theme switches modules off.
- `jkd-toolkit/links/resolved` - add or fill resource links.
- `jkd-toolkit/theme_options/resolve_option`, `jkd-toolkit/theme_options/read_values` -
  how `Theme::option()` resolves a value.
- `jkd-toolkit/integrations/read_enabled` - read gate for integration switches.
- `jkd-toolkit/js_settings` - sources add buckets to the front-end settings object.
- `jkd-toolkit/icons/packs/register` - register icon packs.
- `jkd-toolkit/css/editor_canvas_roots` - extra root selectors for the editor canvas.
- `jkd-toolkit/upgrade/features` - Free vs Pro comparison rows.

## Translations

Text domain `jkd-toolkit`. `bootstrap.php` loads `languages/jkd-toolkit-<locale>.mo`
from `jkd-toolkit-module-admin-shell` and then from this package, when present.

## Files

- `coordinator.php` - class-free election between consumer copies; defines
  `JKD_TOOLKIT_VERSION` and boots the newest.
- `bootstrap.php` - core wiring: text domain, settings bridge, cron reaper, uninstall
  callback, shared bindings, route registry.
- `config-default.php` - studio links overlaid on every theme's config.
- `version.php` - the toolkit version string, read before any class loads.
- `src/Bootstrap.php` - `init()`, `beginModule()`, vendor lookup, `uninstall()` / `purge()`.
- `src/Config/` - `ConfigManager`, `ToolkitConfig`.
- `src/Core/` - `Container`, `ModuleManager`, `HookManager`, `UninstallRegistry`.
- `src/Controls/` - control definition, sanitizers, CSS emitters, breakpoints, icon packs.
- `src/Storage/OptionStorage.php` - the `<slug>_settings` row.
- `src/Theme.php`, `src/Icons.php`, `src/Runtime.php` - theme-side read API.
- `src/Admin/` - `LinksResolver`, `InstallPromptNotice`.
- `src/Support/` - `AdminUrl`, `LitePlugin`, `UpgradeOffer`, `Filesystem`, `DevLinkGuard`.
- `src/Services/` - `CronReaper`, `NativeFontLibrary`, `PluginActivation`, `LoggerInterface`.
- `src/Frontend/SettingsBridge.php` - the `expose_to_js` printer.
- `assets/js/install-notice.js` - stores the close of the companion install notice.
- `assets/scss/_breakpoints.scss` - generated Sass breakpoint map for themes.
