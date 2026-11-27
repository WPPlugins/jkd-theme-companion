/**
 * Per-provider Badge variant, shared by the Catalog grid and the Library rows
 * so a source reads the same colour in both. Every source carries a colour: a
 * grey chip reads as disabled.
 */
export function sourceBadgeVariant(source: string): 'info' | 'warning' | 'brand' | 'success' {
  switch (source) {
    case 'google':
      return 'info';
    case 'typekit':
    case 'adobe':
      return 'warning';
    case 'custom':
      return 'brand';
    default:
      return 'success';
  }
}
