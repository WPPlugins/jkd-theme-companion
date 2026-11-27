# jkdevstudio/jkd-toolkit-module-announcements

## What it does

Shows the studio's "What's New" feed in the toolkit admin app. The server reads a
public news feed from the Hub, caches it, and the app shows it in a modal opened
from a megaphone button in the sidebar. The feed is the same for every site: no
license, no site data and no theme id are sent.

Bundles (`extra.jkd-toolkit.bundles`): `lite` (the JKD Theme Companion plugin) and
`pro`. It is not in the free theme or the bundled theme.

## Where it runs

- Admin screens: the toolkit app only. `WhatsNewLauncher.tsx` renders the sidebar
  button and an unread dot; `WhatsNewPanel.tsx` is the modal. There is no routed
  page. The launcher renders nothing when the module is absent.
- REST: `GET /wp-json/jkd-toolkit/v1/announcements`,
  `POST /wp-json/jkd-toolkit/v1/announcements/refresh`.
- Abilities API: `jkd-toolkit/announcements-get` (read-only).
- WP-CLI: `wp jkd-toolkit announcements get`.
- No front end, Customizer, editor, admin-ajax or cron code.

## Data it stores

- Transient `jkd_toolkit_announcements`: `{value, fresh_until}`, where `value` is
  the list of items `{id, date, title, body, tag, url}`. Fresh for 24 hours; the
  transient itself lives one more week so a Hub outage serves the last copy.
  After a failed fetch the kept value is marked fresh for 15 minutes.
- Browser `localStorage` key `jkd_toolkit_news_lastseen`: the date of the newest
  item the user has seen (drives the unread dot). Stays in the browser.
- Uninstall deletes the transient.

## Network requests

- `GET https://hub.jkdevstudio.com/api/v1/news` (5 second timeout, standard
  WordPress HTTP headers). The URL carries no parameters.
- Made by the server when:
  - `GET /announcements` runs and the cache is not fresh. The app calls it when
    the sidebar launcher mounts, so an admin app page load can start it;
  - the user clicks refresh in the modal (`POST /announcements/refresh`);
  - the `jkd-toolkit/caches/invalidate` action fires (Preferences > Refresh
    downloaded data, or the `caches-invalidate` ability);
  - the ability or the WP-CLI command runs on a cold cache.
- The browser never calls the Hub directly.

## Security

- Both REST routes: `permission_callback` = `checkNonce`, which requires
  `edit_theme_options`. The WordPress REST cookie nonce (`X-WP-Nonce`) is checked by
  core. Not license-gated.
- Ability: `edit_theme_options`.
- Input: the routes take no parameters.
- Output: every read cleans the items on the server, cached copies included:
  `body` through `wp_kses_post()` (the app renders it as HTML), `title`, `date` and
  `tag` through `sanitize_text_field()`, `url` through `esc_url_raw()` limited to
  http and https. The `url` is a link `href` with `target="_blank" rel="noopener noreferrer"`.

## Hooks

Adds:
- `jkd-toolkit/register_modules` - container bindings, REST routes, ability, CLI.
- `jkd-toolkit/caches/invalidate` - re-fetches the feed.
- `jkd-toolkit/register_uninstall` - deletes the transient.

Offers no hooks of its own.

## Translations

Text domain `jkd-toolkit` (PHP and the React components).

## Files

- `bootstrap.php` - bindings, REST routes, ability, CLI, cache and uninstall hooks.
- `src/Modules/Announcements/AnnouncementsModule.php` - presence marker (slug
  `announcements`).
- `src/Modules/Announcements/AnnouncementsService.php` - fetch, normalize, cache
  (extends core-app `PublicHubReader`).
- `src/Modules/Announcements/Rest/AnnouncementsRestController.php` - REST handlers.
- `src/Abilities/AnnouncementsAbilities.php` - the `announcements-get` ability.
- `src/Cli/AnnouncementsCli.php` - the WP-CLI command.
- `resources/js/useAnnouncements.ts` - data hook.
- `resources/js/sidebar-actions/WhatsNewLauncher.tsx`, `WhatsNewPanel.tsx` - UI.
