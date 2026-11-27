# jkdevstudio/jkd-toolkit-module-tools

## What it does

The Tools page of the toolkit admin app and the export/import engine behind it.
An admin downloads the toolkit's settings as a JSON file and restores them later
on the same theme. Each kind of setting is a "section" that a module registers
through a filter. The page also hosts the Diagnostics and White-Label tabs, whose
real content comes from Pro packages; without them the tabs show a locked
placeholder.

Bundles (`extra.jkd-toolkit.bundles`): `lite` (the JKD Theme Companion plugin) and
`pro`. It is not in the free theme or the bundled theme.

## Where it runs

- Admin screens: the toolkit app's Tools page (route `#/tools`, `ToolsPage.tsx`),
  tab "Import / Export" (`backup/ExportCard.tsx`, `ImportCard.tsx`,
  `ImportPreview.tsx`). It is a sidebar item, not a WP submenu.
- REST, under `/wp-json/jkd-toolkit/v1`: `GET /backup/export`,
  `POST /backup/import`.
- Abilities API: `jkd-toolkit/backup-export`, `jkd-toolkit/backup-import`.
- WP-CLI: `wp jkd-toolkit backup export [--sections=<list>]`.
- No front end, Customizer, editor, admin-ajax or cron code.

## Data it stores

Nothing of its own. An import writes through each section's own `import`
callback:
- `theme_options` - Theme Options values (registered only when the Theme Options
  module is bound), written in coerce mode through `ThemeOptionsStorage::write()`;
- `customizer` - Customizer values through `CustomizerService::importValues()`
  (registered when the theme declares Customizer fields).

Exports leave out secret fields (password and sensitive controls). The export
file is built in the browser and saved by the user; the server keeps no copy.

## Network requests

None.

## Security

- `GET /backup/export`: `checkNonce` (`edit_theme_options`); core checks the REST
  cookie nonce.
- `POST /backup/import`: `checkSiteAdmin` (`manage_options`).
- Neither route is license-gated, but sections other than `theme_options` and
  `customizer` are dropped unless a license gate is bound and active.
- `sections` is split on commas, each entry passed through `sanitize_key()` and
  kept only if it is a registered section.
- Import validation: the body must be a JSON object with a `_meta` object whose
  `theme_slug` equals the active parent theme (`get_template()`), and at least one
  registered section must be present; otherwise 422. A different toolkit version
  or unknown top-level keys produce warnings only.
- Abilities: `backup-export` requires `edit_theme_options`, `backup-import`
  `manage_options` (as the REST import). Both run the same validation and the same
  license rule as REST (`BackupService::licensed()`: without an active license only
  `theme_options` and `customizer`). `wp jkd-toolkit backup export` applies the same
  rule.
- The app renders section names and warnings as React text.

## Hooks

Offered to other code:
- `jkd-toolkit/backup/sections` (filter) - register a section:
  `$sections['key'] = ['label' => ..., 'export' => callable(): array,
  'import' => callable(array $data)]`.

Adds:
- `jkd-toolkit/register_modules` - bindings, REST routes, abilities, CLI.
- `jkd-toolkit/backup/sections` - the `theme_options` and `customizer` sections.

Other sections come from other packages: `settings` (Pro `module-pro-bridge`),
`integrations` (`module-integrations`), `fonts_library` (`module-fonts-library`).

## Translations

Text domain `jkd-toolkit` (PHP and the React components), including the server
validation messages in `BackupService` and `BackupRestController`.

## Files

- `bootstrap.php` - bindings, the two sections, REST routes, abilities, CLI.
- `src/Services/BackupService.php` - section registry, export, validation, import.
- `src/Services/Rest/BackupRestController.php` - REST handlers and the license
  filter.
- `src/Abilities/BackupAbilities.php`, `src/Cli/BackupCli.php`.
- `resources/js/ToolsPage.tsx` - tabs.
- `resources/js/backup/`, `resources/js/useBackup.ts` - Import / Export UI and hook.
