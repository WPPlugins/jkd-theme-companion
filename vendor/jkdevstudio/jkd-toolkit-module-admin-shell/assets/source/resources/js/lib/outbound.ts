/**
 * Every external link the admin opens carries where it came from: UTM source
 * (the toolkit), medium (wp-admin), content (the admin area, or the link's own
 * `data-utm-content`) and term (the theme). Links to the configured upgrade
 * targets also get `utm_campaign=upgrade`. One click handler covers every link,
 * present and future; a link that already names its own `utm_source` is left
 * alone, as are same-site, `mailto:` and `data-no-utm` links.
 */
export function outboundUrl(href: string, content?: string): string {
  let url: URL;
  try {
    url = new URL(href, window.location.href);
  } catch {
    return href;
  }
  if (!/^https?:$/.test(url.protocol) || url.origin === window.location.origin || url.searchParams.has('utm_source')) {
    return href;
  }

  const data = window.__JKD_TOOLKIT__;
  const area = window.location.hash.replace(/^#\/?/, '').split(/[/?]/)[0] || 'dashboard';
  const upgrade = [data?.upgradeCta?.url, data?.upgradeCta?.direct_url].filter(Boolean).map((u) => String(u).split('?')[0]);

  url.searchParams.set('utm_source', 'jkd-toolkit');
  url.searchParams.set('utm_medium', 'wp-admin');
  url.searchParams.set('utm_content', content || area);
  if (data?.theme_base_name || data?.theme_name) {
    url.searchParams.set('utm_term', String(data.theme_base_name || data.theme_name).toLowerCase());
  }
  if (upgrade.includes(`${url.origin}${url.pathname}`)) {
    url.searchParams.set('utm_campaign', 'upgrade');
  }

  return url.toString();
}

/** Rewrite an external link's href the moment it is followed (any button, any modifier). */
export function installOutboundTracking(): void {
  const onClick = (e: MouseEvent) => {
    const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
    if (!a || a.hasAttribute('data-no-utm') || !a.closest('#jkd-toolkit-app, [data-jkd-outbound]')) return;
    const next = outboundUrl(a.href, a.closest<HTMLElement>('[data-utm-content]')?.dataset.utmContent);
    if (next !== a.href) a.href = next;
  };
  document.addEventListener('click', onClick, true);
  document.addEventListener('auxclick', onClick, true);
}
