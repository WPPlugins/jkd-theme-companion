# jkdevstudio/jkd-toolkit-module-i18n-wpml

## What it does

Connects the toolkit's translatable values to WPML. It lists WPML as a built-in
integration on the toolkit's Integrations page. When WPML is active and that
integration is on, it adds the keys collected by `module-i18n` to WPML's
configuration at run time through the `wpml_config_array` filter, so no file is
written.

Bundles (`extra.jkd-toolkit.bundles`): `lite` (the JKD Theme Companion plugin) and
`pro`. Requires `jkdevstudio/jkd-toolkit-module-i18n`.

## Where it runs

- Whenever WPML builds its configuration (`wpml_config_array`).
- Admin screens: the WPML card on the Integrations page (descriptor added through
  `jkd-toolkit/integrations/register`).
- Nothing runs unless WPML is detected (`ICL_SITE_ID` or the `SitePress` class)
  and the toggle `integrations.wpml` in `<slug>_settings` is on (default on).
- No REST routes, front-end output, admin-ajax, cron or WP-CLI.

## Data it stores

Nothing.

## Network requests

None. WPML is not on wordpress.org, so the integration descriptor marks it
`wporg => false`; the toolkit then skips WordPress core's wordpress.org lookup
for that required plugin.

## Security

- No user input. The configuration comes only from keys registered through the
  `module-i18n` filters by toolkit modules.
- Entries with an empty key, an empty action or the action `ignore` are dropped.
- Existing entries in the WPML config array are kept; the toolkit's are appended.

## Hooks

Adds:
- `jkd-toolkit/register_modules` - creates the provider when WPML is active.
- `wpml_config_array` - appends `custom-fields`, `custom-term-fields` and
  `admin-texts` entries in WPML's parsed-XML array shape.
- `jkd-toolkit/integrations/register` - the WPML integration descriptor (`type`
  built-in, `system` true so a demo never requires it, local `assets/wpml.png`
  thumbnail and logo).

Offers no hooks of its own.

## Translations

Text domain `jkd-toolkit` (the integration description).

## Files

- `bootstrap.php` - provider wiring and the integration descriptor.
- `src/Modules/I18n/Wpml/WpmlConfigProvider.php` - builds the WPML config array.
- `assets/wpml.png` - integration card image.
