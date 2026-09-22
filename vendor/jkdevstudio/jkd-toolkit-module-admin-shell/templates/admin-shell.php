<?php
declare(strict_types=1);
if (!defined('ABSPATH')) { exit; }

// Caller (AdminPage::renderPage) injects $startupRoute via require's
// caller-scope inclusion. Submenu callbacks set it to the SPA route the
// matching admin sub-page should boot into.
$route = isset($startupRoute) && is_string($startupRoute) && $startupRoute !== '' ? $startupRoute : '/';

// Mirror WP's locale direction onto the SPA root so postcss-rtlcss's
// `[dir="rtl"]` selectors flip layout / spacing / borders for RTL sites
// (Arabic, Hebrew, Farsi, ...). WP-admin itself sets dir on <html>, but the
// SPA's scoped Tailwind preflight (`#jkd-toolkit-app`) isolates us from that -
// so we set it explicitly on our mount.
$dir = function_exists('is_rtl') && is_rtl() ? 'rtl' : 'ltr';
?>
<?php if (\JkdToolkit\Assets\AssetManager::isBuildMissing()) : ?>
<div class="notice notice-error inline"><p><?php esc_html_e("This page can't load because some of its files are missing. Reinstall the theme or its companion plugin to fix it.", 'jkd-toolkit'); ?></p></div>
<?php endif; ?>
<div id="jkd-toolkit-app" dir="<?php echo esc_attr($dir); ?>" data-startup-route="<?php echo esc_attr($route); ?>"></div>
