import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetchData } from '@/api/client';

export type AnnouncementTag = 'release' | 'announcement' | 'news' | 'tip' | 'breaking_news';

export interface Announcement {
  id: number;
  /** ISO 8601 publish date. */
  date: string;
  title: string;
  /** Sanitized HTML (may be empty). */
  body: string;
  tag?: AnnouncementTag | null;
  url?: string | null;
}

interface UseAnnouncementsReturn {
  items: Announcement[];
  loading: boolean;
  error: string | null;
  /** ISO date of the newest item, or null when the feed is empty. */
  newestDate: string | null;
  refresh: () => void;
  refreshing: boolean;
}

/**
 * The global "What's New" / Announcements feed. Hits the nonce-protected
 * `jkd-toolkit/v1/announcements` proxy - the toolkit reads the public Hub news feed
 * server-side, so the SPA never touches the Hub directly. Pass `enabled = false`
 * to skip the fetch (the `/announcements` route only exists when the module
 * ships, i.e. in Lite + Pro, never in a base-only build).
 */
export function useAnnouncements(enabled = true): UseAnnouncementsReturn {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['announcements'],
    enabled,
    staleTime: 5 * 60 * 1000,
    queryFn: () =>
      apiFetchData<{ items: Announcement[] }>('announcements', undefined, 'Failed to load announcements.').then(
        (r) => r.items ?? []
      ),
  });

  const refresh = useMutation({
    mutationFn: () =>
      apiFetchData<{ items: Announcement[] }>(
        'announcements/refresh',
        { method: 'POST' },
        'Failed to refresh announcements.'
      ).then((r) => r.items ?? []),
    onSuccess: (items) => qc.setQueryData(['announcements'], items),
  });

  const items = query.data ?? [];

  return {
    items,
    loading: enabled && query.isPending,
    error: query.error ? String(query.error) : null,
    newestDate: items[0]?.date ?? null,
    refresh: () => refresh.mutate(),
    refreshing: refresh.isPending,
  };
}
