# jkdevstudio/jkd-toolkit-module-demo-import

## What it does

Imports demo content into a WordPress site from typed JSON "packs", and builds such
packs from a site. The catalogue of demos comes from the jkdevstudio Hub; free demos
install without a license. An import can be undone: everything it created is
recorded and removed on rollback, and posts it overwrote are restored.

Bundles (`extra.jkd-toolkit.bundles`): `lite` (the JKD Theme Companion plugin) and
`pro`. It is not in `base` (the free theme) or `bundled`. The `pages` content type
comes from the separate `jkd-toolkit-module-demo-import-pages` package.

## Where it runs

- Admin screens: the Demo Import pages of the toolkit's admin app (Demos, Pages,
  Tools, Settings). No front-end, Customizer or editor output.
- REST: routes under `/wp-json/JkdToolkit/v1/demo/*` (listed under Security).
- WP-CLI: `wp jkd-toolkit demo export|exportable|list|import|requirements|status|rollback`
  (`step` is an internal verb the importer runs in child processes).
- Abilities API: `jkd-toolkit/demo-catalog`, `demo-exportable`, `demo-export`,
  `demo-import`, `demo-import-continue`, `demo-status`, `demo-rollback`.
- WP-Cron: a single event `jkd_toolkit_public_demo_images` downloads catalogue
  images after a catalogue fetch (done inline when `DISABLE_WP_CRON` is set).
- Uninstall (`Demo\DemoImportUninstall`): the toolkit's uninstall pass deletes
  every option and transient listed below, clears the image event, drops the
  catalogue images and free pack copies, and deletes the files under
  `uploads/jkd-toolkit-demos/`. Imported posts and media are not removed.

## Data it stores

