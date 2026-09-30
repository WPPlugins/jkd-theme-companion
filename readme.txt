=== JKD Theme Companion ===
Contributors: jkdevstudio
Tags: demo import, starter content, fonts, google fonts, theme setup
Requires at least: 6.0
Tested up to: 7.1
Requires PHP: 8.1
Stable tag: 1.3.8
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Adds demo import and the setup pages to free WordPress themes by jkdevstudio. Install it next to the theme and import a demo.

== Description ==

JKD Theme Companion works with free WordPress themes by jkdevstudio. Install it next to the theme and its pages appear in the theme's own dashboard. There is no account to create and no key to enter.

Paired with one of those themes, it gives you:

* **Demo import:** your site comes up looking like the theme's demo.
* **One page at a time:** take the whole demo, or import a single page into a site you have already started.
* **Rollback:** undo an import you change your mind about.
* **Fonts library:** add Google fonts, self-host them on your own server with one switch, or use an Adobe Fonts kit ID.
* **Translations:** WPML and Polylang read the settings you fill in while setting the theme up.
* **Export and import:** carry the theme settings to another site, or restore them later.
* **What's New and changelog:** read both from the dashboard.
* **Maintenance:** clear the caches, or reset everything the plugin has stored.
* **MCP endpoint:** for an AI client you want to reach the theme settings.

With a theme from anyone else the plugin stays quiet and points you to ours.

== Installation ==

1. Install and activate a WordPress theme by jkdevstudio.
2. Install and activate JKD Theme Companion.
3. Open your theme's dashboard in the WordPress menu. The extra pages are there.

== Frequently Asked Questions ==

= Do I need a license? =
No. There is no account to create and no key to enter.

= Does it work with any theme? =
It is built for WordPress themes by jkdevstudio. With another theme it stays quiet and points you to ours.

= What happens to my content when I import a demo? =
The demo is added to your site. Anything it would overwrite is snapshotted first, so rolling the import back restores what was there. Take a backup anyway if the site already holds content you care about.

= Can I import only one page? =
Yes. A demo can be imported whole, or one page at a time.

= Do the Google fonts have to load from Google? =
No. One switch downloads the font files to your own server, and your visitors are no longer sent to Google.

== External Services ==

The plugin talks to the services below. Each one lists what it is, when it is contacted, and what leaves your site. Nothing about your visitors is sent from your server.

= jkdevstudio Hub =

