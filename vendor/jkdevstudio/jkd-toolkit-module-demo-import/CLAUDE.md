# Demo Import - module context

Context doc for the `module-demo-import` package. Read this before working on
demo import/export so you don't re-discover the architecture each session.
Branding rule applies: `JkdToolkit` / `jkdevstudio` only.

## Tier + gating (READ FIRST)

**Tier folder is `packages/base/`, but the BUNDLE is `["lite","pro"]`** - the module
is ABSENT from `base.json` and `bundled.json`: the free theme on its own has no app
and no importer, and a bundled theme without the companion or Pro shows the locked
placeholder. Free demos ship with JKD Theme Companion (Lite). The reviewer-facing
summary is `README.md` in this folder. Hard rules:

- **No hard Pro dependency.** `ThemeOptionsStorage` and `IntegrationsStorage` (both
  Pro-bundle) are OPTIONAL ctor args on **`PackImportService`** - null in a Lite
  build. That nullability IS the tier gate: a Lite import carries content, media and
  Customizer, and a pack's `theme_options` block is neither offered in the modal nor
  written. `DemoImportService` takes only `ConfigManager`, `?DemoTypeRegistry` and an
  optional logger. `LicenseGateInterface` is injected on the controller (passed to
  `AppRestController`); the one per-demo check is `envatoLimit()` (a `locked`
  design) on analyze and the `init` step.
- **Capability-only REST.** Every route uses `checkNonce` (= edit_theme_options),
  never `checkLicensed`. A base module must work in a free / unlicensed install.
  Free demos import with no license. Per-demo licence gating stays at the
  controller edge (`envatoLimit()`), NOT on the routes.

## Type split (READ)

Two content types. This base package owns the engine (catalogue read, typed-pack
import/export, every REST route) and the **core `demos`** type. `pages` is a
single add-on package (`module-demo-import-pages`) that does nothing but register
its type into the shared `DemoTypeRegistry` + bind a presence marker (slug
`demo_import_pages`). The Patterns + Style-Kits add-ons (`patterns` / `style_kits`
types) were **removed entirely**.

- `DemoTypeRegistry` (this module) is the single source of active types. This
  module registers `demos`; the Pages add-on registers `pages` at
  `jkd-toolkit/register_modules`.
  `DemoImportService` + `PackImportService` read the registry (a null registry
  falls back to `['demos','pages']`, for bare unit-test construction).
- **JKD Theme Companion** and the **Pro Companion** both carry this module AND the
  Pages add-on (`module-demo-import-pages` is in the same `lite` + `pro` bundles),
  so no shipped build has Demos without Pages. The SPA Pages rail item carries
  `requires: 'demo_import_pages'` (a gated mirror when the add-on is absent).

## What this module does

- **Catalogue** - typed listing for the SPA galleries (`getCatalog()`). Demos are
  **always Hub-served** - there are no config-declared demos (the only
  `demo_import` config key is `settings`). Every entry arrives via
  the `jkd-toolkit/demo_import/hub_catalog` filter: the PUBLIC free catalogue
  (`PublicDemoCatalog`, no auth, `GET /api/v1/customer/demo-data?source_id=<id>`) + the Pro authorized
  catalogue (`module-demo-import-hub`). Exposes only the types registered in
  `DemoTypeRegistry` (core: `demos`; Pages add-on: `pages`).
- **Customer import** - `Pack\PackImportService`, the ONLY importer: a typed JSON
  pack, cursor-batched and time-budgeted, with a rollback ledger. The WXR engine
  (`XmlParser`, `WxrExporter`, the second step machine inside `DemoImportService`)
  was DELETED - it was the only place `post_parent`, term hierarchies, comments,
  authors and menus were handled, which made those features look implemented while
  the shipping pack path had lost every one of them.
- **Settings** - import-tuning knobs (`php_time_limit`, `batch_size`), stored in
  `<slug>_settings.demo_import` (`getSettings()` / `saveSettings()`).
