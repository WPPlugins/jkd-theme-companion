# jkdevstudio/jkd-toolkit-module-demo-import-pages

## What it does

Turns on the `pages` content type of the toolkit's demo importer, so the catalogue
lists single pages and the admin app shows the Pages gallery. It holds no import or
export code: the catalogue read, the pack importer and every REST route live in
`jkdevstudio/jkd-toolkit-module-demo-import`, which this package requires.

Bundles (`extra.jkd-toolkit.bundles`): `lite` (the JKD Theme Companion plugin) and
`pro`. It is not in `base` (the free theme) or `bundled`. The folder is `pro`, but
the package carries no license check.

## Where it runs

Only during the toolkit's module registration (`jkd-toolkit/register_modules`). It
has no front-end output, admin screen, REST route, AJAX action, cron event or WP-CLI
command of its own. The Pages gallery and the page import are served by the base
demo-import module.

## What it registers

- `JkdToolkit\Demo\Pages\PagesModule`, an empty class bound in the container. The
  toolkit's `AvailableModulesRegistry` reports it under the slug
  `demo_import_pages`, which shows the Pages item in the Demo Import menu.
- The `pages` type in the shared `JkdToolkit\Demo\DemoTypeRegistry`, with
  `acceptsPlugins = true` (page entries may list required plugins and
  integrations). This only happens when the base module bound the registry.

How a page import behaves (content and media only, no site settings, widgets,
menus, templates, fonts or required plugins) is code in the base module
(`PackImportService::scopePack()`), not in this package.

## Data it stores

Nothing.

## Network requests

None.

## Security

No entry points of its own. Page imports go through the base module's REST routes,
which require `edit_theme_options`.

## Hooks

- Adds a callback on `jkd-toolkit/register_modules` (priority 10).
- Offers no hooks.

## Translations

No translatable strings.

## Files

- `bootstrap.php`: guarded by `\JkdToolkit\Bootstrap::beginModule('demo-import-pages')`
  (runs once per request, skipped under unit tests and outside WordPress); binds the
  marker and registers the type.
- `src/Demo/Pages/PagesModule.php`: the presence marker.
