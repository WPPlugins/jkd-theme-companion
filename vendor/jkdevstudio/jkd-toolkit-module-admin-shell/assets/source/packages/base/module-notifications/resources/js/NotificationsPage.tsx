import { __ } from '@wordpress/i18n';
import { Check, CheckCheck } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { PageHeader } from '@/components/ui/page-header';
import { useNotifications, type NotificationItem, type NotificationType } from './useNotifications';

/**
 * Notifications inbox - BASE.
 *
 * Renders the full local notification history (newest-first) with read/unread
 * styling. Messages are pushed from PHP via `\JkdToolkit\Notices::push()`; this page only
 * reads them and toggles per-user read state. Banner-flagged entries also show
 * up in the top NoticeBar - this page is the durable record.
 */
const TYPE_VARIANT: Record<NotificationType, 'info' | 'success' | 'warning' | 'error'> = {
  info: 'info',
  success: 'success',
  warning: 'warning',
  error: 'error',
};

function formatWhen(ts: number): string {
  if (!ts) return '';
  return new Date(ts * 1000).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function NotificationCard({
  item,
  onRead,
}: {
  item: NotificationItem;
  onRead: (id: string) => void;
}) {
  return (
    <Card size="sm">
      <CardContent className="flex items-start gap-3">
        {/* Unread dot only - a read notification renders no dot (no phantom
            transparent placeholder taking up space). */}
        {!item.read && (
          <span
            className="mt-1.5 size-2 flex-shrink-0 rounded-full bg-primary"
            aria-hidden="true"
          />
        )}
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={TYPE_VARIANT[item.type]} size="sm">
              {item.type}
            </Badge>
            {/* No icon next to the label here - the type badge already carries
                the visual cue. Icons are a banner-only affordance. */}
            {item.title ? (
              <span className="text-sm font-medium text-foreground">{item.title}</span>
            ) : null}
            {item.created_at ? (
              <span className="text-xs text-muted-foreground">{formatWhen(item.created_at)}</span>
            ) : null}
          </div>
          {item.body ? <p className="text-sm text-muted-foreground">{item.body}</p> : null}
          {item.action ? (
            <a
              href={item.action.url}
              className="inline-block text-sm font-medium text-primary underline underline-offset-4"
            >
              {item.action.label}
            </a>
          ) : null}
        </div>
        {!item.read ? (
          <Button
            variant="ghost"
            size="icon-sm"
            className="hover:bg-gray-50"
            onClick={() => onRead(item.id)}
            aria-label={__('Mark as read', 'jkd-toolkit')}
            title={__('Mark as read', 'jkd-toolkit')}
          >
            <Check className="size-4" aria-hidden="true" />
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

export default function NotificationsPage() {
  const { items, unread, loading, error, refetch, markRead, markAllRead } = useNotifications();

  return (
    <div className="space-y-6">
      <PageHeader
        title={__('Notifications', 'jkd-toolkit')}
        description={__('Messages from the toolkit and your theme.', 'jkd-toolkit')}
        actions={
          unread > 0 ? (
            <Button variant="primary" size="sm" onClick={() => markAllRead()}>
              <CheckCheck className="size-4" aria-hidden="true" />
              {__('Mark all read', 'jkd-toolkit')}
            </Button>
          ) : undefined
        }
      />

      {loading && (
        <Card>
          <CardContent className="space-y-3 py-6">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </CardContent>
        </Card>
      )}

      {!loading && error && <ErrorState message={error} onRetry={refetch} />}

      {!loading && !error && items.length === 0 && (
        <EmptyState
          description={__('No notifications yet. Messages from the toolkit and your theme will appear here.', 'jkd-toolkit')}
        />
      )}

      {!loading && !error && items.length > 0 && (
        <div className="flex max-w-card-action flex-col gap-3">
          {items.map((item) => (
            <NotificationCard key={item.id} item={item} onRead={(id) => markRead([id])} />
          ))}
        </div>
      )}
    </div>
  );
}
