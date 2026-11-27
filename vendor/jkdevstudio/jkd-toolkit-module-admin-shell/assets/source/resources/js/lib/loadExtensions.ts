// Eagerly imports every optional module's register.tsx. Absent packages
// contribute no file, so the build excludes their code and references.
export function loadExtensions(): void {
  import.meta.glob('/packages/*/module-*/resources/js/register.tsx', { eager: true });
}
