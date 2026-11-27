/**
 * Build-time fallback for `useLicenseGate` when module-license is excluded from
 * a bundle (a free theme ships no Pro license JS). Mirrors the hook's own
 * base-absent branch: with no License module the gate is a no-op (`isActive:
 * true`) so license-aware chrome (sidebar padlock, ProGate) never paints locks.
 */
export function useLicenseGate() {
  return {
    isActive: true,
    status: 'active' as const,
    loading: false,
    error: null,
  };
}
