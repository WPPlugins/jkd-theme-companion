# jkdevstudio/jkd-toolkit-module-admin-shell

## What it does

Hosts the toolkit's React admin app inside wp-admin. It adds the top-level admin
menu and its submenus, prints the mount node, enqueues the built app, and passes
the app its start-up data as `window.__JKD_TOOLKIT__`. It also keeps a per-user list
of dismissed promo blocks. The pages themselves come from the other module packages;
this package owns none.

Bundles (`extra.jkd-toolkit.bundles`): `bundled`, `lite` (the JKD Theme Companion
plugin) and `pro`. The free theme on its own does not ship it and has no admin app.

## Where it runs

- Admin only. No front-end, Customizer, editor, AJAX, cron or WP-CLI code.
- `admin_menu`: `AdminPage::addMenuPage()` adds the top-level page (slug
  `jkd-toolkit`, position 59, label = theme name, plus " Pro" in the Pro edition).
  `SubPageRegistry::registerSubPages()` (priority 11) adds Dashboard, Theme Options,
  Fonts Library and Demo Import, plus anything other modules add through
  `jkd-toolkit/admin/subpages`. Every submenu prints the same mount node with a
  different start route.
- `admin_enqueue_scripts`: on the toolkit's own screens only (hook suffix contains
  `jkd-toolkit`), `AssetManager::enqueue()` loads the app script and stylesheet from
  `assets/dist/` (Vite manifest `assets/dist/manifest.json`), sets script translations,
  calls `wp_enqueue_editor()` for the editor control, and localizes the start-up data.
  On every admin screen it also adds small inline styles to the core `admin-menu`
  stylesheet: the menu icon mask (for an SVG icon) and, without the License module,
  the Upgrade submenu tint.
- `script_loader_tag`: adds `type="module"` to the app script.
- `admin_head`: prints the React refresh preamble, only while the Vite dev server is used.
- REST: `POST /wp-json/jkd-toolkit/v1/dismissals`.

## Data it stores

- User meta `jkd_toolkit_dismissed`: a list of up to 50 dismissed promo keys for that
  user. Each key matches `^[a-z0-9][a-z0-9-]{0,39}$`. Keys never expire. The uninstall
  step `dismissals` deletes this meta for all users.
- No options or transients of its own. The start-up data reads (never writes) the
  theme config, the `update_themes` site transient, plugin state and the dismissed list.

## Network requests

- None to remote hosts from this package's own code.
- When the consumer defines `JKD_TOOLKIT_DEV` as true (a development constant), PHP
  opens a TCP connection to `127.0.0.1:5173` once per request (150 ms timeout) to see
  whether the Vite dev server runs. If it answers, the browser loads the app from
  `http://localhost:5173` instead of `assets/dist/`. Release builds do not define it.
- In the Pro build only, building the start-up data calls `ItemInfoService::getAll()`
  (module-hub-client), which requests `https://hub.jkdevstudio.com/api/v1/item/<source_id>`
  when its 12-hour transient is empty. This happens on a toolkit admin page load.

## Security

- The menu page and every submenu use the capability `edit_theme_options` (an entry
  added through the filter may set its own).
- `POST /dismissals`: permission callback `checkNonce`, which requires
  `edit_theme_options`; the `wp_rest` nonce is checked by WordPress REST cookie auth.
  Returns 401 when logged out and 400 when `key` is not a string or fails the pattern.
- The `page` query value used to pick a start route is read with
  `sanitize_text_field()` and must match `^[A-Za-z0-9_-]+$` and a registered slug.
- The mount template escapes its attributes with `esc_attr()` and its notice with
  `esc_html_e()`. The menu bubble count is cast to int.
- A theme's `menu_icon` SVG file is read from the parent theme folder and sent as a
  base64 `data:` URI; the code resizes its root element and does not sanitize the SVG
  further. It comes from the active theme, not from user input.
- The start-up data includes a `wp_rest` nonce and is printed with `wp_localize_script()`.

## Hooks

- `jkd-toolkit/admin/subpages` (filter, applied): add, change or remove submenus.
- `jkd-toolkit/admin/bootstrap_data` (filter, applied): other modules add keys to
  `window.__JKD_TOOLKIT__`. This package answers it with `customizer_pages`.
- `jkd-toolkit/admin/menu_bubble_count` (filter, applied): unread count shown as the
  menu bubble (module-notifications answers it).
- `jkd-toolkit/dashboard/edition_badge` (filter, applied): the sidebar edition badge.
- `jkd-toolkit/pro_teasers` (filter, applied and answered): locked-feature labels for
  the upgrade screen, shipped only without the License module.
- `jkd-toolkit/admin/vite_running` (filter, applied): forces the dev server check
  to true or false (used by tests).
- `jkd-toolkit/register_modules` (action, hooked): binds `AssetManager`, `AdminPage`,
  `SubPageRegistry`, `DismissalService`, `DismissalRestController`, and adds the route.
- `jkd-toolkit/register_uninstall` (action, hooked): the `dismissals` cleanup step.

## Translations

Text domain `jkd-toolkit`. PHP strings use `__()` / `esc_html__()`. The app's
script translations are registered for the `jkd-toolkit-app` handle and read from
this package's `languages/` folder (`jkd-toolkit-<locale>-jkd-toolkit-app.json`).

## Files

- `bootstrap.php`: container bindings, the dismissals route, the teaser list, the
  uninstall step.
- `src/Admin/AdminPage.php`: top-level menu, menu icon, mount page.
- `src/Admin/SubPageRegistry.php`: submenus and the Upgrade submenu tint.
- `src/Assets/AssetManager.php`: script and style enqueue, start-up data, dev server check.
- `src/Admin/DismissalService.php`, `src/Admin/DismissalRestController.php`: dismissed promo keys.
- `templates/admin-shell.php`: the mount node, plus an error notice when the built
  app is missing.
- `assets/dist/`: the built app (written by the bundle install, not by hand);
  `assets/dist/THIRD-PARTY.txt` lists the bundled npm packages. Non-Pro bundles also
  ship the TypeScript sources in `assets/source/`.
- `assets/images/`: logo files. With no `menu_icon` in the theme config the menu
  uses the `dashicons-admin-appearance` icon.
- The app's source is the repo-root `resources/js/` plus each module's `resources/js/`.
