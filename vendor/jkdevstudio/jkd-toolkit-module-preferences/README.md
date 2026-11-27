# jkdevstudio/jkd-toolkit-module-preferences

## What it does

The Preferences page of the toolkit admin app. It stores a small set of
toolkit-wide settings, lets other modules add their own settings to the same
page, and runs three maintenance actions: refresh downloaded data, rebuild the
generated CSS, and reset all toolkit data.

Bundles (`extra.jkd-toolkit.bundles`): `lite` (the JKD Theme Companion plugin) and
`pro`. It is not in the free theme or the bundled theme; a bundled theme shows a
locked placeholder for the page.

## Where it runs

- Admin screens: the toolkit app's Preferences page (route `#/preferences`,
  `PreferencesPage.tsx`, `CacheTools.tsx`, `DangerZone.tsx`). It is a sidebar
  item, not a WP submenu.
- REST, under `/wp-json/jkd-toolkit/v1`: `GET /settings`, `POST /settings`,
  `POST /reset-framework`, `POST /caches/invalidate`, `POST /css/regenerate`.
- Abilities API: `jkd-toolkit/caches-invalidate`.
- Settings are read by other modules (for example `cache_ttl` by the Pro Hub
  readers, `health_alerts_enabled` by Pro diagnostics) and by
  `Bootstrap::uninstall()` (`cleanup_on_uninstall`).
- No front end, Customizer, editor, admin-ajax, cron or WP-CLI code of its own.

## Data it stores

- Option `<source_id or slug>_preferences` (autoload off). This package registers:
  - `cache_ttl` - integer hours, 6 to 24, default 12;
  - `cleanup_on_uninstall` - bool, default false;
  - `demo_query_overrides` - bool, default false ("Demo preview links").
  Other modules' fields are stored in the same option (for example
  `health_alerts_enabled`, registered by Pro diagnostics).
- Transients, used as lock and throttle:
  `jkd_toolkit_caches_invalidate_lock` (120 s), `jkd_toolkit_caches_invalidate_throttle`
  (90 s), `jkd_toolkit_css_regenerate_lock` (60 s),
  `jkd_toolkit_css_regenerate_throttle` (15 s).
- The preferences option is deleted by core's `Bootstrap::purge()` (uninstall
  with `cleanup_on_uninstall` on, or Reset Data), after every module's cleanup.

## Network requests

None of its own. `POST /caches/invalidate` and the ability fire
`jkd-toolkit/caches/invalidate`; the modules that hook it may then call the Hub
(for example `module-announcements` re-fetches the news feed).

## Security

- `GET /settings`, `POST /settings`, `POST /caches/invalidate`,
  `POST /css/regenerate`: `permission_callback` = `checkNonce`
  (`edit_theme_options`); core checks the REST cookie nonce. Not license-gated.
- `POST /reset-framework`: `checkSiteAdmin` (`manage_options`). The app asks for a
  browser `confirm()` before calling it.
- Ability `caches-invalidate`: `edit_theme_options`.
- `POST /settings` sanitizing: fields declared in the schema are cast by type
  (`integer` clamped to `min`/`max`, `bool` cast, anything else
  `sanitize_text_field()`); internal keys are cast to the type of their default.
  Keys that are neither are dropped.
- Both maintenance actions refuse a second run while the lock is held (409) or
  inside the throttle window (429).

## Hooks

Offered to other code:
- `jkd-toolkit/preferences/register` (filter) - add a field descriptor
  `{id, type: integer|bool|string, group, label, description, default, min, max,
  step, unit, help}`.
- `jkd-toolkit/caches/invalidate` (action, fired) - each cache owner clears and
  re-fetches its own data.
- `jkd-toolkit/css/regenerate` (action, fired) - each owner of generated CSS drops
  its cache so the next front-end request builds it again.

Adds:
- `jkd-toolkit/register_modules` - bindings, REST routes, ability.
- `jkd-toolkit/preferences/register` - the three fields listed above.

## Translations

Text domain `jkd-toolkit` (PHP and the React components).

## Files

- `bootstrap.php` - bindings, REST routes, ability, the built-in fields.
- `src/Modules/Settings/SettingsModule.php` - schema, read and save of the option
  (presence marker for slug `preferences`).
- `src/Modules/Settings/Rest/PreferencesRestController.php` - `/settings`,
  `/reset-framework`.
- `src/Api/Rest/CachesRestController.php` - `/caches/invalidate`,
  `/css/regenerate`.
- `src/Abilities/CachesAbilities.php` - the `caches-invalidate` ability.
- `resources/js/PreferencesPage.tsx`, `CacheTools.tsx`, `DangerZone.tsx` - the page.
- `resources/js/useSettings.ts` - data hook.