**Service:** [hub.jkdevstudio.com](https://hub.jkdevstudio.com)

Our own service. It serves the demo files, the demo and integration catalogues with their preview images, the theme changelog, the What's New feed, and the list of our themes shown on the plugin's page when no jkdevstudio theme is active.

* **When:** you open one of those pages, or you start a demo import. The theme list is cached for 12 hours.
* **Sent:** your active theme's product id (`source_id`) on catalogue and changelog requests. The What's New feed and the theme list send nothing about your site.
* **Received:** preview images, loaded into your admin screen.

**Terms and conditions:** [jkdevstudio.com/terms-conditions](https://jkdevstudio.com/terms-conditions/)
**Privacy policy:** [jkdevstudio.com/privacy-policy](https://jkdevstudio.com/privacy-policy)

= Google Fonts =

**Service:** [fonts.googleapis.com](https://fonts.googleapis.com) and [fonts.gstatic.com](https://fonts.gstatic.com)

Google's font service, used when you pick a Google font in the fonts library.

* **When:** on front-end page loads, while a Google font is selected and self-hosting is off.
* **Sent:** the request comes from your visitor's browser, so it exposes their IP address to Google, as any Google Fonts embed does.
* **Avoiding it:** turn on self-hosting. The files download to your own server and nothing is requested from Google.

**Terms of use:** [policies.google.com/terms](https://policies.google.com/terms)
**Privacy policy:** [policies.google.com/privacy](https://policies.google.com/privacy)

= Google Fonts Developer API =

**Service:** [www.googleapis.com](https://www.googleapis.com) (optional)

Google's API for listing font families.

* **When:** from your server, when the font list is refreshed and you have entered your own API key under Fonts > Providers.
* **Sent:** your API key. Without a key the plugin reads a bundled list and makes no request at all.

**Terms of use:** [developers.google.com/terms](https://developers.google.com/terms)
**Privacy policy:** [policies.google.com/privacy](https://policies.google.com/privacy)

= Adobe Fonts =

**Service:** [use.typekit.net](https://use.typekit.net) (optional)

Adobe's font service.

* **When:** on front-end page loads, only after you enter a Typekit kit ID.
* **Sent:** the kit ID, as part of the stylesheet URL your visitor's browser requests.

**Terms of use:** [adobe.com/legal/terms.html](https://www.adobe.com/legal/terms.html)
**Privacy policy:** [adobe.com/privacy/policy.html](https://www.adobe.com/privacy/policy.html)

== Changelog ==

= 1.3.8 =
* The demo gallery shows two demos per row, each with its description, category and the plugins it needs.
* Clicking a demo's preview opens its live site.

= 1.3.7 =
* Fixed: a demo that was replaced on the hub is downloaded again instead of the old copy.
* Shift+click selects a range of content groups when you export a demo.

= 1.3.6 =
* Fixed: the plugin's pages were blank after installing it from WordPress.org.
* Keeps working when the theme is updated before the plugin, or the plugin before the theme.

= 1.3.5 =
* You can remove an integration you installed from the catalogue: turn it off, then click Remove on its card.

= 1.3.4 =
* The upgrade page links to your theme's full FAQ when the theme has one.
* The upgrade page FAQ no longer mixes in extra questions from the theme.

= 1.3.3 =
* The "Rate us" link opens your theme's own review page, and is hidden when the theme has none.
* When no compatible theme is active, the plugin page lists our six newest themes.

= 1.3.2 =
* Saving an API key no longer fails on hosts without the native encryption extension.
* The demo install dialog was reworked, and its requirements list names the Pro plugin instead of the toolkit.
* Buttons inside a notice read as links, the way the rest of the admin does.

= 1.3.0 =
* Demos that are not ready yet move to the end of the list, and a demo with a live preview links to it.
* The fonts settings screen no longer cuts off its first row.
* Admin screens load faster. Your settings are read once per page instead of thousands of times.
* If the plugin's interface files are missing, the screen tells you instead of going blank.
* Lists inside an announcement keep their indent.

= 1.2.0 =
* Demo import installs and activates the plugins a demo needs before its content arrives.
* Links, images and settings in an imported demo point at your site, not the demo.
* A demo's fonts come with it and load from your site instead of Google.
* The widgets a new WordPress site starts with can be cleared before a demo is imported.
* Importing a single page brings only that page and its images.
* Importing a demo twice no longer doubles its menus.
* A font in the library can load its variable version.
* Rebuild styles regenerates every stylesheet the plugin creates.
* Pages keep loading normally when the update service is unreachable.

= 1.1.0 =
* A long demo import is no longer reported as interrupted while it is still working.
* Demo import now records what it did, so a support request can start from the log instead of a description.
* Fonts are cached locally in small batches. A large family no longer holds up a page while it downloads.
* An add-on update that needs a newer version of your theme is held back, with a note saying so, instead of breaking the site.
* The log keeps much more history, and the log viewer shows each entry with its level, time and details.

= 1.0.4 =
* Fixed a broken link in the plugin description.

= 1.0.3 =
* Works with WordPress 7.1.
* Cleaner look across the plugin's screens.
* Demo import brings over more of the demo's settings.

= 1.0.2 =
* The list of outside services the plugin contacts now reads clearly, with working links.

= 1.0.1 =
* Plainer wording in the plugin description.

= 1.0.0 =
* First release: demo import, the fonts library, WPML and Polylang, settings export and import, update feeds, cache clearing, and an MCP endpoint for AI clients.

== License ==

JKD Theme Companion is free software, released under the GNU General Public License v2 (or later). See the bundled LICENSE file or [gnu.org/licenses/gpl-2.0.html](https://www.gnu.org/licenses/gpl-2.0.html) for the full terms.