- **Export builder** (Tools > Export, BUILT) - `ExportService` produces a typed
  JSON pack: hand-picked posts / pages / any public CPT (granular per-item),
  media as `all` / `used` (smart, via `MediaDependencyResolver`) / `none`, plus
  an optional content-settings whitelist. See "Export pack format" below.

## File map

```
bootstrap.php                    # container bindings, REST routes, abilities, WP-CLI, uninstall hook
src/Demo/DemoImportUninstall.php # uninstall: job/history/lock/snapshots/pack caches, public catalogue, demo files
src/Demo/
  DemoTypeRegistry.php           # active content types (this module: demos; add-ons add the rest)
  DemoImportService.php          # SHARED services: catalogue + settings + job (progress/cancel/rollback)
  PublicDemoCatalog.php          # no-auth Hub catalogue preview (free demos installable)
  PackCache.php                  # pack download + reuse checks + schema check (PackCache::SCHEMA = 2)
  MediaImporter.php              # sideload one attachment; preserves the source upload month
  SvgSupport.php                 # SVG sanitize + allow for ONE sideload call
  PreflightService.php           # stateless readiness vs a resolved PACK (plugins, integrations, environment)
  RequirementInstaller.php       # install + activate a wordpress.org plugin (via module-plugin-installer)
  AdHocPack.php                  # a file / URL made to look like a catalogue entry for one run; keeps Tools > Import uploads
  Compat/PluginCompat.php        # Elementor + WooCommerce declarations through the public seams
  Remap/
    IdMap.php                      # source->target translation table (posts/attachments/terms/comments + urls + prefixes)
    IdRemapper.php                 # THE choke point that reads it: block attrs, wp-image-N, galleries, URLs
    RemapWarnings.php              # every reference that had to be DROPPED, so the run can tell the truth
    CustomizerIdRemap.php          # remap_values answer for the Customizer store
  Pack/
    PackImportService.php          # THE importer: analyze() + preflight + step machine + job store
    ImportCancelled.php            # thrown when another request cancelled the run
  Export/
    ExportService.php              # typed JSON pack builder (schema 2) + escaping/validation
    MediaDependencyResolver.php    # smart media: attachments a selection references
  Rest/DemoImportRestController.php
src/Cli/DemoCli.php              # wp jkd-toolkit demo ...
src/Abilities/DemoImportAbilities.php
resources/js/
  DemoImportPage.tsx             # section router (:section param)
  sections/CatalogGallery.tsx    # category Select + card grid + running/interrupted notices + modal host
  DemoCard.tsx                   # DemoCard / PageCard / CardActions
  DemoImportModal.tsx            # analyze -> requirements -> select -> conflicts -> progress -> success
  RequirementsPane.tsx           # read-only requirements preview (integrations can be unticked)
  RunningImportModal.tsx         # watches a run another tab drives
  StopImport.tsx                 # StopImport / RollbackImport / InlineConfirm
  PluginLogo.tsx                 # plugin + integration marks (studio mark / logo / wp.org icon / Plug glyph)
  sections/DemoTools.tsx         # Import (upload -> DemoImportModal) + Export (ExportBuilder) tabs
  sections/ExportBuilder.tsx     # the export builder UI
  sections/DemoSettings.tsx      # import-tuning form
  useDemoCatalog.ts useDemoExport.ts useDemoPack.ts useDemoSettings.ts useRunningImport.ts (data hooks)
```

## Typed JSON pack import (Install modal)

`Pack\PackImportService` is the engine behind the gallery Install button - the
counterpart to `Export\ExportService`. It consumes the exact pack envelope the
exporter produces (`content[]` / `media[]` / `settings{}`):

- `analyze($slug,$type)` downloads the pack (cached in a 15-min transient) and
  returns the selectable data **groups** (`content:<post_type>` per type, the
  standalone `widgets` / `theme_options` / `customizer` / `fonts` blocks, plus
  `media` and `settings`) the modal renders as checkboxes, and the `preflight`.
