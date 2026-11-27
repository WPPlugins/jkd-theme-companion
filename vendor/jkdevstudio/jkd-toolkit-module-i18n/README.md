# jkdevstudio/jkd-toolkit-module-i18n

## What it does

The shared part of the toolkit's bridge to WPML and Polylang. It does not
translate interface strings. It collects the keys of saved values that should be
translatable (Custom Fields meta, Theme Options and Customizer values) so the two
per-plugin packages, `module-i18n-wpml` and `module-i18n-polylang`, can hand them to
the translation plugin. It also tells the admin app which translation plugin is
running.

Bundles (`extra.jkd-toolkit.bundles`): `lite` (the JKD Theme Companion plugin) and
`pro`. It is not in the free theme or the bundled theme.

## Where it runs

- Admin screens: adds `i18n_plugin` (`'wpml'`, `'polylang'` or `null`) to the admin
  app's boot payload through `jkd-toolkit/admin/bootstrap_data`; the Theme Options
  translation badge reads it.
- Wherever the per-plugin packages read the sources (WPML config load, Polylang
  admin requests), the three filters below run.
- Abilities API: `jkd-toolkit/i18n-status` (read-only).
- No REST routes of its own, no front-end output, no admin-ajax, cron or WP-CLI.

## Data it stores

Nothing.

## Network requests

None.

## Security

- Ability `jkd-toolkit/i18n-status`: `edit_theme_options`. It takes no input and
  returns `{multilingual, wpml, polylang, locale}`.
- The boot payload value is a fixed string or null.
- Plugin detection reads constants and classes only: WPML through `ICL_SITE_ID`
  or the `SitePress` class, Polylang through `POLYLANG_VERSION`.

## Hooks

Offered to other code (filters, each starting from `[]`):
- `jkd-toolkit/i18n/custom_fields` - `[meta_key => action]` for post meta.
- `jkd-toolkit/i18n/custom_term_fields` - `[meta_key => action]` for term meta.
- `jkd-toolkit/i18n/admin_texts` - `[option => [namespace => [keys]]]`.
- `action` is `translate`, `copy`, `copy-once` or `ignore`.
- `\JkdToolkit\I18n::wpmlActive()` / `::polylangActive()` - detection facade.

Adds:
- `jkd-toolkit/admin/bootstrap_data` - the `i18n_plugin` value. A plugin counts
  only when its integration toggle (`integrations.wpml` / `integrations.polylang`
  in `<slug>_settings`, default on) is on.
- `jkd-toolkit/i18n/admin_texts` (priority 11) - adds the translatable Customizer
  field ids under `<slug>_settings` > `customizer`.
- `jkd-toolkit/register_modules` - binds and registers the ability.

Contributors elsewhere: Custom Fields (Pro) answers the two meta filters; Theme
Options answers `admin_texts` at priority 10.

## Translations

Text domain `jkd-toolkit`.

## Files

- `bootstrap.php` - boot payload filter, ability, Customizer admin-texts.
- `src/I18n.php` - the `\JkdToolkit\I18n` detection facade.
- `src/Modules/I18n/TranslationSources.php` - runs the three filters.
- `src/Abilities/I18nAbilities.php` - the `i18n-status` ability.
