# jkdevstudio/jkd-toolkit-core-app

## What it does

The shared classes of every build that runs the toolkit's admin app. It holds the
`License`, `AI`, `Abilities`, `Templates`, `ThemeOptions` and `Notices` facades, the
REST controller base the app's modules extend, the public Hub readers and the Hub
outage guard, the log, secret encryption, the Pro plugin helpers and the module
registration pass. It has no admin screen of its own.

Bundles (`extra.jkd-toolkit.bundles`): `bundled`, `lite` (the JKD Theme Companion
plugin) and `pro`. The free theme (`base`) does not ship it, so code the free theme
can run guards these classes with `class_exists()`.

## Where it runs

- Every request: the Hub outage guard on the WordPress HTTP API, and the module
  registration on `jkd-toolkit/register_modules`.
- Front end: the facades, `DemoOverride` (`?jkd_demo[...]` overrides, only when the
  `demo_query_overrides` preference is on), `InstanceCss`, `Templates::render()` and
  the `RegistrySnapshot` cache that Theme Options and Blocks use.
- Admin: `admin_init` copies pending theme / Pro plugin updates into the
  notifications inbox.
- REST: `/ping`, `/nonce`, `/notices`, `/notices/dismiss`, `/customizer/reset`
  under `/wp-json/jkd-toolkit/v1/`.
- Abilities API (WordPress 6.9+): `jkd-toolkit/customizer-get`,
  `jkd-toolkit/customizer-save`, and abilities declared through `Abilities::register()`.
- WP-CLI: `wp jkd-toolkit customizer get|save`.
- Uninstall: deletes the Hub cache transients.

## Data it stores

- Transient `jkd_toolkit_public_catalog_integrations`: the public Hub integrations
  catalogue as `{value, fresh_until}`; fresh for 6 hours, kept a week longer as the
  fallback for a failed fetch.
- Option `jkd_toolkit_public_integrations_assets`: ETag, SHA-256 and file extension of
  each cached integration thumbnail. The images are files in
  `wp-content/uploads/<theme-slug>/integrations/`; an SVG is written only after
  `Support\SvgSanitizer` cleaned it, and is not cached when it cannot be.
- Transient `jkd_toolkit_thumb_fail_<md5>`: a thumbnail URL that failed, not asked
  again for an hour.
- Site transient `jkd_toolkit_hub_unavailable`: `timeout` or `down` for 15 minutes
  after the Hub failed to answer.
- Log file `wp-content/uploads/<theme-slug>/logs/jkd-toolkit.log`, rotated to
  `jkd-toolkit.log.old` at 2 MB. Transients `jkd_toolkit_log_seen_<md5>` (one hour,
  so an identical record is written once per hour) and `jkd_toolkit_log_counts`
  (record counts for System Info, one day).
- User meta `JkdToolkit_dismissed_<notice id>`: the time a user dismissed an admin
  notice.
- Transients `jkd_ai_<hash>`: AI answers, only when the caller passes `cache`
  (one day by default).
- `RegistrySnapshot` stores one transient per caller-supplied key (one day), holding
  a registry's front-end data and a code-version stamp.
- `SecretService` stores nothing itself. It encrypts secret Theme Options values
  (prefix `jkdenc:v1:`) with a key derived from `wp_salt('secure_auth')`.
- Read only: option `<source_id or slug>_preferences` (`demo_query_overrides`), the
  `update_themes` / `update_plugins` site transients.

## Network requests

All to `https://hub.jkdevstudio.com` unless noted.

- `GET /api/v1/integrations?source_id=<id>`: when the integrations module builds its
  catalogue and the cached copy is stale (6 hours, or 15 minutes after a failure).
  Sends only the theme's public `source_id`. Timeout 5 seconds.
- The integration thumbnail URLs from that catalogue, fetched when the catalogue is
  rebuilt (`If-None-Match` with the stored ETag, timeout 30 seconds).
- `VerifiedDownload` / `VerifiedInstall`: `download_url()` of a signed Hub package
  when a user installs the Pro plugin or a Hub integration. When a SHA-256 is given
  the file is checked against it before it reaches the upgrader; with no checksum
  (empty or null) `installVerified()` hands the URL to the upgrader unchecked.