- `findConflicts($slug,$type,$selection)` is the read-only pre-import scan: which
  selected content entries collide on slug + post_type with an existing post
  (nav_menu_item / attachment ignored). Drives the modal's overwrite/duplicate
  prompt. The chosen `strategy` rides into `processBatch` via the `init`
  selection: `overwrite` updates the existing post in place (id reused, NOT
  ledgered so rollback never deletes pre-existing content); `duplicate` inserts a
  copy under a unique `-2` slug. The rewrite step then repoints `nav_menu_item`
  meta (`_menu_item_object_id` / parent) through `id_map`, so menus follow the
  chosen target - the nested-reference guarantee.
- `processBatch($slug,$type,$step,$selection)` is the React-driven step machine
  **`init -> requirements -> terms -> media -> content -> rewrite -> settings -> done`**. The ORDER
  is load-bearing:
  - **requirements first** - the pack's plugins and integrations are installed and
    activated by the server (see `docs/modules/demo-import.md` "Requirements are an
    import STEP"), because their post types and taxonomies must exist before terms
    and posts arrive. A PAGE pack carries none (`scopePack`: content + media only).
  - **terms first** - a post's category, a taxonomy menu item and `default_category`
    all resolve through `id_map.terms`. Terms are a first-class top-level `terms[]`
    block in schema 2, carrying their source id, parent, description and meta;
    content references them BY ID. (v1 embedded `{taxonomy,slug,name}` labels per
    entry, which carry no id - so `id_map.terms` was structurally unfillable.)
  - **media BEFORE content** - an attachment depends on nothing (its URL is
    absolute), while content refers to attachments. Importing media first dissolves
    the dependency cycle outright, and surfaces a quota / mime failure *before* a
    single post is written. Only `post_parent` points back at content, and it renders
    nothing, so it is deferred to `rewrite`.
  - **rewrite** - `post_parent`, `_thumbnail_id`, menu-item bindings (post_type AND
    taxonomy), attachment parents, and the content remap (block attrs, `wp-image-N`,
    gallery shortcodes, media URLs). It also fires
    `jkd-toolkit/demo_import/remap_meta` ($objectType, $objectId, $maps, $entry) per
    post (and per TERM once the content pass ends) - a tier-agnostic seam the Pro
    Custom Fields module uses to rewrite the ids inside CF meta; no-op when nothing
    listens (Lite). Alongside it: `rewriteDocumentMeta()` (any meta value that
    decodes to an array - a page-builder document - walked structurally, no key
    list), `rewriteIdMeta()` (bare-id meta keys declared through `.../id_meta_keys`,
    empty by default) and the id-bearing options (`ID_OPTIONS` = `site_icon` /
    `site_logo`, plus `.../id_options`, where `PluginCompat` adds
    `elementor_active_kit` and the WooCommerce page ids). Declared ids match by NAME,
    never by the shape of the value.
  Every heavy step is cursor-batched AND yields on a TIME budget (~20s, filterable
  via `jkd-toolkit/demo_import/time_budget`); the job is saved **per item**, so a PHP
  fatal can never leave content in the database that the ledger has not seen.
  A run that lost something ends as `complete_with_warnings`, not a flat green tick.
- Job state, history, lock and the rollback ledger live in ONE store,
  `PackImportService::loadJob()`/`saveJob()`, which `DemoImportService` also uses
  for `/demo/progress`, `/demo/cancel` and `/demo/rollback`. Steps after `init`
  refuse a job that is not `running` or lost its parsed pack (docs/modules/demo-import.md). Frontend: `useDemoPack` orchestrates analyze + the step loop
  (weighted percent + log) for `DemoImportModal`; demos/pages show group
  checkboxes (`selectable`).

## Catalogue entries and config

Entries are NOT declared in `jkd.config.php`; every one arrives through the
`jkd-toolkit/demo_import/hub_catalog` filter. The only `demo_import` config key is
`settings` (`php_time_limit`, `batch_size`), the Settings-tab defaults.

- An entry carries `slug`, `name`, `subtitle`, `category`, `thumbnail`, `icon`, `url`,
  `preview_url`, `installable`, `locked`, `lock_reason`, and for demos + pages
  `required_plugins` / `required_integrations`. There are no alias keys: the public
  and Pro catalogue mappers and `AdHocPack` all write these canonical names.
- **Tools -> Import** imports a file. The SPA checks the top-level `type` (`demo` /
  `page` - `ExportService::TYPES`), then posts the file as the body of
  `POST /demo/pack/upload`, which validates it (`type`, `PackCache::problem()`), keeps it
  as `uploads/jkd-toolkit-demos/imports/upload-<32 hex>.json` (`AdHocPack::store()`)
  and answers `{slug, type, name}`. The tab opens the same `DemoImportModal` with that
  slug. Each later request is a new PHP process, so analyze, conflicts and the `init`
  step call `AdHocPack::adopt($slug)`, which re-registers the file through the
  `hub_catalog` + `resolve_pack` seams when the slug matches `upload-<32 hex>` and the
  file is still there. Steps after `init` run from the job row and need no file, so
  `AdHocPack::forget()` deletes it when the run finishes (`stepDone`) or is rolled back
  (`DemoImportService::rollback()`). The route answers 403 to a user without
  `unfiltered_html`: widgets, meta and theme mods are written as they come.

## Job state + hooks

Job state in `wp_options` (`JkdToolkit_import_job_<source_id>`; the parsed pack in
`..._parsed`, overwrite snapshots in `..._snap_<post id>` - never inside the job row,
which is rewritten per item), history
`JkdToolkit_import_history_<source_id>`, a 900s transient lock carrying a **run
token** (refreshed on EVERY step, and every step checks it still owns the lock), and
a 120s stale guard. `id_map` rewires relations; `ledger` powers `rollback()` -
including `ledger.overwritten`, the snapshot of any post the import replaced, so a
rollback RESTORES the user's content instead of leaving it destroyed.

A re-`init` over a crashed run INHERITS its ledger (and its id_map when the demo
matches), because otherwise the content that run created becomes orphans no rollback
can ever reach.

Theme hooks: `jkd-toolkit/demo_import/before_init`, `.../after_terms`,
`.../after_media`, `.../after_posts`, `.../after_rewrite`, `.../after_config`,
`.../complete`, `.../rollback`, plus the tier-agnostic seam
`.../remap_meta` ($objectType, $objectId, $maps, $entry - posts AND terms).
**`jkd-toolkit/demo_import/complete` ($job) is the documented "after import"
seam** a theme hangs work on; it fires once, from the SPA and the CLI alike, and
`$job['status']` is `complete` OR `complete_with_warnings`.
Filters: `.../hub_catalog`, `.../resolve_pack`, `.../time_budget`,
`.../batch_size`, `.../max_attachment_bytes`, `.../allow_svg`, `.../skip_meta`,
`.../id_options`, `.../id_meta_keys`, `.../id_list_keys`, `.../widget_refs`, `.../owned_meta_keys`,
`.../install_fonts`, `.../ensure_integration`, `.../integrations`, and the remap seams
`.../block_refs` (a block's id-bearing attr paths, answered by Pro Blocks) and
`.../remap_values` ($values, 'theme_options'|'customizer', IdRemapper - answered by
Theme Options and the Customizer). URL remapping needs no seam: every string in every
surface goes through `IdRemapper::remapUrls()` (see docs/modules/demo-import.md "The URL
engine").

## REST endpoints (`DemoImportRestController`) - all `checkNonce`

`GET /demo/catalog` (typed), `GET|POST /demo/settings`, `GET /demo/progress`,
`POST /demo/cancel`, `POST /demo/rollback`, `POST /demo/pack/upload` (keep a Tools >
Import file, answer its slug), `POST /demo/pack/analyze` (modal groups +
preflight), `POST /demo/pack/conflicts` (pre-import collision scan),
`POST /demo/pack/import` (the step machine), `GET /demo/export/content`,
`POST /demo/export/build`.

WP-CLI: `wp jkd-toolkit demo export|exportable|list|import|requirements|status|rollback`
(`src/Cli/DemoCli.php`; `step` is internal) - same services as the SPA, validated
options, `--format=json`; a file or URL is registered for the run by `Demo\AdHocPack`.
Abilities (MCP mirror): `src/Abilities/DemoImportAbilities.php`. Both:
docs/modules/demo-import.md.

**`POST /demo/import` (the legacy WXR step) is GONE** - and so is the frontend that
drove it (`useDemoImport.ts`).

The Pro `module-demo-import-hub` adds `POST /demo/refresh`
in its own `DemoHubRestController` (these ARE `checkLicensed`, since the Hub
catalogue is license-gated).

## SPA wiring

- Scope `SCOPE_DEMO_IMPORT` (`subPageScopes.ts`) owns a 4-item in-app rail (no
  `hideRail`, no per-item lock): Demos / Pages / Tools / Settings. Route
  `/demo-import/:section`; bare `/demo-import` -> `.../demos`.
- `DemoImportPage.tsx` switches on `:section`. Galleries use `useDemoCatalog`;
  Settings uses `useDemoSettings`; Tools is persistent Import/Export tabs.
- Route gate `gated('demo-import','demo_import', DemoImportPage)` renders the real
  page wherever the module is present (JKD Theme Companion, Pro); a bundled theme
  without either shows the placeholder.

## Export pack format (`ExportService`)

`build(type, postIds, mediaMode, includeSettings, requiredPlugins, requiredIntegrations,
includeWidgets, includeThemeOptions, includeCustomizer, includeMenus, includeTemplates,
includeFonts)` -> `{ filename, type, json, counts, dropped }`.

**Schema 2, and there is no v1 fallback.** `PackCache::SCHEMA = 2`; a v1 pack is
REFUSED, loudly, when it is resolved (`PackCache::problem()`, at `analyze()` / `init`). This is a 1.0 pre-release product and a
silently mis-imported pack is worse than a refusal: v1 embedded term LABELS per post,
with no source id, so `id_map.terms` was structurally unfillable and every taxonomy
reference kept the DEMO site's term ids.

The JSON envelope:

```jsonc
{
  "type": "demo",          // demo | page - Import detector keys off this
  "generator": "jkd-toolkit",
  "schema": 2,
  "site": {
    "name": "...", "url": "...", "exported_at": 0,
    // NOT derivable from `url`: on a subdirectory multisite the site is at /site2
    // while its uploads live at /wp-content/uploads/sites/2. Guessing 404s every image.
    "uploads_baseurl": "https://demo.test/wp-content/uploads",
    "stylesheet": "verba"   // the SOURCE theme; wp_theme terms are rewritten to the TARGET
  },
  "settings": { /* whitelist: show_on_front, page_on_front, ... or {} */ },
  // Two SEPARATE requirement blocks, both [] by default and both [] in a PAGE pack.
  // A plugin's `source` is "wordpress.org" (installed on import) or "companion" (the
  // theme's Pro plugin); an older pack may still carry "external" (a premium plugin
  // the user installs). An integration carries where ITS plugin comes
  // from and what it depends on, so a site that has never heard of it can install it.
  "required_plugins":      [ { "slug": "woocommerce", "name": "WooCommerce", "source": "wordpress.org" } ],
  "required_integrations": [ { "slug": "jkd-faq", "name": "FAQ", "type": "external", "source": "hub",
                               "plugin_slug": "jkd-faq", "requires": [ { "slug": "woocommerce", "name": "WooCommerce", "wporg": true } ] } ],
  // Terms are FIRST-CLASS in v2: they carry their SOURCE id (without which
  // id_map.terms cannot exist), plus parent, description and meta. Ancestors are
  // pulled in automatically - shipping "Reviews" without "News" would rebuild the
  // tree flat. Content references them BY ID.
  "terms": [ { "id", "taxonomy", "slug", "name", "parent", "description", "meta" } ],
  // Authors, by LOGIN. Never an email - a pack is a published artefact.
  "users": [ { "login", "display_name" } ],
  "content": [ { "id", "post_type", "title", "slug", "status", "content", "excerpt",
                 "parent",            // hierarchy; menu_order is a SORT key, not a parent pointer
                 "menu_order", "date", "date_gmt", "author_login",
                 "password", "comment_status", "ping_status",
                 "featured_media", "meta",
                 "terms",             // list<int> - SOURCE term ids into terms[]
                 "comments" } ],
  // What the SOURCE site calls each post type. The selection screen runs before the
  // plugin that registers `faq` is installed, so the local lookup finds nothing and
  // the group used to be labelled "Faq" - the slug, title-cased. Read AFTER a local
  // lookup: once the plugin is there, the site's own (translated) label wins.
  "post_type_labels": { "faq": "FAQ", "jkdca_guest": "Guest Authors" },
  "media":   [ { "id", "url",
                 "file",              // _wp_attached_file - the authority for the upload MONTH
                 "filesize",          // preflight needs it to warn about a multisite quota
                 "parent",            // "Uploaded to"; a [gallery] with no ids renders empty without it
                 "title", "alt", "caption", "description", "mime_type" } ],
  // Standalone, separately-selectable site-data blocks (each `{}` when absent /
  // not opted in). Widget Areas = sidebars_widgets + every referenced instance,
  // block and classic alike, under its type's option name (widget_<id_base>). theme_options = the <slug>_settings
  // `options.*` container; customizer = the `customizer.*` container.
  "widgets":       { "sidebars_widgets": { "sidebar-1": ["block-3", "search-2"] }, "widget_block": { "3": { /* instance */ } }, "widget_search": { "2": { /* instance */ } } },
  "theme_options": { /* <slug>_settings.options map or {} - SECRETS STRIPPED, see below */ },
  "customizer":    { /* <slug>_settings.customizer map or {} */ },
  // WordPress's OWN customizer store: custom_logo, header_image, background_color,
  // nav_menu_locations (shipped as menu SLUGS - a source term id would resolve to an
  // unrelated term on the target). Never exported before v2, which is why an imported
  // site came up with no logo and its menus assigned to no location.
  "theme_mods":    { /* theme_mods_<stylesheet> or {} */ }
}
```

**Menus and templates ride in `content[]`.** They ARE posts (`nav_menu_item`,
`wp_template`, `wp_template_part`, `wp_global_styles`, `wp_block`, `wp_navigation`),
so they inherit the whole id-remapping machinery instead of needing a parallel one.
They are not hand-picked in the picker (nobody selects individual menu items), so they
arrive as whole-block opt-ins (`includeMenus` = `nav_menu_item` + `wp_navigation`;
`includeTemplates` = the RUNNING theme's templates/parts/Styles + every pattern and
block menu + the WordPress Font Library as `fonts.native`). FSE rules:
`wp_theme` terms are rewritten to the TARGET stylesheet (that term scopes a template to
a theme - keep the source's and every template imports successfully and is then
invisible); `THEME_TYPES` (templates, parts, Styles) are matched within the running
theme and ALWAYS overwrite (a demo's `header.html` is meant to replace the theme's;
`header-2` is a template WordPress never resolves), while patterns and block menus
follow the user's strategy; the export follows `core/block` / `core/navigation` refs and every other POSTS reference the importer remaps (block pickers, exported widgets).
Full detail: docs/modules/demo-import.md "Block themes (FSE)".

**Standalone blocks (Widget Areas / Theme Options / Customizer).**
`getExportableContent()` reports `has_widgets` (+ `widget_count`), `has_theme_options`,
`has_customizer`, `has_fonts`, `has_menus`, `has_templates` (+ counts); the builder shows a checkbox per available block. They ship with OR
without content - exporting just Theme Options (or just the Customizer) is allowed
(the REST `no_selection` guard accepts content OR any block). On import, `analyze()`
surfaces `widgets` / `theme_options` / `customizer` groups; the `settings` step applies
the selected ones (snapshotting each touched option into the ledger for rollback).
Widgets (block and classic) are RENUMBERED onto free slots in their own
`widget_<id_base>` option so existing widgets are never clobbered; classic widget ids
are remapped through `WIDGET_REFS` + `.../widget_refs`; Theme Options / Customizer merge into their own containers in `<slug>_settings`.

**Requirements (Export builder).** `getExportableContent()` also returns
`plugins` (only plugins the import can bring up: `{slug, name, source, active}` -
`source` is `wordpress.org` for a row whose update-transient id is
`w.org/plugins/<slug>`, `companion` for the theme's own Pro plugin, matched against
`version_control.companion_plugin`; anything else - a premium or hand-installed
plugin - is NOT offered, since the import cannot fetch it; plugins behind a
registered integration are left out too) and `integrations`
(`{slug, name, active, requires}`, from the `jkd-toolkit/demo_import/integrations` filter the
Integrations module answers - ONE row per slug, already collapsed, **minus the
`system` ones**: WPML and Polylang are the site's translation layer, not demo
content, so `declarableIntegrations()` keeps them out of both the picker and what
`build()` will accept). `build()`
re-validates the selected slugs against the live sets and returns the ones it left
out as `dropped`, so a pack never silently requires less than the author picked.

**Secrets never travel in a pack (HARD RULE).** `password` Theme Options
controls store a `SecretService` ciphertext bound to the SOURCE site's key. It
cannot decrypt on the target site, and a pack is a published artefact - so
`themeOptionsEntry()` keeps only registered, non-secret control ids before the
`theme_options` block is written (`publicOptionIds()`; Theme Options is a
Pro-bundle module, so it is resolved through a `class_exists` guard and a build
without it ships no Theme Options at all). Never widen the `theme_options`
block back to a verbatim container dump.

**Escaping + validation (the hard rule).** Post content is stored RAW and
encoded ONCE via `wp_json_encode` (the only escaping pass - never `esc_*` /
`addslashes` first, which would over-escape and corrupt markup on re-import).
`encode()` then decodes its own output and compares every `content` body; a
malformed or lossy pack (incl. invalid UTF-8 -> `json_encode` false) throws a
`RuntimeException` so the build fails LOUDLY instead of shipping a broken file.
Settings exclude site identity, URLs, and the permalink structure by design.
Pure assembly/validation is unit-tested in `tests/Unit/DemoPackExportTest.php`.

## Hub-served demos (Pro `module-demo-import-hub`)

The Pro package layers a license-gated demo catalogue on top of the public
catalogue:

- `DemoDataHubClient` - license-token authorize -> grouped `/api/v1/customer/demo-data`
  -> single-use signed `/{id}/download`.
- `DemoCatalogService` - durable `jkd_toolkit_hubdata_demos` store + local thumbnail
  cache (`uploads/<theme-slug>/demos`); read-only `grouped()`/`forType()`.
- `DemoDownloadService` - on Install, fetch the signed pack, cache it under
  `uploads/<theme-slug>/demos/cache`, reused while `PackCache` says it is current.
- Seams (base side): `jkd-toolkit/demo_import/hub_catalog` (per type, merged into
  `getCatalog()` + `findEntry()`); `jkd-toolkit/demo_import/resolve_pack` (Hub demo ->
  local cached file or a `WP_Error`, before the public-URL `downloadPack()` fallback). Hub demos
  carry `requires_download` (the card reads it as installable); `analyze` fetches
  their signed pack through `resolve_pack`. `POST /demo/refresh` (rate-limited)
  re-syncs the catalogue.

`required_plugins` entries are `string | { slug, name?, thumbnail? }` - the toolkit bundles
NO plugin brand art. The public catalogue maps Hub's plugin rows to
`{slug, name, thumbnail}`, and `PluginLogo` reads that same `thumbnail` (it read `logo`,
so Hub's plugin art never drew); without one a row shows the
wordpress.org icon or the Plug glyph.

## Deferred (not built yet)

- Final base/Pro feature split inside Demo Import.
