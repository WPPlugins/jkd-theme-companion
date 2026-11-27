import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { __ } from '@wordpress/i18n';
import { apiFetch, apiFetchData } from '@/api/client';
import { useAppStore } from '@/store/appStore';
import type { Notice } from '@/hooks/useNotices';

export type NotificationType = 'info' | 'success' | 'warning' | 'error';

export interface NotificationAction {
  label: string;
  url: string;
}

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  /** Optional Lucide icon name (resolved via iconRegistry); empty = none. */
  icon: string;
  action: NotificationAction | null;
  banner: boolean;
  /** False: the banner has no close button (absent on entries pushed before the flag). */
  dismissable?: boolean;
  source: string;
  created_at: number;
  read: boolean;
}

interface NotificationsPayload {
  items: NotificationItem[];
  unread: number;
}

/**
 * Local notifications - the inbox history plus the subset flagged for the
 * top banner. Site-level messages pushed from PHP via `\JkdToolkit\Notices::push()`; this
 * hook only reads + mutates per-user state (read / banner-dismiss).
 *
 * The query is disabled when the `notifications` module isn't available (e.g.
 * toggled off) so the SPA never fires a request for a route that 404s.
 */
export function useNotifications() {
  const queryClient = useQueryClient();
  const enabled = useAppStore((s) => s.availableModules['notifications'] !== false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn: () =>
      apiFetchData<NotificationsPayload>('notifications', undefined, __('Failed to load notifications.', 'jkd-toolkit')),
    enabled,
  });

  const items = data?.items ?? [];
  const unread = data?.unread ?? 0;

  // Banner-flagged entries mapped to the shape the shared NoticeBar consumes.
  const banner: Notice[] = items
    .filter((n) => n.banner)
    .map((n) => ({
      id: n.id,
      type: n.type,
      message: n.title || n.body,
      action_url: n.action?.url,
      action_label: n.action?.label,
      icon: n.icon,
      dismissable: n.dismissable !== false,
    }));

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['notifications'] });

  const readMutation = useMutation({
    mutationFn: (ids: string[]) =>
      apiFetch('notifications/read', { method: 'POST', body: JSON.stringify({ ids }) }),
    // Optimistic - flip read + drop the unread count immediately so the click
    // feels instant; the server write reconciles on settle.
    onMutate: (ids: string[]) => {
      const idSet = new Set(ids);
      queryClient.setQueryData<NotificationsPayload>(['notifications'], (old) => {
        if (!old) return old;
        let unread = old.unread;
        const items = old.items.map((n) => {
          if (idSet.has(n.id) && !n.read) {
            unread = Math.max(0, unread - 1);
            return { ...n, read: true };
          }
          return n;
        });
        return { ...old, items, unread };
      });
    },
    onSettled: invalidate,
  });

  const readAllMutation = useMutation({
    mutationFn: () => apiFetch('notifications/read-all', { method: 'POST' }),
    onMutate: () => {
      queryClient.setQueryData<NotificationsPayload>(['notifications'], (old) =>
        old
          ? { ...old, items: old.items.map((n) => ({ ...n, read: true })), unread: 0 }
          : old
      );
    },
    onSettled: invalidate,
  });

  const dismissMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch('notifications/dismiss', { method: 'POST', body: JSON.stringify({ id }) }),
    onMutate: async (id: string) => {
      // Optimistic - drop it from the banner immediately (stays in the inbox).
      // Snapshot first so a failed POST rolls back instead of leaving the banner
      // hidden in the UI but still flagged server-side (it would reappear on reload).
      const previous = queryClient.getQueryData<NotificationsPayload>(['notifications']);
      queryClient.setQueryData<NotificationsPayload>(['notifications'], (old) =>
        old
          ? { ...old, items: old.items.map((n) => (n.id === id ? { ...n, banner: false } : n)) }
          : old
      );
      return { previous };
    },
    onError: (_err, _id, context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(['notifications'], context.previous);
      }
    },
    onSettled: invalidate,
  });

  return {
    items,
    unread,
    banner,
    loading: isLoading,
    error: error?.message ?? null,
    refetch,
    markRead: (ids: string[]) => readMutation.mutate(ids),
    markAllRead: () => readAllMutation.mutate(),
    dismissBanner: (id: string) => dismissMutation.mutate(id),
  };
}