Options (`<id>` is the theme's `source_id`, `<slug>` the theme slug):

- `JkdToolkit_import_job_<id>`: the last import run (status, step, counters, id map,
  rollback ledger, errors, warnings). Not autoloaded.
- `JkdToolkit_import_job_<id>_parsed`: the selected pack, only while a run is going.
- `JkdToolkit_import_job_<id>_snap_<post id>`: a copy of a post an import
  overwrote, kept until a rollback or the next run.
- `JkdToolkit_import_job_<id>_step_lock`: held while one step request runs.
- `JkdToolkit_import_history_<id>`: slugs of demos imported on this site.
- `<slug>_settings.demo_import`: `php_time_limit` and `batch_size`.
- `jkd_toolkit_public_demos_assets`: index of the cached catalogue images.

Transients: `JkdToolkit_demo_import_lock` (run token, 900 s),
`JkdToolkit_pack_cache_<id>_<md5>` (a downloaded pack, 15 min),
`jkd_toolkit_public_demos` (public catalogue, fresh for 6 h),
`jkd_toolkit_thumb_fail_<md5>` (a failed image download, 1 h).

Post meta: `_jkd_demo_source_url` on each imported attachment (the URL it came from,
used to avoid downloading it twice).

Files: catalogue images in `uploads/<slug>/demos/`; free pack copies in the
server temp dir as `jkd-toolkit-demo-<md5>.json`; packs made by the `demo-export`
ability in `uploads/jkd-toolkit-demos/exports/` under a random name (older than a
day are deleted on the next export); files uploaded on Tools > Import in
`uploads/jkd-toolkit-demos/imports/upload-<32 hex>.json` (folder protected by
`index.php` + `.htaccess`; deleted when its import finishes or is rolled back, and
any left older than a day are deleted on the next upload).

Browser: `localStorage` key `jkd-demo-interrupted` remembers a dismissed notice.

An import itself writes posts, terms, comments, attachments, widgets, the
`theme_mods_<stylesheet>` option, the Theme Options and Customizer containers of
`<slug>_settings`, a small list of reading options (`show_on_front`,
`page_on_front`, `page_for_posts`, `posts_per_page`, `default_category`,
`default_comment_status`, `sticky_posts`, `wp_page_for_privacy_policy`,
`site_icon`, `site_logo`) and fonts. When it imported Elementor pages it sets
`elementor_css_print_method` and may set `elementor_experiment-container`.

## Network requests

- `https://hub.jkdevstudio.com/api/v1/customer/demo-data?source_id=<id>` (GET, no
  token): when the catalogue is read and the cached copy is stale (opening the
  Demos or Pages gallery, `demo list`, `demo-catalog`), and when a free demo is
  installed and its local copy is older than a day.
- The pack's signed `download_url` from that response: on Install of a free demo.
- Catalogue image URLs from the Hub: by the WP-Cron event above.
- Every media URL in the pack: during the import's media step (`download_url()`).
- Font files the pack names (Google Fonts or the demo host): during the settings
  step, when a family goes into WordPress's own Font Library.
- wordpress.org (`plugins_api` and the plugin ZIP): during the requirements step,
  for each required plugin that is missing.
- `wp_update_plugins()` when the Export tab lists plugins and WordPress has no
  directory data cached (WordPress throttles this itself).
- In the browser: plugin icons from `https://ps.w.org/<slug>/assets/` in the
  requirements list.
- A `pack_url` or `--file=<url>` given to the ability or CLI.

## Security

- Every REST route uses `checkNonce`: the user needs `edit_theme_options`, and
  WordPress's REST cookie authentication checks the `wp_rest` nonce. Routes:
  `GET /demo/catalog`, `GET|POST /demo/settings`, `GET /demo/progress`,
  `POST /demo/cancel`, `POST /demo/rollback`, `POST /demo/pack/upload`,
  `POST /demo/pack/analyze`,
  `POST /demo/pack/conflicts`, `POST /demo/pack/import`, `GET /demo/export/content`,
  `POST /demo/export/build`. None is license-gated; a design the licence does not
  cover (`locked`) is refused on analyze and on the `init` step (HTTP 403).
- The requirements step installs a plugin only when the user has
  `install_plugins` and activates one only with `activate_plugins`.
- Abilities require `edit_theme_options`.
- Input: `slug`, `type`, `step` go through `sanitize_text_field()`; the selection's
  `strategy` is checked against `overwrite|duplicate`, integration slugs through
  `sanitize_key()`; export ids are cast to int, and requested plugin and
  integration slugs are checked against what the site has.
- Pack meta is unserialized with `allowed_classes => false`. SVG files are
  sanitized (script-like elements, `on*` attributes, `javascript:` URLs, XML
  entities) and allowed for that one upload only.
- WordPress's HTML filter (kses) is lifted only for catalogue packs; a pack from a
  file or URL keeps it.
- `POST /demo/pack/upload` also needs `unfiltered_html` (403 otherwise): a pack
  writes widgets, meta and theme mods as they come, and kses filters post content only.
- An export never carries secret Theme Options or Customizer values, user emails or
  comment author emails.
- Output: REST returns JSON; the module prints no HTML of its own.

## Hooks

Actions fired: `jkd-toolkit/demo_import/before_init`, `.../after_terms`,
`.../after_media`, `.../after_posts`, `.../after_rewrite`, `.../after_config`,
`.../complete` (after a finished import), `.../rollback`, `.../remap_meta`.

Filters applied: `.../hub_catalog` (catalogue entries), `.../resolve_pack` (where a
pack lives), `.../time_budget`, `.../batch_size`, `.../max_attachment_bytes`,
`.../allow_svg`, `.../skip_meta`, `.../id_options`, `.../id_meta_keys`,
`.../id_list_keys`, `.../widget_refs`, `.../block_refs`, `.../remap_values`, `.../owned_meta_keys`,
`.../install_fonts`, `.../ensure_integration`, `.../integrations`.

It also adds: config defaults on `jkd-toolkit/config/schema`; the free catalogue on
`.../hub_catalog` (priority 5) and free pack download on `.../resolve_pack`
(priority 5); a catalogue reset on `jkd-toolkit/caches/invalidate`; Customizer id
remapping and CSS cache flush; Elementor and WooCommerce declarations
(`Demo\Compat\PluginCompat`).

## Translations

Text domain `jkd-toolkit` (PHP and the admin app).

## Files

- `bootstrap.php`: container bindings, REST routes, abilities, WP-CLI, uninstall.
- `src/Demo/DemoImportService.php`: catalogue, settings, progress, cancel, rollback.
- `src/Demo/Pack/PackImportService.php`: the importer and its step machine.
- `src/Demo/Export/`: the pack builder and the media dependency resolver.
- `src/Demo/Remap/`: source-to-target id and URL translation.
- `src/Demo/PublicDemoCatalog.php`, `PackCache.php`: free catalogue and downloads.
- `src/Demo/PreflightService.php`, `RequirementInstaller.php`, `MediaImporter.php`,
  `SvgSupport.php`, `AdHocPack.php`, `Compat/PluginCompat.php`.
- `src/Demo/Rest/`, `src/Cli/`, `src/Abilities/`: the entry points.
- `resources/js/`: the admin app pages (galleries, Install modal, Tools, Settings).
