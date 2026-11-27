# jkdevstudio/jkd-toolkit-module-i18n-polylang

## What it does

Connects the toolkit's translatable values to Polylang. It lists Polylang as a
built-in integration on the toolkit's Integrations page. When Polylang is active
and that integration is on, it writes a `wpml-config.xml` file (the format
Polylang reads) from the keys collected by `module-i18n`, and adds the toolkit's
"copy" post meta keys to Polylang's meta sync list.

Bundles (`extra.jkd-toolkit.bundles`): `lite` (the JKD Theme Companion plugin) and
`pro`. Requires `jkdevstudio/jkd-toolkit-module-i18n`.

## Where it runs

- Admin requests: on `admin_init` it compares a signature of the collected keys
  with the stored one and rewrites the file only when they differ.
- Polylang post sync: the `pll_copy_post_metas` filter.
- Admin screens: the Polylang card on the Integrations page (descriptor added
  through `jkd-toolkit/integrations/register`).
- Nothing runs unless `POLYLANG_VERSION` is defined and the toggle
  `integrations.polylang` in `<slug>_settings` is on (default on).
- No REST routes, front-end output, admin-ajax, cron or WP-CLI.

## Data it stores

- Option `jkd_toolkit_pll_config_signature` (autoload off): `{sources, file}`, a
  sha1 of the collected keys (skip rewriting an unchanged file) and the md5 of the
  file written.
- File `wpml-config.xml` in `PLL_LOCAL_DIR`, or `wp-content/polylang/` when that
  constant is not defined. Written through `WP_Filesystem`.
- Uninstall deletes the option, and the file when its md5 still matches the one the
  toolkit wrote (a file someone edited since is left alone).

## Network requests

None.

## Security

- No user input. The file content comes only from keys registered through the
  `module-i18n` filters by toolkit modules.
- Every key and action is escaped with `htmlspecialchars(..., ENT_QUOTES | ENT_XML1)`
  before it goes into the XML.
- The `admin_init` callback has no capability check of its own; it writes only
  when the collected keys change. A filesystem failure is ignored and the
  signature is not saved, so the next admin request tries again.

## Hooks

Adds:
- `jkd-toolkit/register_modules` - creates the provider when Polylang is active.
- `admin_init` - `PolylangConfigProvider::maybeWriteConfigFile()`.
- `pll_copy_post_metas` - adds meta keys whose action is `copy` (always) or
  `copy-once` (only when the post is created, not on later syncs).
- `jkd-toolkit/integrations/register` - the Polylang integration descriptor
  (`type` built-in, `system` true so a demo never requires it, local
  `assets/polylang.png` thumbnail).

Offers no hooks of its own.

## Translations

Text domain `jkd-toolkit` (the integration description).

## Files

- `bootstrap.php` - provider wiring and the integration descriptor.
- `src/Modules/I18n/Polylang/PolylangConfigProvider.php` - file write and meta
  sync.
- `src/Modules/I18n/ConfigXmlWriter.php` - renders the XML and the signature.
- `assets/polylang.png` - integration card image.
