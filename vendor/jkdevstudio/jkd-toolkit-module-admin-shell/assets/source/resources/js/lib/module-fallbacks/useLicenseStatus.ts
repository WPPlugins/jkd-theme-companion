/**
 * Build-time fallback for `useLicenseStatus` when module-license is excluded
 * from a bundle (a free theme ships no Pro license JS). With no License module
 * there is no licence at all, so there is no tier to restrict on - the hook
 * answers "nothing known", which every consumer reads as unrestricted.
 */
export function useLicenseStatus() {
  return {
    data: null,
    loading: false,
    error: null,
    refetch: () => {},
  };
}
