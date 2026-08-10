=== JKD Theme Companion ===
Contributors: jkdevstudio
Tags: demo import, starter content, fonts, google fonts, theme setup
Requires at least: 6.0
Tested up to: 7.0
Requires PHP: 8.1
Stable tag: 1.0.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Adds demo import and the setup pages to free WordPress themes by jkdevstudio. Install it next to the theme and import a demo.

== Description ==

JKD Theme Companion works with free WordPress themes by jkdevstudio. Install it next to the theme and its pages appear in the theme's own dashboard. There is no account to create and no key to enter.

Paired with one of those themes, it gives you:

* Demo import: your site comes up looking like the theme's demo.
* A whole demo, or one page from it imported into a site you have already started.
* Rollback, for an import you change your mind about.
* A fonts library: add Google fonts, self-host them on your own server with one switch, or use an Adobe Fonts kit ID.
* WPML and Polylang support for the settings you fill in while setting the theme up.
* Export and import of the theme settings, for moving a site or restoring it later.
* What's New and the theme's changelog, read from the dashboard.
* Cache clearing, and a reset that removes everything the plugin has stored.
* An MCP endpoint, if you want an AI client to reach the theme settings.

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

This plugin connects to the following external services. Each request is made only in the situations described, and no request sends personal data about your visitors from the server.

1. jkdevstudio Hub - https://hub.jkdevstudio.com
What it is and what it is used for: the service operated by the plugin author. It provides the "What's New" feed, the theme changelog, and the demo and plugin-integration catalogs (including preview thumbnails) shown in the dashboard, and it serves the demo content downloaded during a demo import. It also provides the list of the author's themes, with their preview images, shown on the plugin's own page when no compatible theme is active.
When requests are sent: when you open the relevant dashboard pages (What's New, Changelog, Demos, Integrations), when you open the plugin's page with no compatible theme active, or when you start a demo import. The theme list is cached for 12 hours, so it is fetched at most twice a day.
Data sent: the changelog and catalog requests include your active theme's product identifier (source_id); the "What's New" feed and the theme list send no site-specific data. No personal user data is sent. The theme preview images are loaded from this service into your admin screen.
Terms of use: https://jkdevstudio.com/terms-of-use
Privacy policy: https://jkdevstudio.com/privacy-policy

2. Google Fonts - https://fonts.googleapis.com and https://fonts.gstatic.com
What it is and what it is used for: Google's web font service. When you choose a Google font in the Fonts Library, the font stylesheet and font files are loaded from Google on your site's front end. You can enable self-hosting instead, which downloads the files to your own server and stops these requests.
When requests are sent: on front-end page loads, when a Google font is selected and self-hosting is off. The requests are made by the visitor's browser and may expose the visitor's IP address to Google, as with any Google Fonts usage.
Terms of use: https://policies.google.com/terms
Privacy policy: https://policies.google.com/privacy

3. Google Fonts Developer API - https://www.googleapis.com (optional)
What it is and what it is used for: Google's API for listing available font families. It is used only if you enter your own Google Fonts API key under Fonts > Providers. Without a key, a bundled local font list is used and no request is made.
When requests are sent: from your site, when the font list is refreshed and an API key is configured.
Terms of use: https://developers.google.com/terms
Privacy policy: https://policies.google.com/privacy

4. Adobe Fonts (Typekit) - https://use.typekit.net (optional)
What it is and what it is used for: Adobe's web font service. It is used only if you configure an Adobe Fonts (Typekit) kit ID; the kit stylesheet is then loaded on your site's front end.
When requests are sent: on front-end page loads, only when a Typekit kit ID is configured.
Terms of use: https://www.adobe.com/legal/terms.html
Privacy policy: https://www.adobe.com/privacy/policy.html

== Changelog ==

= 1.0.0 =
* First release. Adds demo import, the fonts library, WPML and Polylang support, settings export and import, the What's New and Changelog feeds, cache clearing and an MCP endpoint for AI clients.

== License ==

JKD Theme Companion is free software, released under the GNU General Public License v2 (or later). See the bundled LICENSE file or https://www.gnu.org/licenses/gpl-2.0.html for the full terms.
