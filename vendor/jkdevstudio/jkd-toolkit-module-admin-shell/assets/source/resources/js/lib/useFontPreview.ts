import { useEffect } from 'react';

/**
 * Load the webfonts an admin screen previews. Nothing in wp-admin loads them
 * otherwise, so a `style={{ fontFamily }}` preview silently falls back to a
 * system face - which is exactly what the Catalog, the Library and the font
 * picker were showing.
 *
 * Google families are fetched as ONE stylesheet per batch; uploaded (custom)
 * families get an inline @font-face off their stored file URL. Typekit and
 * system need nothing here. Requested families are remembered for the page
 * lifetime, so paging/searching only ever asks for what is new.
 */
export interface PreviewFont {
  family: string;
  source: string;
  variants?: Array<{ weight: number; style: string; file_url: string }>;
}

const requested = new Set<string>();

export function useFontPreview(fonts: PreviewFont[]): void {
  const key = fonts.map((f) => `${f.source}:${f.family}`).join('|');

  useEffect(() => {
    const fresh = fonts.filter((f) => f.family !== '' && !requested.has(`${f.source}:${f.family}`));
    fresh.forEach((f) => requested.add(`${f.source}:${f.family}`));

    const google = fresh.filter((f) => f.source === 'google').map((f) => f.family);
    if (google.length > 0) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?' +
        google.map((f) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}`).join('&') +
        '&display=swap';
      document.head.appendChild(link);
    }

    const faces = fresh
      .filter((f) => f.source === 'custom')
      .flatMap((f) =>
        (f.variants ?? [])
          .filter((v) => v.file_url)
          .map(
            (v) =>
              `@font-face{font-family:'${f.family}';src:url('${v.file_url}');font-weight:${v.weight};font-style:${v.style};font-display:swap;}`,
          ),
      );
    if (faces.length > 0) {
      const style = document.createElement('style');
      style.textContent = faces.join('\n');
      document.head.appendChild(style);
    }
    // The nodes stay: a preview font is wanted again the moment the user pages
    // back, and re-adding them would re-flash every card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
