# jkdevstudio/jkd-toolkit-module-integrations

## What it does

Collects the integrations a theme or plugin declares, works out the state of each one
(active, inactive, needs a plugin, not installed, locked) and stores the on/off flag a
site owner sets. It also lists the public integrations catalogue of the theme's product
on the Hub, installs integrations that are free wordpress.org plugins, and renders the
Integrations page of the admin app. No integration is declared by the package itself.

Bundles (`extra.jkd-toolkit.bundles`): `lite` (the JKD Theme Companion plugin) and `pro`.
It is not in the free theme (`base`) or the `bundled` build. Hub packages that need a
license install through the separate Pro package `module-integrations-hub`.

## Where it runs

- Every request (front end and admin): `init` priority 20 builds the registry from the
  `jkd-toolkit/integrations/register` filter. Building it reads the public catalogue
  (cached, see below).
- Every request: a `plugins_api` filter that answers `plugin_information` for required
  plugins marked as not on wordpress.org, so WordPress core does not ask
  api.wordpress.org about them.
- Admin app: the `/integrations` page (`resources/js/IntegrationsPage.tsx`).
- REST, under `/wp-json/jkd-toolkit/v1/`: see Security.
- Abilities API: `jkd-toolkit/integrations-list`, `-toggle`, `-install`, `-remove`.
- WP-CLI: `wp jkd-toolkit integrations list` and `wp jkd-toolkit integrations toggle <slug> [--on|--off]`.
- Plugin activation: on an Envato (marketplace) license, an `activate_<plugin>` hook
  stops activation of an integration plugin distributed from the Hub that the license
  does not include (`wp_die()` with a message).
- Backup: adds an `integrations` section to Export / Import Data.
- Demo import: answers the two demo-import filters listed under Hooks.

## Data it stores

- Option `<theme slug>_settings` (the toolkit's single settings row):
  - `integrations.<slug>`: bool, the on/off flag of each integration.
- Transient `jkd_toolkit_plugin_install_<key>`: install progress (`phase`, `updated_at`,
  error details) for 10 minutes. Keys are `integration_<slug>` and `integration_dep_<slug>`.
- Transient `jkd_toolkit_intg_icon_<md5>`: the wordpress.org icon URL of a required
  plugin, or a "none" marker, for 1 week.
- Transient `jkd_toolkit_integrations_refresh_throttle`: set for 120 seconds after a
  manual refresh.
- Through `JkdToolkit\Services\PublicCatalogClient` (package `jkd-toolkit-core-app`):
  transient `jkd_toolkit_public_catalog_integrations` (the catalogue, fresh for 6 hours,
  kept up to a week as a fallback), option `jkd_toolkit_public_integrations_assets`
  (ETag / hash per cached image) and image files under `uploads/<theme slug>/integrations/`.

## Network requests

- `GET https://hub.jkdevstudio.com/api/v1/integrations?source_id=<id>`. Sends only the
  theme's public `source_id`, no domain, license or user data. Made when the registry
  is built and the cached catalogue is older than 6 hours (so on an ordinary page
  load), or when a user clicks Refresh. After a failed request the last good copy is
  served and the next try waits 15 minutes.
- The catalogue's image URLs, downloaded when the catalogue is rebuilt, to serve them
  from the uploads folder.
- api.wordpress.org `plugins_api` (`plugin_information`, icons only) for each required
  plugin's icon, when the status list is built (page load of the Integrations page,
  ability, CLI, demo import). Cached for a week, failures included.
- wordpress.org plugin downloads (via `plugins_api` and the WordPress upgrader) when a
  user installs a wordpress.org integration, when the `integrations-install` ability
  runs, or when a demo import needs a missing plugin.

## Security

- `GET /integrations`: `edit_theme_options`. The SPA sends the `wp_rest` nonce;
  WordPress cookie auth checks it.
- `POST /integrations/{slug}/toggle`: `edit_theme_options`, then refused with 403 for an
  integration the license does not include (`envato_license_limit`) or that the Hub
  does not link to the theme (`integration_unsupported`).
