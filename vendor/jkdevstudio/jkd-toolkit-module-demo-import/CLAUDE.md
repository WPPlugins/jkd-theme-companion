# Demo Import — module context

Context doc for the `module-demo-import` package. Read this before working on
demo import/export so you don't re-discover the architecture each session.
Branding rule applies: `JkdToolkit` / `jkdevstudio` only.

## Tier + gating (READ FIRST)

**Tier folder is `packages/base/`, but the BUNDLE is `["lite","pro"]`** - the module
is ABSENT from `base.json` and `bundled.json`, so a bare base theme has **no importer
at all** (the SPA shows the locked placeholder). Free demos ship with JKD Theme
Companion (Lite). Hard rules:

- **No hard Pro dependency.** `ThemeOptionsStorage` and `IntegrationsStorage` (both
  Pro-bundle) are OPTIONAL ctor args on **`PackImportService`** - null in a Lite
  build. That nullability IS the tier gate: a Lite import carries content, media and
  Customizer, and a pack's `theme_options` block is neither offered in the modal nor
  written. `DemoImportService` takes only `ConfigManager` + `?DemoTypeRegistry`.
  `LicenseGateInterface` stays injected on the controller but only for the FUTURE
  per-demo license check.
- **Capability-only REST.** Every route uses `checkNonce` (= manage_options),
  never `checkLicensed`. A base module must work in a free / unlicensed install.
  Free demos import with no license. License-gated demos (later) gate per-demo at
  the service layer, NOT by locking routes.

## Type split (READ)

Two content types. This base package owns the engine (catalogue read, typed-pack
import/export, every REST route) and the **core `demos`** type. `pages` is a
single add-on package (`module-demo-import-pages`) that does nothing but register
its type into the shared `DemoTypeRegistry` + bind a presence marker (slug
`demo_import_pages`). The Patterns + Style-Kits add-ons (`patterns` / `style_kits`
types) were **removed entirely**.

- `DemoTypeRegistry` (core) is the single source of active types. Core registers
  `demos`; the Pages add-on registers `pages` at `jkd-toolkit/register_modules`.
  `DemoImportService` + `PackImportService` read the registry (a null registry
  falls back to `['demos','pages']`, for bare unit-test construction).
- A **core-only** consumer ships Demos alone; **JkdToolkit Lite** and the **Pro
  Companion** both add the Pages add-on (`module-demo-import-pages` is in the
  `lite` + `pro` bundles). The SPA Pages rail item carries `requires:
  'demo_import_pages'`, so it hides when the add-on is absent.

## What this module does

- **Catalogue** - typed listing for the SPA galleries (`getCatalog()`). Demos are
  **always Hub-served** - manual config-declared demos were REMOVED (no
  `demo_import.*` / legacy `demos` in jkd.config.php). Every entry arrives via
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
src/Demo/
  DemoTypeRegistry.php           # active content types (core: demos; add-ons add the rest)
  DemoImportService.php          # SHARED services: catalogue + settings + job (progress/cancel/rollback)
  PublicDemoCatalog.php          # no-auth Hub catalogue preview (free demos installable)
  MediaImporter.php              # sideload one attachment; preserves the source upload month
  PreflightService.php           # stateless readiness vs a resolved PACK (plugins + quota/mime/size)
  Remap/
    IdMap.php                      # source->target translation table (posts/attachments/terms/comments + urls + users)
    IdRemapper.php                 # THE choke point that reads it: block attrs, wp-image-N, galleries, URLs
    RemapWarnings.php              # every reference that had to be DROPPED, so the run can tell the truth
  Pack/
    PackImportService.php          # THE importer: analyze() + preflight + step machine
  Export/
    ExportService.php              # typed JSON pack builder (schema 2) + escaping/validation
    MediaDependencyResolver.php    # smart media: attachments a selection references
  Rest/DemoImportRestController.php
resources/js/
  DemoImportPage.tsx             # section router (:section param)
  sections/CatalogGallery.tsx    # filter bar + borderless DemoCard grid + modal host
  DemoCard.tsx                   # one borderless 16:10 preview card (Install / Live demo; +N badge for >3 reqs)
  DemoImportModal.tsx            # (download ->) analyze -> group select -> progress -> success; 60/40, no header, expandable req counters
  PluginLogo.tsx                 # dependent-plugin marks - logo URL from the descriptor (no bundled art) + Plug fallback
  sections/DemoTools.tsx         # Import (type-detect) + Export (ExportBuilder) tabs
  sections/ExportBuilder.tsx     # the export builder UI
  sections/DemoSettings.tsx      # import-tuning form
  useDemoCatalog.ts useDemoExport.ts useDemoPack.ts useDemoSettings.ts (data hooks)
