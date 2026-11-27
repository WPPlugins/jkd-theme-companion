# jkdevstudio/jkd-toolkit-module-changelog

## What it does

Shows release notes and simple updates on the toolkit's Version Control page. It
reads the theme's and the Pro plugin's release notes from a public Hub feed, reads
the JKD Theme Companion's notes from that plugin's own `readme.txt`, and, where the
Pro version-control module is absent, offers one-click updates for the theme and
the companion through WordPress's own upgraders.

Bundles (`extra.jkd-toolkit.bundles`): `lite` (the JKD Theme Companion plugin) and
`pro`. It is not in the free theme or the bundled theme.

## Where it runs

- Admin screens: the toolkit app's Version Control page (route `#/version-control`,
  `VersionControlPage.tsx`): Changelog tab, Updates tab (`NativeUpdatesTab.tsx`
  when the Pro `version-control` module is absent), Rollback tab (Pro only).
- REST, all under `/wp-json/jkd-toolkit/v1`: `GET /changelog`,
  `POST /changelog/refresh`, `GET /changelog/lite`, `GET /updates/native`,
  `POST /updates/native/run`.
- Abilities API: `jkd-toolkit/changelog-get` (read-only).
- WP-CLI: `wp jkd-toolkit changelog get`.
- No front end, Customizer, editor, admin-ajax or cron code.

## Data it stores

- Transient `jkd_toolkit_changelog`: `{value, fresh_until}`, where `value` is the
  list of releases `{type, version, published_at, changelog: [{type,
  description}]}`. Fresh for 12 hours; kept one more week as a fallback for Hub
  outages; marked fresh for 15 minutes after a failed fetch. Deleted on uninstall.
- It reads, but does not write, WordPress's `update_themes` and `update_plugins`
  site transients and the companion's `readme.txt`.

## Network requests

- `GET https://hub.jkdevstudio.com/api/v1/releases/{source_id}/changelog` (5 second
  timeout, standard WordPress HTTP headers). `source_id` is the theme's public
  product id from `jkd.config.php`; nothing else is sent. No request when
  `source_id` is empty. Made when:
  - `GET /changelog` runs on a cold cache (the Version Control page load);
  - the user clicks Refresh (`POST /changelog/refresh`; a failed fetch keeps the
    last good copy);
  - the ability or the WP-CLI command runs on a cold cache.
- `POST /updates/native/run` (a user click on "Update to x.y") runs
  `Theme_Upgrader::upgrade()` for the active parent theme or
  `Plugin_Upgrader::bulk_upgrade()` (through core-app `PluginUpgrade`) for
  `jkd-theme-companion/jkd-theme-companion.php`. WordPress downloads the package
  URL recorded in its update transient (wordpress.org for these items).
- `GET /changelog/lite` and `GET /updates/native` make no request.

## Security

- `GET /changelog`, `POST /changelog/refresh`, `GET /changelog/lite`,
  `GET /updates/native`: `permission_callback` = `checkNonce`
  (`edit_theme_options`); core checks the REST cookie nonce. Not license-gated.
- `POST /updates/native/run`: `checkNonce`, then the handler also requires
  `update_themes` (target `theme`) or `update_plugins` (any other target) and
  returns 403 otherwise. `target` is read through `sanitize_text_field()`; only
  `theme` and `plugin` do anything.
- Ability: `edit_theme_options`.
- Output: release text is rendered by React as text, never as HTML.

## Hooks

Adds:
- `jkd-toolkit/register_modules` - bindings, REST routes, ability, CLI.
- `jkd-toolkit/register_uninstall` - deletes the transient.

Offers no hooks of its own.

## Translations

Text domain `jkd-toolkit` (PHP and the React components).

## Files

- `bootstrap.php` - bindings, REST routes, ability, CLI, uninstall.
- `src/Modules/Changelog/ChangelogModule.php` - presence marker (slug `changelog`),
  `refresh()`, payload unwrapping.
- `src/Modules/Changelog/ChangelogService.php` - Hub fetch and cache (extends
  core-app `PublicHubReader`).
- `src/Modules/Changelog/LiteChangelogReader.php` - parses the companion's
  `readme.txt` "== Changelog ==" section.
- `src/Modules/Changelog/NativeUpdatesService.php` - update status and native
  upgrades.
- `src/Modules/Changelog/Rest/` - `ChangelogRestController`,
  `NativeUpdatesRestController`.
- `src/Abilities/ChangelogAbilities.php`, `src/Cli/ChangelogCli.php`.
- `resources/js/VersionControlPage.tsx`, `NativeUpdatesTab.tsx` - the page.
- `resources/js/useChangelog.ts`, `useNativeUpdates.ts` - data hooks.
