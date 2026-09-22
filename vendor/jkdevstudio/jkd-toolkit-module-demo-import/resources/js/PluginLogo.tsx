import { useEffect, useState } from 'react';
import { Plug } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

export interface DependentPlugin {
  slug: string;
  name?: string;
  /**
   * Optional logo URL. JkdToolkit no longer bundles plugin brand art - a logo is
   * declared inline by the theme (starter demos) or supplied by the Hub
   * catalogue; when absent the neutral Plug glyph is shown.
   */
  logo?: string;
}

/** Normalize the loose `required_plugins` shape (bare slug or object). */
export function normalizePlugin(entry: string | DependentPlugin): DependentPlugin {
  return typeof entry === 'string' ? { slug: entry } : entry;
}

export interface RequiredIntegration {
  slug: string;
  name?: string;
  /** Brand art declared on the integration descriptor, when it has any. */
  thumbnail?: string | null;
}

/** Normalize the loose `required_integrations` shape (bare slug or object). */
export function normalizeIntegration(entry: string | RequiredIntegration): RequiredIntegration {
  return typeof entry === 'string' ? { slug: entry } : entry;
}

/**
 * Where wordpress.org keeps a plugin's icon. There is no manifest to read from
 * the browser and the file extension differs per plugin, so these are tried in
 * order and the neutral glyph takes over when none of them resolves.
 */
const WPORG_ICONS = ['icon-256x256.png', 'icon-128x128.png', 'icon.svg'];

/** Turn a slug into a readable, Title Cased label. */
export function slugToLabel(slug: string): string {
  return slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/** Turn a slug into a readable label when no explicit name is declared. */
function labelFor({ slug, name }: { slug: string; name?: string }): string {
  if (name) return name;
  return slugToLabel(slug);
}

/**
 * A single dependent-plugin mark: the bundled logo when we have one, otherwise a
 * neutral Plug glyph. Hovering reveals the plugin name. Logo-only by design - no
 * wordmark - so a row of them stays compact under the demo name.
 */
export function PluginLogo({
  plugin,
  className,
  size = 'md',
  wporg = false,
}: {
  plugin: string | DependentPlugin;
  className?: string;
  /** 'sm' = compact (inline next to a title); 'md' = default. */
  size?: 'sm' | 'md';
  /** Distributed on wordpress.org - its icon can be read off the directory CDN. */
  wporg?: boolean;
}) {
  const p = normalizePlugin(plugin);
  const label = labelFor(p);
  // Walk the candidates until one loads; past the end falls back to the glyph.
  const [attempt, setAttempt] = useState(0);
  useEffect(() => setAttempt(0), [p.slug, p.logo, wporg]);

  const candidates = [
    ...(p.logo ? [p.logo] : []),
    ...(wporg ? WPORG_ICONS.map((name) => `https://ps.w.org/${p.slug}/assets/${name}`) : []),
  ];
  const src = candidates[attempt] ?? null;

  return (
    <Tooltip disableHoverableContent>
      <TooltipTrigger asChild>
        <span
          className={cn(
            'inline-flex items-center justify-center overflow-hidden rounded-md',
            size === 'sm' ? 'size-5' : 'size-6',
            !src && 'bg-muted text-muted-foreground',
            className
          )}
        >
          {src ? (
            <img
              src={src}
              alt={label}
              className="size-full object-contain"
              onError={() => setAttempt((a) => a + 1)}
            />
          ) : (
            <Plug size={size === 'sm' ? 11 : 13} aria-hidden />
          )}
        </span>
      </TooltipTrigger>
      <TooltipContent sideOffset={6}>{label}</TooltipContent>
    </Tooltip>
  );
}

/**
 * A single required-integration mark. JkdToolkit integrations have no bundled brand
 * art yet, so this is a neutral dashed-ring circle carrying the slug's first
 * letter, sized to sit inline with the plugin logos. Hovering reveals the label.
 */
export function IntegrationLogo({
  integration,
  className,
  size = 'md',
}: {
  integration: string | RequiredIntegration;
  className?: string;
  size?: 'sm' | 'md';
}) {
  const i = normalizeIntegration(integration);
  const label = labelFor(i);
  const initial = (i.slug.trim().charAt(0) || '?').toUpperCase();
  const [broken, setBroken] = useState(false);
  const logo = broken ? null : i.thumbnail;

  return (
    <Tooltip disableHoverableContent>
      <TooltipTrigger asChild>
        <span
          className={cn(
            'inline-flex items-center justify-center overflow-hidden rounded-full font-medium',
            logo ? 'bg-muted' : 'border border-dashed border-border text-muted-foreground',
            size === 'sm' ? 'size-5 text-[10px]' : 'size-6 text-xs',
            className
          )}
        >
          {logo ? (
            <img src={logo} alt={label} className="size-full object-cover" onError={() => setBroken(true)} />
          ) : (
            initial
          )}
        </span>
      </TooltipTrigger>
      <TooltipContent sideOffset={6}>{label}</TooltipContent>
    </Tooltip>
  );
}

/** A horizontal strip of required-integration marks. Renders nothing when empty. */
export function IntegrationLogoRow({
  integrations,
  className,
  size = 'md',
}: {
  integrations: Array<string | RequiredIntegration>;
  className?: string;
  size?: 'sm' | 'md';
}) {
  if (!integrations.length) return null;
  return (
    <div className={cn('flex flex-wrap items-center', size === 'sm' ? 'gap-1' : 'gap-1.5', className)}>
      {integrations.map((integration) => {
        const i = normalizeIntegration(integration);
        return <IntegrationLogo key={i.slug} integration={i} size={size} />;
      })}
    </div>
  );
}

/** A horizontal strip of dependent-plugin logos. Renders nothing when empty. */
export function PluginLogoRow({
  plugins,
  className,
  size = 'md',
}: {
  plugins: Array<string | DependentPlugin>;
  className?: string;
  size?: 'sm' | 'md';
}) {
  if (!plugins.length) return null;
  return (
    <div className={cn('flex flex-wrap items-center', size === 'sm' ? 'gap-1' : 'gap-1.5', className)}>
      {plugins.map((plugin) => {
        const p = normalizePlugin(plugin);
        return <PluginLogo key={p.slug} plugin={p} size={size} />;
      })}
    </div>
  );
}