- Registered only when the Pro Hub package is absent:
  - `POST /integrations/{slug}/install`: same row check, plus `install_plugins`. Installs
    only integrations declared with `install.source = wp_org`; anything else gets 403.
  - `GET /integrations/{slug}/install/progress`: `edit_theme_options`.
  - `POST /integrations/{slug}/remove`: same row check, plus `delete_plugins`. Deletes
    only the integration's own plugin file, and only for an external integration whose
    plugin is on disk; anything else answers an error.
  - `POST /integrations/refresh`: `manage_options` (it fetches the catalogue on demand),
    throttled to once per 120 seconds.
- Abilities: list and toggle need `edit_theme_options`; install needs `install_plugins`;
  remove needs `delete_plugins`. `IntegrationsModule::toggle()` and `remove()` repeat the
  license row check, so abilities and WP-CLI cannot bypass it.
- Input: `slug` is `sanitize_key()`ed and must match `^[a-z0-9_-]+$`; `enabled` is a
  boolean. Descriptor URLs go through `esc_url_raw()`, versions through
  `sanitize_text_field()`, `install.plugin_slug` through `sanitize_key()`. A malformed
  descriptor is dropped with `_doing_it_wrong()`.
- Output: REST returns JSON; the React page renders text without raw HTML. The
  activation-guard message uses `esc_html__()`.

## Hooks

- `jkd-toolkit/integrations/register` (filter, applied): declare integrations.
- `jkd-toolkit/integrations/thumbnail/{slug}` (filter, applied): preview image for one integration.
- `jkd-toolkit/integrations/hub_confirmed` (filter, applied and answered): slugs the Hub
  links to the product; `null` while the Hub has never answered.
- `jkd-toolkit/integrations/status` (filter, applied): lets the Pro layer add update data
  to the status list.
- `jkd-toolkit/integrations/install_package` (filter, applied): the Pro layer installs a
  Hub package through it.
- `jkd-toolkit/integrations/refresh` (action, hooked): flushes the public catalogue.
- `jkd-toolkit/integrations/read_enabled` (filter, answered): `false` for an integration
  the Hub does not link to the theme.
- `jkd-toolkit/demo_import/integrations` and `jkd-toolkit/demo_import/ensure_integration`
  (filters, answered): describe and switch on the integrations a demo pack needs.
- `jkd-toolkit/backup/sections` (filter, answered): the `integrations` backup section.
- PHP facade `\JkdToolkit\Integrations::register(__FILE__, $args)` (reads the plugin
  header, also registers the plugin's `templates/` folder with `\JkdToolkit\Templates`)
  and `\JkdToolkit\Integrations::registerWpPlugin($slug, $args)`.

## Translations

Text domain `jkd-toolkit` (PHP `__()` and JS `@wordpress/i18n`).

## Files

- `bootstrap.php`: container bindings, REST routes, abilities, CLI, filters.
- `src/Integrations.php`: the public facade.
- `src/Modules/Integrations/IntegrationsModule.php`: registry build, state per card,
  toggle, install, remove, demo-import support, the `plugins_api` short-circuit.
- `src/Modules/Integrations/IntegrationsRegistrar.php`: validates descriptors and keeps them by slug.
- `src/Modules/Integrations/IntegrationDescriptor.php`: one validated integration.
- `src/Modules/Integrations/IntegrationsStorage.php`: the `integrations` and
  `integration_plugins` keys in `<slug>_settings`.
- `src/Modules/Integrations/ManagedPluginInstaller.php`: the installer from
  module-plugin-installer plus the progress transient and `deactivate()`.
- `src/Modules/Integrations/PublicCatalogSource.php`: turns the public catalogue into
  locked descriptors and answers `hub_confirmed`.
- `src/Modules/Integrations/PluginIconResolver.php`: wordpress.org icon lookup with cache.
- `src/Modules/Integrations/IntegrationVerifier.php`: checks the `JkdToolkit Integration: <slug>` plugin header.
- `src/Modules/Integrations/Rest/`, `Abilities/`, `Cli/`: thin adapters over the module.
- `resources/js/IntegrationsPage.tsx`, `resources/js/useIntegrations.ts`: the admin page and its data hook.

Design notes: `docs/modules/integrations.md` in the toolkit repository.
