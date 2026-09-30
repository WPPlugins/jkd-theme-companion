import { useState, useEffect } from 'react';
import { Megaphone } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import { useAppStore } from '@/store/appStore';
import { Button } from '@/components/ui/button';
import { WhatsNewPanel } from './WhatsNewPanel';
import { useAnnouncements } from '../useAnnouncements';

/**
 * What's New sidebar launcher: a button that opens the announcements feed modal.
 *
 * Auto-mounted by the host SPA from `sidebar-actions/*Launcher.tsx`, and renders
 * only when the `announcements` module is present. The unread dot lights up when
 * the newest feed item is newer than the `lastseen` timestamp in localStorage;
 * opening the panel marks the feed as seen.
 */
const LAST_SEEN_KEY = 'jkd_toolkit_news_lastseen';

export default function WhatsNewLauncher() {
  const available = useAppStore((s) => s.availableModules.announcements === true);
  const [open, setOpen] = useState(false);
  const { items, newestDate, refresh, refreshing } = useAnnouncements(available);
  const [lastSeen, setLastSeen] = useState<string>(() => {
    try {
      return localStorage.getItem(LAST_SEEN_KEY) ?? '';
    } catch {
      return '';
    }
  });

  // ISO 8601 dates sort lexicographically, so a plain string compare works.
  const hasUnread = items.length > 0 && !!newestDate && newestDate > lastSeen;

  useEffect(() => {
    if (open && newestDate) {
      try {
        localStorage.setItem(LAST_SEEN_KEY, newestDate);
      } catch {
        /* private mode / quota - unread dot simply persists, no crash */
      }
      setLastSeen(newestDate);
    }
  }, [open, newestDate]);

  if (!available) return null;

  return (
    <>
      <Button
        type="button"
        variant="brand"
        size="icon"
        onClick={() => setOpen(true)}
        aria-label={hasUnread ? __("What's new (unread updates)", 'jkd-toolkit') : __("What's new", 'jkd-toolkit')}
        title={__("What's New", 'jkd-toolkit')}
      >
        <Megaphone size={16} aria-hidden />
        {hasUnread && (
          <span
            aria-hidden
            // On the brand button a brand dot would vanish - the unread mark is red.
            className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-destructive ring-2 ring-background"
          />
        )}
      </Button>
      <WhatsNewPanel open={open} onOpenChange={setOpen} items={items} onRefresh={refresh} refreshing={refreshing} />
    </>
  );
}
