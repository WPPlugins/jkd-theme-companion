import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Decode HTML entities in a plain-text string (e.g. WP term names / post titles
 * arrive as "DIY &amp; Crafts", "It&#8217;s"). React renders text verbatim, so
 * without decoding the raw entity shows literally. The decoded value is meant for
 * React text nodes (React re-escapes on render), NOT for dangerouslySetInnerHTML.
 */
export function decodeEntities(input: string): string {
  if (input === '' || input.indexOf('&') === -1) return input;
  const el = document.createElement('textarea');
  el.innerHTML = input;
  return el.value;
}
