# jkdevstudio/jkd-toolkit-module-info

## What it does

The System Info page of the toolkit admin app. It lists the theme, toolkit,
WordPress, server and PHP limit values a support request needs, shows which parts
of the install are present (theme, JKD Theme Companion, Pro plugin), and shows the
toolkit's own log file with a viewer and a download. Other modules can add blocks
to the list through a filter.

Bundles (`extra.jkd-toolkit.bundles`): `bundled`, `lite` (the JKD Theme Companion
plugin) and `pro`. It is not in the free theme.

## Where it runs

- Admin screens: the toolkit app's System Info page (route `#/info`,
  `InfoPage.tsx`, with `LogsCard.tsx`). It is a sidebar item, not a WP submenu.
- REST, under `/wp-json/jkd-toolkit/v1`: `GET /info`, `GET /logs`,
  `GET /logs/download`.
- `InfoService` is also used by `module-ai` for the `jkd-toolkit/get-status`
  ability and `wp jkd-toolkit status`.
- No front end, Customizer, editor, admin-ajax or cron code.

## Data it stores

Nothing. It reads:
- `ini_get()` values, PHP/WordPress/database versions, `$_SERVER['SERVER_SOFTWARE']`,
  `WP_DEBUG`, `WP_MEMORY_LIMIT`, whether the uploads directory is writable, and
  whether some PHP extensions are loaded;
- the toolkit log `wp-content/uploads/<theme-slug>/logs/jkd-toolkit.log`, written
  and rotated at 2MB by core-app `LogService` (not by this package).

## Network requests

None. "Copy system info" copies the report to the user's clipboard in the
browser; nothing is sent anywhere.

## Security

- All three routes: `permission_callback` = `checkNonce` (`edit_theme_options`);
  core checks the REST cookie nonce. Not license-gated. The routes take no
  parameters.
- `SERVER_SOFTWARE` goes through `wp_unslash()` and `sanitize_text_field()`.
- `GET /logs` returns a summary and the last 300 records as JSON. The log path is
  returned relative to `wp-content`.
- `GET /logs/download` streams the file through `rest_pre_serve_request` with
  `Content-Type: text/plain` and `Content-Disposition: attachment`; the filename
  is built from the date only.
- The app renders every value and log record as React text, never as HTML.

## Hooks

Offered to other code:
- `jkd-toolkit/info/blocks` (filter, 1 arg) - the keyed block map
  `[id => ['id', 'label', 'rows' => [['label', 'value', 'status'?, 'tooltip'?]]]]`.
  `status` is `ok`, `warning` or `inactive`. Blocks without `id`, `label` or a
  `rows` array are dropped. No package hooks it today.

Adds:
- `jkd-toolkit/register_modules` - bindings and REST routes.
- `rest_pre_serve_request` - only during a `GET /logs/download` request.

## Translations

Text domain `jkd-toolkit` (PHP and the React components).

## Files

- `bootstrap.php` - bindings and REST routes.
- `src/Modules/Info/InfoModule.php` - presence marker (slug `info`).
- `src/Services/InfoService.php` - builds the Environment, Server and PHP limits
  blocks and runs the filter.
- `src/Services/Rest/InfoRestController.php` - `GET /info`.
- `src/Services/Rest/LogsRestController.php` - `GET /logs`, `GET /logs/download`.
- `resources/js/InfoPage.tsx`, `LogsCard.tsx` - the page and the log viewer.
- `resources/js/useInfo.ts`, `useLogs.ts` - data hooks.
