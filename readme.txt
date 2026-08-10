=== JKD Theme Companion ===
Contributors: jkdevstudio
Tags: demo import, starter content, fonts, google fonts, theme setup
Requires at least: 6.0
Tested up to: 7.0
Requires PHP: 8.1
Stable tag: 1.0.1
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

The plugin talks to the services below. Each one is listed with what it does, when it is contacted, and what leaves your site. Nothing about your visitors is sent from your server.

= jkdevstudio Hub =

https://hub.jkdevstudio.com

Our own service. It serves the demo files, the demo and integration catalogues with their preview images, the theme changelog, the What's New feed, and the list of our themes shown on the plugin's page when no jkdevstudio theme is active.

* Contacted when you open one of those pages, or when you start a demo import. The theme list is cached for 12 hours.
* Catalogue and changelog requests carry your active theme's product id (source_id). The What's New feed and the theme list send nothing about your site.
* Preview images load from this service into your admin screen.

Terms of use: https://jkdevstudio.com/terms-of-use
Privacy policy: https://jkdevstudio.com/privacy-policy

= Google Fonts =

https://fonts.googleapis.com and https://fonts.gstatic.com

Google's font service, used when you pick a Google font in the fonts library.

* The stylesheet and font files load on your front end, which exposes your visitor's IP address to Google the same way any Google Fonts embed does.
* Turn on self-hosting and the files are downloaded to your own server. After that nothing is requested from Google.

Terms of use: https://policies.google.com/terms
Privacy policy: https://policies.google.com/privacy

= Google Fonts Developer API (optional) =

https://www.googleapis.com

Google's API for listing font families.

* Used only if you enter your own API key under Fonts > Providers. Without a key the plugin reads a bundled list and makes no request.
* The call goes out from your server when the font list is refreshed.

Terms of use: https://developers.google.com/terms
Privacy policy: https://policies.google.com/privacy

= Adobe Fonts (optional) =

https://use.typekit.net

Adobe's font service.

* Used only if you enter a Typekit kit ID.
* The kit stylesheet then loads on your front end.

Terms of use: https://www.adobe.com/legal/terms.html
Privacy policy: https://www.adobe.com/privacy/policy.html

== Changelog ==

= 1.0.1 =
* Rewrote the External Services section so each service is readable at a glance instead of one long paragraph. No change to which services are contacted or what is sent.

= 1.0.0 =
* First release. Adds demo import, the fonts library, WPML and Polylang support, settings export and import, the What's New and Changelog feeds, cache clearing and an MCP endpoint for AI clients.

== License ==

JKD Theme Companion is free software, released under the GNU General Public License v2 (or later). See the bundled LICENSE file or https://www.gnu.org/licenses/gpl-2.0.html for the full terms.
