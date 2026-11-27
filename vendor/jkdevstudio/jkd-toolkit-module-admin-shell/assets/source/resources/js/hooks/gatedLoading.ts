/**
 * Canonical `loading` flag for a GATED TanStack Query (one created with
 * `enabled: <boolean>`).
 *
 * The trap: a disabled query reports `isPending === true` FOREVER (it never
 * fetches, so it never leaves the pending state), while `isLoading` is
 * `isPending && isFetching` and so reads `false` when disabled. Mapping a gated
 * hook's `loading` straight to `isPending` therefore leaves consumers stuck on a
 * spinner whenever the gate is closed (e.g. the owning module is absent).
 *
 * Use this helper for every gated hook so there is ONE obvious rule:
 *
 *   const { isPending } = useQuery({ enabled, ... });
 *   return { loading: gatedLoading(enabled, isPending), ... };
 *
 * (Non-gated queries can map `loading` to `isPending` directly - they always run,
 * so `isPending` is only `true` during the real first load.)
 */
export function gatedLoading(enabled: boolean, isPending: boolean): boolean {
  return enabled && isPending;
}
