# jkdevstudio/jkd-toolkit-module-fonts-library

## What it does

The site's font library. An admin browses a catalog of font families (system
fonts, Google Fonts, uploaded fonts, and Typekit when its Pro package is present),
adds families to the library with a chosen set of weights and subsets, and the
toolkit loads the families that theme settings actually use on the front end and
in the block editor. Google families can be served from the site itself instead
of Google's servers ("Load fonts locally").

Bundles (`extra.jkd-toolkit.bundles`): `lite` (the JKD Theme Companion plugin) and
`pro`. It is not in the free theme or the bundled theme. A theme can switch it off
with the `jkd-toolkit/disabled_modules` filter (`fonts_library`); the module then
binds nothing.

## Where it runs

- Front end: `FontEnqueueService` enqueues the stylesheets for used fonts on
  `wp_enqueue_scripts` and prints `<link rel="preload">` hints on `wp_head`.
- Block editor: the same fonts are enqueued on `enqueue_block_assets` (admin only).
- Admin screens: the Fonts pages of the toolkit app (Library, Catalog, Uploads,
  Providers, Settings), source in `resources/js/`.
- Customizer: answers the Customizer's font filters (picker list, style-kit font
  install) and re-indexes font usage on `customize_save_after`.
- REST: routes under `/wp-json/jkd-toolkit/v1/fonts/*` (see Security).
- Abilities API: `jkd-toolkit/fonts-list`, `fonts-add`, `fonts-remove`.
- WP-CLI: `wp jkd-toolkit fonts list|add|remove`.
- Cron: a single event `jkd-toolkit/fonts/cache_family` that finishes downloading
  a self-hosted family a page render did not have time for.

## Data it stores

In the theme's `<slug>_settings` option (autoload off):
- `fonts.library` - `slug => {family, source, variants, subsets, variable}`.
- `fonts.usage` - `font slug => list of control ids` that use it.
- `fonts.local_cache` - `{load_locally, preload}`.
- `fonts.uploads` - uploaded families and their file URL/path per weight and
  style. Written by the Pro `module-fonts-uploads` package and by the demo import
  path in this module; read by the `custom` provider.

Other options and transients:
- Option `JkdToolkit_fonts_provider_config` (autoload off) - provider credentials:
  `google.api_key`, `typekit.project_id`.
- Transient `jkd_toolkit_fonts_catalog_<provider>` - a provider's catalog, 24 hours;
  an empty list for 15 minutes after a failed fetch.
- Transient `jkd_toolkit_fonts_catalog_index` - the provider slugs cached above.
- Transient `jkd_toolkit_fonts_inline_paused_<slug>` - 15 minutes; stops page views
  from retrying an unfinished local download for that family.

Files under `wp-content/uploads/<theme-slug>/`:
- `fonts/cache/` - the local Google cache: `manifest.json`, and per family
  `source.css`, the rewritten `<family>.css` and the `.woff2` files.
- `fonts/<family-slug>/` - custom font files a demo import downloads, or a settings
  migration copies from elsewhere in this site's uploads folder.

Uninstall deletes the provider option and the catalog transients; the
`<slug>_settings` row is removed by core.

## Network requests

- `https://www.googleapis.com/webfonts/v1/webfonts` - only when a Google API key is
  saved. Made on a catalog cache miss (the admin Catalog, a catalog refresh, a
  library read, including the front-end font enqueue) and when the key is saved
  or verified on the Providers page.
- `https://fonts.googleapis.com/css2` and the `fonts.gstatic.com` files it lists -
  downloaded by the server only when "Load fonts locally" is on. Started by a page
  view that uses a family not yet cached, by the cron event, and by a Customizer
  style-kit font install. With the setting off nothing is downloaded.
- `https://fonts.googleapis.com/css2` (Google families, not self-hosted) and
  `https://use.typekit.net/<kit>.css` (Typekit families) - loaded by the visitor's
  browser from the front end and the editor canvas, not by the server.
- Demo import: `download_url()` on the font file URLs in the demo pack (custom
  families only).

Without an API key the Google catalog comes from the bundled
`data/google-fonts.json`, with no request.

## Security

