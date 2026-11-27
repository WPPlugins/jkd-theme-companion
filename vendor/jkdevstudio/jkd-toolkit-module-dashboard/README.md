# jkdevstudio/jkd-toolkit-module-dashboard

## What it does

The Dashboard page of the toolkit's admin app (route `/`): the theme welcome block,
the license block, a grid of quick links, and for licensed sites a row of other
studio themes. It also owns the setup checklist (`OnboardingService`) and the right
side rail (setup checklist, resource links) and the two plugin alerts that the host
layout shows above every app page.

Bundles (`extra.jkd-toolkit.bundles`): `bundled`, `lite` (the JKD Theme Companion
plugin) and `pro`. The free theme on its own does not ship it.

## Where it runs

- Admin only, inside the toolkit app. No front-end, Customizer, editor, AJAX, cron or
  WP-CLI code.
- REST (namespace `jkd-toolkit/v1`):
  - `GET /onboarding`: the setup checklist (`steps`, `completed`, `total`, `pct`).
  - `GET /dashboard/featured`: up to 4 featured studio themes, an empty list unless
    `\JkdToolkit\License::isActive()`.
- `jkd-toolkit/admin/bootstrap_data`: adds `onboarding` (the same checklist) to
  `window.__JKD_TOOLKIT__`, so the first paint needs no request.

## Data it stores

- Transient `jkd_toolkit_studio_featured`: `{ value, fresh_until }`, the normalized
  featured-theme list (id, source_id, name, category, local image URL, product and
  pricing links). Fresh for 12 hours; after a failed fetch the last copy is kept and
  retried after 15 minutes; the transient itself lives one week longer than its
  fresh time.
- Option `jkd_toolkit_studio_featured_assets` (not autoloaded): per theme image, the
  ETag, SHA-256 hash and file extension of the cached image.
- Files: one image per featured theme in `wp-content/uploads/<theme-slug>/studio/`.
- Transient `jkd_toolkit_thumb_fail_<md5>`: set for one hour after an image download
  fails, so it is not retried on every request.
- The checklist stores nothing. It reads `<slug>_settings` (`options`,
  `fonts.library`, `integrations`, `ai.model`), the option
  `JkdToolkit_import_history_<source_id>`, the license state and module presence.
- `jkd-toolkit/caches/invalidate` deletes the featured transient. The uninstall step
  `dashboard-studio` deletes the transient, the image files and their option.
- Promo dismissal (`more-from-studio`, `pro-activate-alert`) goes through the admin
  shell's `POST /dismissals` and its user meta `jkd_toolkit_dismissed`.

## Network requests

- `GET https://hub.jkdevstudio.com/api/v1/catalog` (no auth, 5 second timeout):
  made by `GET /dashboard/featured` when the license is active and the cached list
  is no longer fresh. The app requests that route when the Dashboard page opens on a
  licensed site, unless the user dismissed the row.
- Image downloads (30 second timeout) from the `product_image` URLs the catalogue
  returns, during the same request, each sent with `If-None-Match` when an ETag is
  known. The page then shows the local copies.
- None on unlicensed sites. The JS makes no other requests besides the routes above,
  `POST /dismissals`, and the plugin install/activate calls of the shared
  `useCompanionInstall` hook (module-license routes) on a user click.

## Security

- All three routes use `checkNonce` as the permission callback, which requires
  `edit_theme_options`; the `wp_rest` nonce is checked by WordPress REST cookie auth.
  None takes input.
- Catalogue fields are cast to strings; ids go through `sanitize_key()`; outbound
  links get UTM parameters through `add_query_arg()`. React escapes all rendered text.
- Cached images are named from the sanitized id and from the bytes' detected type
  (PNG, JPEG, GIF, WebP, SVG); an unrecognized file keeps the extension of its URL
  path (2 to 5 letters) or `png`. SVG files are stored as received.
- Studio links open in a new tab with `rel="noopener noreferrer"`.

## Hooks

- `jkd-toolkit/onboarding/steps` (filter, applied): add or change checklist steps.
  Receives the steps and the edition. module-license answers it.
- `jkd-toolkit/admin/bootstrap_data` (filter, answered): the `onboarding` key.
- `jkd-toolkit/caches/invalidate` (action, hooked): drops the featured list.
- `jkd-toolkit/register_uninstall` (action, hooked): the `dashboard-studio` cleanup.
- `jkd-toolkit/register_modules` (action, hooked): container bindings and routes.
- In the app, the Dashboard reads extension slots other modules fill:
  `dashboardPromoCard`, `quickActionTiles` and `railSections` (module-upgrade).

## Translations

Text domain `jkd-toolkit`, in PHP (`__()`) and in the app (`@wordpress/i18n`).

## Files

- `bootstrap.php`: container bindings, routes, the payload key, cache and uninstall hooks.
- `src/Services/OnboardingService.php`: checklist steps, done checks, percentage.
- `src/Modules/Dashboard/StudioCatalog.php`: featured studio themes from the Hub catalogue.
- `src/Modules/Dashboard/Rest/DashboardRestController.php`: the two routes.
- `resources/js/DashboardPage.tsx`: the page.
- `resources/js/WelcomeBanner.tsx`, `OnboardingProgressBadge.tsx`: welcome block and progress badge.
- `resources/js/LicenseStatusCard.tsx`, `LicenseGraceCard.tsx`: license state from the payload.
- `resources/js/QuickActionsCard.tsx`: the quick-link grid, built from module presence.
- `resources/js/MoreFromStudio.tsx`: the featured studio themes row.
- `resources/js/UtilityRail.tsx`, `SetupHealth.tsx`, `ResourcesList.tsx`: the side rail.
- `resources/js/CompanionAlert.tsx`, `ProActivateAlert.tsx`: Pro plugin install and
  activate alerts, mounted by the host layout.
- `resources/js/useOnboarding.ts`: the checklist data hook.