bootstrap.php
```

## Typed JSON pack import (Install modal)

`Pack\PackImportService` is the engine behind the gallery Install button - the
counterpart to `Export\ExportService`. It consumes the exact pack envelope the
exporter produces (`content[]` / `media[]` / `settings{}`):

- `analyze($slug,$type)` downloads the pack (cached in a 15-min transient) and
  returns the selectable data **groups** (`content:<post_type>` per type, the
  standalone `widgets` / `theme_options` / `customizer` blocks, plus
  `media` and `settings`) the modal renders as checkboxes.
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
    listens (Lite). Alongside it: `rewriteBuilderMeta()` (page-builder documents -
    `_elementor_data` by default), `rewriteIdMeta()` (declared bare-id meta keys,
    e.g. Yoast's primary term) and `ID_OPTIONS` (`elementor_active_kit`). Every one
    matches by NAME, never by the shape of the value.
  Every heavy step is cursor-batched AND yields on a TIME budget (~20s, filterable
  via `jkd-toolkit/demo_import/time_budget`); the job is saved **per item**, so a PHP
  fatal can never leave content in the database that the ledger has not seen.
  A run that lost something ends as `complete_with_warnings`, not a flat green tick.
- Job state, history, lock and the rollback ledger reuse the SAME keys as
  `DemoImportService`, so `/demo/progress`, `/demo/cancel` and `/demo/rollback`
  work unchanged. Frontend: `useDemoPack` orchestrates analyze + the step loop
  (weighted percent + log) for `DemoImportModal`; demos/pages show group
  checkboxes (`selectable`).

## Typed declaration (theme `jkd.config.php`)

```php
'demo_import' => [
    'demos'      => [[ 'name','subtitle','slug','category','thumbnail','url','preview_url','required_plugins'=>[...],'required_integrations'=>[...] ]],
    'pages'      => [[ 'name','subtitle','slug','category','thumbnail','url','preview_url','required_plugins'=>[...],'required_integrations'=>[...] ]],
    'settings'   => [ 'php_time_limit' => 0, 'batch_size' => 20 ],
],
```

- `subtitle` (optional, every type) = a one-line tagline rendered under the card
  title. `url` = the public pack file (free demos). `preview_url` (optional, every
  type) = public live-preview link; drives the card's **Live demo** button.
  `required_plugins` only for demos + pages (legacy alias `dependent_plugins`
  still accepted). `required_integrations` (demos + pages only) lists JkdToolkit's OWN
  integrations by slug - NOT WordPress.org plugins; the modal renders them as a
  separate list and the gallery card shows a dashed-ring placeholder (slug initial)
  next to the plugin logos until integrations ship real brand art.
  `getCatalog()` normalizes legacy aliases (`preview`->`thumbnail`,
  `content_url`->`url`, `dependent_plugins`->`required_plugins`) and folds the legacy top-level `demos`
  key into the `demos` type.
- **Import detection** (Tools -> Import) keys off a file's top-level `type`
  (`demo` / `page` - `ExportService::TYPES`); anything else is invalid. Patterns +
  Style-Kits were removed entirely.

## Job state + hooks

Job state in `wp_options` (`JkdToolkit_import_job_<source_id>`), history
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
Filters: `.../hub_catalog`, `.../resolve_pack`,
`.../time_budget`, `.../max_attachment_bytes`, and the remap seams
`.../block_refs` (a block's id-bearing attr paths, answered by Pro Blocks) and
`.../remap_values` ($values, 'theme_options'|'customizer', IdRemapper - answered by
Theme Options and the Customizer). URL remapping needs no seam: every string in every
surface goes through `IdRemapper::remapUrls()` (see docs/modules/demo-import.md "The URL
engine").

## REST endpoints (`DemoImportRestController`) — all `checkNonce`

`GET /demo/list` (legacy flat), `GET /demo/catalog` (typed), `GET|POST
/demo/settings`, `GET /demo/progress`, `POST /demo/cancel`,
`GET /demo/preflight?slug=&type=` (resolves the PACK - requirements live in it, not
in config), `POST /demo/rollback`, `POST /demo/pack/analyze` (modal groups +
preflight), `POST /demo/pack/conflicts` (pre-import collision scan),
WP-CLI: `wp jkd-toolkit demo export|import|requirements|status|rollback` (`src/Cli/DemoCli.php`)
- same services as the SPA; `import` registers a synthetic `cli-pack` catalogue
entry + `resolve_pack` path for the run. REST:
`POST /demo/pack/import` (the step machine), `GET /demo/export/content`,
`POST /demo/export/build`.

**`POST /demo/import` (the legacy WXR step) is GONE** - and so is the frontend that
drove it (`useDemoImport.ts`).

The Pro `module-demo-import-hub` adds `POST /demo/download` + `POST /demo/refresh`
in its own `DemoHubRestController` (these ARE `checkLicensed`, since the Hub
catalogue is license-gated).

## SPA wiring

- Scope `SCOPE_DEMO_IMPORT` (`subPageScopes.ts`) owns a 4-item in-app rail (no
  `hideRail`, no per-item lock): Demos / Pages / Tools / Settings. Route
  `/demo-import/:section`; bare `/demo-import` -> `.../demos`.
- `DemoImportPage.tsx` switches on `:section`. Galleries use `useDemoCatalog`;
  Settings uses `useDemoSettings`; Tools is persistent Import/Export tabs.
- Route gate `gated('demo-import','demo_import', DemoImportPage)` renders the real
  page wherever the module is present (always, in base); the placeholder only
  shows for a build that excludes the package.

## Export pack format (`ExportService`)

`build(type, postIds, mediaMode, includeSettings, requiredPlugins, requiredIntegrations,
includeWidgets, includeThemeOptions, includeCustomizer, includeMenus, includeTemplates)`
-> `{ filename, type, json, counts }`.

**Schema 2, and there is no v1 fallback.** `PackImportService::SUPPORTED_SCHEMA = 2`;
a v1 pack is REFUSED, loudly, at `analyze()`. This is a 1.0 pre-release product and a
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
  // A plugin's `source` is "wordpress.org" (installed on import) or "external" (a
  // premium plugin the user installs). An integration carries where ITS plugin comes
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
  // not opted in). Widget Areas = block widgets only (sidebars_widgets + the
  // referenced widget_block instances). theme_options = the <slug>_settings
  // `options.*` container; customizer = the `customizer.*` container.
  "widgets":       { "sidebars_widgets": { "sidebar-1": ["block-3"] }, "widget_block": { "3": { /* instance */ } } },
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
arrive as whole-block opt-ins (`includeMenus` / `includeTemplates`). Two FSE rules:
`wp_theme` terms are rewritten to the TARGET stylesheet (that term scopes a template to
a theme - keep the source's and every template imports successfully and is then
invisible), and template types ALWAYS overwrite (a demo's `header.html` is meant to
replace the theme's; `header-2` is a template WordPress never resolves).

**Secrets never travel in a pack (HARD RULE).** `password` Theme Options controls store
a `SecretService` ciphertext bound to the SOURCE site's key: useless on the target, and
a credential in a published file. `themeOptionsEntry()` strips every `password`-type
control id. Never widen the `theme_options` block back to a verbatim container dump.

**Standalone blocks (Widget Areas / Theme Options / Customizer).**
`getExportableContent()` reports `has_widgets` (+ `widget_count`), `has_theme_options`,
`has_customizer`; the builder shows a checkbox per available block. They ship with OR
without content - exporting just Theme Options (or just the Customizer) is allowed
(the REST `no_selection` guard accepts content OR any block). On import, `analyze()`
surfaces `widgets` / `theme_options` / `customizer` groups; the `settings` step applies
the selected ones (snapshotting each touched option into the ledger for rollback).
Widgets are RENUMBERED onto free `widget_block` slots so existing widgets are never
clobbered; Theme Options / Customizer merge into their own containers in `<slug>_settings`.

**Requirements (Export builder).** `getExportableContent()` also returns
`plugins` (every installed plugin except those behind a registered integration,
`{slug, name, source, active}` - `source` is `wordpress.org` only for a row whose
update-transient id is `w.org/plugins/<slug>`, `companion` for the theme's own Pro
plugin - matched against `version_control.companion_plugin`, which is why it carries
no "Manual install" badge - else `external`) and `integrations`
(`{slug, name, active}`, from the `jkd-toolkit/demo_import/integrations` filter the
Integrations module answers - ONE row per slug, already collapsed, **minus the
`system` ones**: WPML and Polylang are the site's translation layer, not demo
content, so `declarableIntegrations()` keeps them out of both the picker and what
`build()` will accept). `build()`
re-validates the selected slugs against the live sets and returns the ones it left
out as `dropped`, so a pack never silently requires less than the author picked.

**Secrets never travel in a pack (the other hard rule).** `password` Theme Options
controls store a `SecretService` ciphertext bound to the SOURCE site's key. It
cannot decrypt on the target site, and a pack is a published artefact - so
`themeOptionsEntry()` strips every `password`-type control id before the
`theme_options` block is written (`secretOptionIds()`; Theme Options is a
Pro-bundle module, so it is resolved through a `class_exists` guard and a build
without it simply has no controls to strip). Never widen the `theme_options`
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

The Pro package layers a license-gated demo catalogue on top of the config
demos:

- `DemoDataHubClient` - license-token authorize -> grouped `/api/v1/customer/demo-data`
  -> single-use signed `/{id}/download`.
- `DemoCatalogService` - durable `jkd_toolkit_hubdata_demos` store + local thumbnail
  cache (`uploads/jkd-toolkit-demos`); read-only `grouped()`/`forType()`.
- `DemoDownloadService` - on Install, fetch the signed pack, cache it under
  `uploads/jkd-toolkit-demos/cache` for 24h, re-download on expiry.
- Seams (base side): `jkd-toolkit/demo_import/hub_catalog` (per type, merged into
  `getCatalog()` + `findEntry()`); `jkd-toolkit/demo_import/resolve_pack` (Hub demo ->
  local cached file, before the public-URL `downloadPack` fallback). Hub demos
  carry `requires_download` so the modal shows a "downloading" state and calls
  `POST /demo/download` before analyze. `POST /demo/refresh` (rate-limited)
  re-syncs the catalogue.

`required_plugins` entries are `string | { slug, name?, logo? }` - JkdToolkit bundles
NO plugin brand art; a logo URL is declared inline (starter demos) or supplied by
the Hub catalogue (`{slug,name,source}` -> generic Plug glyph, no logo).

## Deferred (not built yet)

- Final base/Pro feature split inside Demo Import.
