/**
 * Per-provider badge colour. Brand-accurate where the palette allows: Google
 * blue, Adobe/Typekit red (the design system forbids violet/purple, and Adobe's
 * mark is red anyway), custom = purple, System/unknown gray. Shared by the
 * Catalog grid and the Library rows so a source reads the same colour in both.
 *
 * These intentionally use raw colour scales (incl. purple) rather than design
 * tokens - the badges read as provider identity, so the usual
 * no-purple/no-raw-colour rule is waived here.
 */
export function sourceBadgeClass(source: string): string {
  switch (source) {
    case 'google':
      return 'bg-sky-100 text-sky-600';
    case 'typekit':
    case 'adobe':
      return 'bg-red-100 text-red-700';
    case 'custom':
      return 'bg-purple-100 text-purple-700';
    default:
      return 'bg-secondary text-secondary-foreground';
  }
}
