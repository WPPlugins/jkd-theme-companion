import { Monitor, Type, type LucideIcon } from 'lucide-react';

/**
 * Provider brand mark, rendered before the provider name. Google and Adobe use
 * their brand SVGs; the rest fall back to a fitting Lucide glyph. Sized to 18px
 * to sit beside a 14px label.
 */
export function ProviderIcon({ slug, className }: { slug: string; className?: string }) {
  const cls = className ?? 'size-[18px] shrink-0';

  switch (slug) {
    case 'google':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
          <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z" />
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38Z" />
        </svg>
      );
    case 'typekit':
    case 'adobe':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <rect width="24" height="24" rx="4" fill="#FA0F00" />
          <path fill="#fff" d="m13.07 6.5 4.18 11h-2.4l-1.2-3.36h-2.96l1.3-2.07h.95L11.7 9.2 9 17.5H6.6l4.18-11h2.29Z" />
        </svg>
      );
    case 'wordpress':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <path
            fill="#3858E9"
            d="M12 0C5.385 0 0 5.385 0 12s5.385 12 12 12 12-5.385 12-12S18.615 0 12 0M1.211 12c0-1.564.336-3.05.935-4.39L7.29 21.709C3.694 19.96 1.212 16.271 1.211 12M12 22.784c-1.059 0-2.081-.153-3.048-.437l3.237-9.406 3.315 9.087c.024.053.05.101.078.149-1.12.394-2.325.609-3.582.609m1.487-16.063c.647-.03 1.232-.105 1.232-.105.582-.075.514-.93-.067-.899 0 0-1.755.135-2.88.135-1.064 0-2.85-.15-2.85-.15-.585-.03-.661.855-.075.885 0 0 .54.061 1.125.09l1.68 4.605-2.37 7.08L5.354 6.9c.649-.03 1.234-.1 1.234-.1.585-.075.516-.93-.065-.896 0 0-1.746.138-2.874.138-.2 0-.438-.008-.69-.015C4.911 3.15 8.235 1.215 12 1.215c2.809 0 5.365 1.072 7.286 2.833-.046-.003-.091-.009-.141-.009-1.06 0-1.812.923-1.812 1.914 0 .89.513 1.643 1.06 2.531.411.72.89 1.643.89 2.977 0 .915-.354 1.994-.821 3.479l-1.075 3.585-3.9-11.61.001.014zm7.982.104c.84 1.537 1.318 3.3 1.318 5.175 0 3.979-2.156 7.456-5.363 9.325l3.295-9.527c.615-1.54.82-2.771.82-3.864 0-.405-.026-.78-.07-1.11"
          />
        </svg>
      );
    default: {
      const map: Record<string, LucideIcon> = {
        system: Monitor,
        custom: Type,
      };
      const Icon = map[slug] ?? Type;
      return <Icon className={`${cls} text-muted-foreground`} aria-hidden="true" />;
    }
  }
}
