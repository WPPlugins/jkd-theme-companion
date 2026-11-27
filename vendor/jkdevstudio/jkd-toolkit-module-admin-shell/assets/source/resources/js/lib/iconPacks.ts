export interface IconPack {
  id: string;
  name: string;
  /**
   * `'svg'` (default) renders inline SVG; `'font'` renders `<i class>` glyphs from
   * `classTemplate`.
   */
  type: 'svg' | 'font';
  /**
   * SVG packs: `icon_id => svg_string`. Font packs: `name => ''` (membership map -
   * the value is unused; glyphs come from `classTemplate`). Every offered pack
   * carries a non-empty map (the payload is filtered to renderable packs), so this
   * is only nullable defensively.
   */
  icons: Record<string, string> | null;
  /** Font packs only: class template, e.g. `'ti ti-{id}'` (`{id}` -> icon name). */
  classTemplate?: string;
}

/**
 * Returns the offered icon packs from the bootstrap payload. PHP delivers only
 * packs with real icon data (getRenderablePacks) - the React-only `lucide` pack
 * has no front-end representation, so it is never offered here.
 */
export function getIconPacks(): IconPack[] {
  const fromBootstrap = window.__JKD_TOOLKIT__?.icon_packs ?? {};
  return Object.entries(fromBootstrap).map(([id, p]) => ({
    id,
    name: p.name,
    type: p.type === 'font' ? 'font' : 'svg',
    icons: p.icons,
    classTemplate: p.class_template,
  }));
}

export function getPack(packId: string): IconPack | undefined {
  return getIconPacks().find((p) => p.id === packId);
}

export function listIcons(packId: string): string[] {
  const pack = getPack(packId);
  if (!pack || !pack.icons) return [];
  return Object.keys(pack.icons).sort();
}

/**
 * Parse a stored icon value (`"<pack>:<icon>"` or bare `"<icon>"`) into its
 * components. Bare values are assumed to belong to `defaultPack`.
 */
export function parseIconValue(
  value: unknown,
  defaultPack: string
): { pack: string; icon: string } | null {
  if (typeof value !== 'string' || value === '') return null;
  if (value.includes(':')) {
    const [pack, icon] = value.split(':', 2);
    if (!pack || !icon) return null;
    return { pack, icon };
  }
  return { pack: defaultPack, icon: value };
}

export function formatIconValue(pack: string, icon: string): string {
  return `${pack}:${icon}`;
}