- REST routes, all with `permission_callback` = `current_user_can('edit_theme_options')`
  and the WordPress REST cookie nonce (`X-WP-Nonce`, sent by the app's `apiFetch`):
  `GET/POST /fonts/library`, `PATCH/DELETE /fonts/library/{slug}`,
  `GET /fonts/catalog`, `POST /fonts/catalog/refresh`, `GET /fonts/providers`,
  `POST /fonts/providers/{slug}/configure`, `POST /fonts/providers/{slug}/test`,
  `GET/POST /fonts/settings`, `POST /fonts/cache/flush`. None is license-gated.
- Abilities: `edit_theme_options`.
- Input: `{slug}` route segments match `[a-z0-9_-]+`. A family slug must exist in
  the catalog, and requested variants and subsets are intersected with the
  catalog's own. Provider credentials accept only whitelisted keys per provider,
  are cast to string, and are kept only if a live provider fetch succeeds.
  Settings are cast to booleans. Catalog `search` and `source` are only compared,
  never stored or printed.
- Demo font files must have a `woff2`/`woff`/`ttf`/`otf` extension and a font
  file signature, and the family slug must equal the slugified family name (it
  becomes a directory name).
- Output: preload URLs go through `esc_url()`; custom `@font-face` CSS uses
  `esc_attr()` for the family and style and `esc_url()` for the file URL.
  Credentials are returned masked.

## Hooks

Actions and filters it adds:
- `wp_enqueue_scripts`, `wp_head`, `enqueue_block_assets` - font loading
  (registered by `core-app`'s bootstrap through `FontEnqueueService::register()`).
- `jkd-toolkit/theme_options/after_save` - rebuild the usage index from Theme Options.
- `jkd-toolkit/css/regenerate` - delete the local Google cache.
- `jkd-toolkit/backup/sections` - add the `fonts_library` section to Tools > Import/Export.
- `jkd-toolkit/demo_import/install_fonts` - install a demo pack's fonts.
- `jkd-toolkit/customizer/font_items`, `jkd-toolkit/customizer/font_install`,
  `jkd-toolkit/customizer/editor_fonts` (answers false) - the Customizer bridge.
- `customize_save_after`, `after_switch_theme`, `jkd-toolkit/demo_import/after_config`,
  `jkd-toolkit/customizer/after_write` - re-index the Customizer's font picks.
- `jkd-toolkit/register_uninstall` - the uninstall callback.

Offered to other code:
- `jkd-toolkit/fonts/providers/register` (filter) - receives the `ProviderRegistry`
  so a package can register a font provider (used by Pro `module-fonts-typekit`).
- `jkd-toolkit/fonts/track_usage` (action, `$usageKey, $value`) - report a font pick
  stored outside Theme Options (used by Custom Fields).
- `\JkdToolkit\Fonts` - `css()`, `weight()`, `style()`, `install()`.

## Translations

Text domain `jkd-toolkit` (PHP and the React pages), including the REST error
messages and the provider labels. WP-CLI output is English only.

## Files

- `bootstrap.php` - container bindings, REST, abilities, CLI, hooks, uninstall.
- `src/Fonts.php` - the `\JkdToolkit\Fonts` facade.
- `src/Modules/FontsLibrary/FontLibraryService.php` - library add/update/remove/list.
- `src/Modules/FontsLibrary/FontCatalogService.php` - aggregates and caches provider catalogs.
- `src/Modules/FontsLibrary/FontEnqueueService.php` - front-end and editor loading.
- `src/Modules/FontsLibrary/LocalFontsCacheService.php` - budgeted local Google download.
- `src/Modules/FontsLibrary/FontUsageTracker.php`, `CustomizerFontUsage.php` - usage index.
- `src/Modules/FontsLibrary/CustomizerFontBridge.php` - Customizer filters.
- `src/Modules/FontsLibrary/DemoFontsInstaller.php`, `FontLibraryBackup.php` - demo import, backup.
- `src/Modules/FontsLibrary/Providers/` - System, Google, WordPress (Appearance > Fonts), custom uploads.
- `src/Modules/FontsLibrary/Storage/` - option, transient and filesystem storage.
- `src/Modules/FontsLibrary/Rest/` - `FontsRoutes` and its controllers.
- `src/Abilities/FontsAbilities.php`, `src/Cli/FontsCli.php`.
- `data/google-fonts.json`, `data/google-fonts-axes.json` - bundled Google catalog and variable-axis ranges.
- `resources/js/` - the admin pages and their data hooks.
