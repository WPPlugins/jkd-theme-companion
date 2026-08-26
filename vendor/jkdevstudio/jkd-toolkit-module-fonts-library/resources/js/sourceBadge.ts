/**
 * Per-provider badge colour. Brand-accurate where the palette allows: Google
 * blue, Adobe/Typekit red (the design system forbids violet/purple, and Adobe's
 * mark is red anyway), custom = purple, System/unknown gray. Shared by the
 * Catalog grid and the Library rows so a source reads the same colour in both.
 *
 * These intentionally use raw colour scales (incl. purple) rather than design
 * tokens - the badges read as provider identity, so the usual
 * no-purple/no-raw-colour rule is waived here.
 *
 * Each entry MUST also set `--slab-edge`. The Badge primitive paints a border
 * and a hard bottom edge from that knob, and the default variant's knob is the
 * near-black brand edge - so a fill overridden here without an edge came out as
 * a pale chip ringed in navy.
 */
export function sourceBadgeClass(source: string): string {
  switch (source) {
    case 'google':
      return 'bg-sky-100 text-sky-600 [--slab-edge:var(--edge-badge-google)]';
    case 'typekit':
    case 'adobe':
      return 'bg-red-100 text-red-700 [--slab-edge:var(--edge-badge-error)]';
    case 'custom':
      return 'bg-purple-100 text-purple-700 [--slab-edge:var(--edge-badge-custom)]';
    default:
      return 'bg-secondary text-secondary-foreground [--slab-edge:var(--edge)]';
  }
}
