# jkdevstudio/jkd-toolkit-module-notifications

## What it does

A local inbox for admin messages raised by toolkit modules and the theme through
`\JkdToolkit\Notices::push()`. Messages are stored on the site; read state and
dismissed banners are stored per user. The inbox shows on its own page, entries
flagged as banners also show in the app's top notice bar, and the unread count
shows as a bubble on the toolkit's wp-admin menu item. Nothing comes from the Hub.

Bundles (`extra.jkd-toolkit.bundles`): `lite` (the JKD Theme Companion plugin) and
`pro`. It is not in the free theme or the bundled theme.

## Where it runs

- Admin screens: the toolkit app's Notifications page (route `#/notifications`),
  the top notice bar and the sidebar badge (`useNotifications.ts`).
- Every wp-admin page: the unread count on the toolkit's top-level menu item,
  through the `jkd-toolkit/admin/menu_bubble_count` filter.
- Any PHP code path that calls `\JkdToolkit\Notices::push()` / `::clear()`.
- REST, under `/wp-json/jkd-toolkit/v1`: `GET /notifications`,
  `POST /notifications/read`, `POST /notifications/read-all`,
  `POST /notifications/dismiss`. There is no push route.
- Abilities API: `jkd-toolkit/notifications-get`, `notifications-read`,
  `notifications-dismiss`.
- WP-CLI: `wp jkd-toolkit notifications list|read [<ids>...]|dismiss <id>`; each
  verb needs WP-CLI's `--user`.
- No front end, Customizer, editor, admin-ajax or cron code.

## Data it stores

- Option `jkd_toolkit_notifications` (autoload off): the newest 50 entries, each
  `{id, key, type, title, body, icon, action: {label, url}|null, banner, dismissable, source,
  created_at}`. A push with a `key` already in the list is ignored.
- User meta `jkd_toolkit_notifications_read`: list of ids the user has read.
- User meta `jkd_toolkit_notifications_dismissed`: list of banner ids the user
  dismissed.
- Uninstall deletes the option and both meta keys for all users.

## Network requests

None.

## Security

- All four REST routes: `permission_callback` = `checkNonce`
  (`edit_theme_options`); core checks the REST cookie nonce. Not license-gated.
  Every route acts on the current user's read and dismiss state only.
- The three abilities: `edit_theme_options`, current user only.
- Menu bubble: counted only for a logged-in user with `edit_theme_options`.
- Input sanitizing on push: `title` and `key` with `sanitize_text_field()`, `body`
  with `sanitize_textarea_field()`, `icon` and `source` with
  `sanitize_text_field()`, `action.url` with `esc_url_raw()`, `type` limited to
  `info|success|warning|error`. Dismissed ids go through `sanitize_text_field()`;
  read ids are cast to strings. User meta is written with `wp_slash()`.
- Output: the app renders titles and bodies as React text; the action URL is a
  link `href`.

## Hooks

Adds:
- `jkd-toolkit/register_modules` - bindings, REST routes, abilities, CLI.
- `jkd-toolkit/admin/menu_bubble_count` - adds the current user's unread count.
- `jkd-toolkit/register_uninstall` - deletes the stored data.

Offered to other code:
- Binds `JkdToolkit\Support\Contracts\NotificationsManagerInterface` to
  `NotificationsService`, which is what the core-app `\JkdToolkit\Notices::push()`
  and `::clear()` facades resolve. Without this package those calls do nothing.

## Translations

Text domain `jkd-toolkit` (PHP and the React components).

## Files

- `bootstrap.php` - bindings, REST routes, abilities, CLI, menu bubble, uninstall.
- `src/Modules/Notifications/NotificationsModule.php` - presence marker (slug
  `notifications`).
- `src/Services/NotificationsService.php` - store, dedupe, per-user state.
- `src/Services/Rest/NotificationsRestController.php` - REST handlers.
- `src/Abilities/NotificationsAbilities.php`, `src/Cli/NotificationsCli.php`.
- `resources/js/NotificationsPage.tsx` - the inbox page.
- `resources/js/useNotifications.ts` - data hook, banner list, mutations.