- `PluginUpgrade::run()`: WordPress's own plugin upgrader, from the package URL in
  the `update_plugins` transient, when a user clicks an update.
- `PublicHubReader` is the base class other packages' public readers extend; it sends
  a no-auth GET with only what the caller puts in the URL.
- `HubCircuitBreaker` makes no requests. While open it answers Hub requests with a
  `WP_Error`; a REST write or a WP-CLI command still gets one real attempt.

## Security

- `GET /ping`: public, returns a timestamp.
- `GET /nonce`: logged-in user; returns a fresh `wp_rest` nonce.
- `GET /notices`, `POST /notices/dismiss`, `POST /customizer/reset`: capability
  `edit_theme_options` (`checkNonce`); the `wp_rest` nonce is checked by WordPress
  REST cookie authentication. `notice_id` must be a non-empty string; characters other than letters, digits,
  `_ - . :` are removed before it becomes part of the user meta key.
- `AppRestController` adds `checkLicensed` (active license when a license gate is
  passed), `checkNotMarketplaceTier` and `checkSiteAdmin` (`manage_options`) for the
  modules' routes.
- Abilities default to `edit_theme_options`; ids under `jkd-toolkit/` are refused
  for outside callers, and `meta.public` is removed so MCP stays behind the toolkit's
  own gates.
- `DemoOverride` reads `$_GET['jkd_demo']` without a nonce (read-only, front end
  only, off by default). Each value is coerced to its control type and sanitized
  (`sanitize_text_field`, `sanitize_hex_color`, `esc_url_raw`, choice allowlists).
- `ProPlugin::activateUrl()` returns a nonce'd activate link only for users with
  `activate_plugins`.
- `Templates` loads only registered `.php` / `.html` paths without `..`.

## Hooks

- Filter `jkd-toolkit/license/active`: answered by the License module; `License::isActive()` reads it.
- Filter `jkd-toolkit/ai/features`: reusable AI features for `AI::feature()`.
- Filter `jkd-toolkit/abilities/declared`: abilities from `Abilities::register()`.
- Filter `jkd-toolkit/templates/sources`: extra template sources for `Templates`.
- Filter `jkd-toolkit/config.links.<key>`: one app link before `{source_id}` is filled in.
- Filter `jkd-toolkit/links/resolved`: this package adds `customers_hub`, `support_policy`, `upgrade`, `roadmap`.
- Filter `jkd-toolkit/theme_options/register`: `ThemeOptions::registerJson()` adds JSON-defined controls at priority 18.
- Action `jkd-toolkit/log/recorded`: fired for each new log record.
- Action `jkd-toolkit/config/schema`: adds the license and version-control config keys.
- Action `jkd-toolkit/caches/invalidate`: clears the integrations catalogue and its thumbnails.
- `pre_http_request` / `http_api_debug`: the Hub outage guard.
- `cli_init`, `wp_abilities_api_categories_init`, `wp_abilities_api_init`: the CLI and ability registries.

## Translations

Text domain `jkd-toolkit`. The admin notice texts in `NoticeService` and the REST
error messages are translated.

## Files

- `bootstrap.php`: container bindings, REST routes, module registration, uninstall step.
- `src/{AI,AiException,Abilities,License,Notices,Templates,ThemeOptions,DemoOverride}.php`: facades.
- `src/Api/`: `AppRestController`, `CoreRestController`, `AbilityRegistry`, `Rest/CustomizerRestController`.
- `src/Abilities/CustomizerAbilities.php`, `src/Cli/`: Customizer abilities and CLI command, CLI registry.
- `src/Admin/`: `AvailableModulesRegistry`, `AppLinks`.
- `src/Config/AppConfigSchema.php`: app-only config keys and studio links.
- `src/Controls/`: `InstanceCss` (per-element CSS), `OldNames` (pre-1.5 class aliases).
- `src/Services/`: log, secrets, notices, Hub readers, circuit breaker, thumbnail cache, uploads paths.
- `src/Support/`: Pro plugin, plugin state / install / upgrade helpers, registry snapshot, update transient reader, SVG sanitizer, contracts.
