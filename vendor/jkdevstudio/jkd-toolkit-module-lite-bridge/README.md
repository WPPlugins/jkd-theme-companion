# jkdevstudio/jkd-toolkit-module-lite-bridge

## What it does

A marker package for the JKD Theme Companion plugin. It binds one empty class,
`JkdToolkit\Modules\LiteBridge\LiteBridgeModule`, into the toolkit's service container.
Other code reads its presence as "the JKD Theme Companion is active": the available-modules
list reports the slug `lite_bridge` when the class is bound, and the admin app uses that
for things such as system info, the changelog source and dashboard hints. The package
has no feature of its own and no user-facing output.

Bundles (`extra.jkd-toolkit.bundles`): `lite` only. It must not ship in `pro` (a Pro
install would then report the free companion as active) and is listed as exempt from
`pro` in `tools/list-tiers.php`. It does not change the edition: a site running only
the companion stays on edition `base`.

## Where it runs

- On the `jkd-toolkit/register_modules` action (fired while the toolkit boots on
  `after_setup_theme`), it calls `$container->singleton(LiteBridgeModule::class, ...)`.
- Nothing else. No front-end, admin screen, Customizer, editor, REST, AJAX, cron or
  WP-CLI code, and no JS.
- `bootstrap.php` returns early outside WordPress (`ABSPATH` not defined) and when
  another copy of the package already claimed the module
  (`\JkdToolkit\Bootstrap::beginModule('lite-bridge')`).

## Data it stores

Nothing.

## Network requests

None.

## Security

No entry points: no REST route, AJAX action, admin-post action or form. It reads no
input and prints no output.

## Hooks

- `jkd-toolkit/register_modules` (action, hooked, priority 10): binds the marker class.
- It adds no hooks of its own for other code.

The rule that the companion and the Pro Companion never run together does not live
here. The companion plugin deactivates itself when the Pro bridge class
(`JkdToolkit\Modules\ProBridge\ProBridgeModule`) is loadable, and the Pro bridge
deactivates the companion on `admin_init`. See `docs/modules/lite-bridge.md`.

## Translations

None. The package has no translatable strings.

## Files

- `bootstrap.php`: binds the marker on `jkd-toolkit/register_modules`.
- `src/Modules/LiteBridge/LiteBridgeModule.php`: the empty marker class.
- `composer.json`: package metadata; `extra.jkd-toolkit.bundles` is `["lite"]`.

Design notes: `docs/modules/lite-bridge.md` in the toolkit repository.
