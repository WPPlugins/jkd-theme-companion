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
<div id="jkd-toolkit-app" dir="<?php echo esc_attr($dir); ?>" data-startup-route="<?php echo esc_attr($route); ?>"></div>
