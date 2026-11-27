/**
 * Build-time fallback for `useNotifications` when module-notifications is
 * excluded from a bundle. No inbox -> empty list + no-op mutators, matching the
 * runtime behaviour when the module is unavailable.
 */
export function useNotifications() {
  return {
    items: [] as unknown[],
    unread: 0,
    banner: [] as unknown[],
    loading: false,
    error: null as string | null,
    refetch: () => {},
    markRead: (_ids: string[]) => {},
    markAllRead: () => {},
    dismissBanner: (_id: string) => {},
  };
}
