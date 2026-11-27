# jkdevstudio/jkd-toolkit-module-upgrade

## What it does

Adds the upgrade surfaces of the admin app: the Upgrade page, the Free vs Pro
comparison, a promo bar, a sidebar banner, a dashboard card, the call to action on
locked-feature screens and two dashboard tiles. It also adds the "Upgrade" entry to
the toolkit's admin menu. Everything is switched off when the License module is
loaded, so a licensed or bundled build shows none of it.

Bundles (`extra.jkd-toolkit.bundles`): `lite` only (the JKD Theme Companion plugin).
The free theme on its own has no admin app; its Upgrade tab is plain PHP from
`module-theme-page`.

## Where it runs

- Admin only. No front-end, Customizer, editor, REST, AJAX, cron or WP-CLI code.
- `jkd-toolkit/register_modules`: binds `UpgradeModule` (a presence marker read by the
  available-modules list) when `JkdToolkit\Modules\License\LicenseModule` does not exist.
- `jkd-toolkit/admin/subpages` filter: adds the `upgrade` sub-page (menu and page title
  "Upgrade", start route `/upgrade`, order 100), again only without the License module.
- Admin app: `resources/js/register.tsx` adds routes and slots to the host extension
  registry when `available_modules.license` is not `true`:
  - `/upgrade`: the Upgrade page, outside the app layout.
  - `/free-vs-pro`: the comparison table (no sidebar entry; opened from the Upgrade page).
  - `/upgrade/:feature`: the host's locked-feature screen.
  - Slots: promo bar, dashboard card, sidebar banner, locked-feature CTA, quick-action tiles.
  - `SidebarCta.tsx` exists but is not registered.

## Data it stores

Nothing of its own. Each promo surface closes for good per user through the host
hook `useDismissed(key)`, which saves the key in the user meta
`jkd_toolkit_dismissed` (owned by module-admin-shell). Keys used here: `promo-bar`,
`sidebar-banner`, `dashboard-card`, and `sidebar-cta` for the unregistered button.

## Network requests

None from PHP. The JS makes no requests of its own; closing a promo goes through the
host's `POST /wp-json/jkd-toolkit/v1/dismissals`. Upgrade buttons are links that open
the theme's configured URLs in a new tab. The browser loads the banner image and the
theme preview image from the URLs the theme config gives.

## Security

- No REST route, AJAX action, admin-post action or form.
- The "Upgrade" menu entry uses the admin shell's default sub-page capability,
  `edit_theme_options`.
- The page data (`upgradeCta`, `features`, `faq`, `links`) comes from the
  `window.__JKD_TOOLKIT__` payload built by module-admin-shell from
  `JkdToolkit\Support\UpgradeOffer` (core). React escapes all rendered text; no raw HTML
  is injected. External links use `rel="noopener noreferrer"`.

## Hooks

- `jkd-toolkit/register_modules` (action, hooked): binds `UpgradeModule`.
- `jkd-toolkit/admin/subpages` (filter, answered): the Upgrade menu entry.
- The feature rows it shows pass through `jkd-toolkit/upgrade/features`, applied by
  `UpgradeOffer` in core, not by this package.

## Config it reads (through the payload)

- `upgrade_cta.{enabled,label,message,icon,url,direct_url,price,banner}` in
  `jkd.config.php`: button text, promo copy, banner, targets. An empty `url` hides the
  upgrade buttons.
- `features`: rows of the Free / JKD Theme Companion / Pro table; `brief` rows also
  appear on the Upgrade page.
- `links.*`: resources, legal links, and `links.faq` for "See the full FAQ".
- The FAQ itself is toolkit copy from `UpgradeOffer::faq()`; a theme cannot change it.

## Translations

Text domain `jkd-toolkit` (PHP `__()` and JS `@wordpress/i18n`).

## Files

- `bootstrap.php`: the module binding and the menu entry.
- `src/Modules/Upgrade/UpgradeModule.php`: presence marker, no behaviour.
- `resources/js/register.tsx`: registers routes and slots.
- `resources/js/UpgradePage.tsx`: the Upgrade page with the plan picker and FAQ.
- `resources/js/FreeVsProPage.tsx`, `resources/js/TierMatrix.tsx`: the comparison.
- `resources/js/PromoBar.tsx`, `SidebarPromoBanner.tsx`, `DashboardPromoCard.tsx`,
  `LockedFeatureCta.tsx`, `SidebarCta.tsx`: the slot components.
- `resources/js/lib/upgradeCta.ts`: `resolveUpgradeUrl()` and `useUpgradeCta()`.
- `resources/js/lib/tiles.ts`: the two dashboard tiles.

Design notes: `docs/modules/upgrade.md` in the toolkit repository.
