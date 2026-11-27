import { __ } from '@wordpress/i18n';
import { Link, useLocation } from 'react-router';
import { Alert } from '../ui/alert';
import { resolveIcon } from '../../lib/iconRegistry';
import type { Notice } from '../../hooks/useNotices';

interface NoticeBarProps {
  notices: Notice[];
  onDismiss: (id: string) => void;
}

/**
 * In-SPA route target for a notice action, or null for any other URL. PHP builds
 * its links with `AdminUrl::url('#/route')`, an absolute URL of this same page,
 * so the hash is the route whenever the part before it is the page we are on.
 * "The page" is the admin screen (`page=`), not the whole query string: the
 * address can carry one-off arguments the link was built without.
 */
export function internalPath(url: string, current: string): string | null {
  const hash = url.indexOf('#/');
  if (hash < 0) return null;
  const here = new URL(current);
  const target = new URL(url.slice(0, hash) || current, current);
  const same =
    target.origin === here.origin &&
    target.pathname === here.pathname &&
    target.searchParams.get('page') === here.searchParams.get('page');
  return same ? url.slice(hash + 1) : null;
}

/**
 * Renders the in-SPA notice list. Layout (max-width, outer padding) is owned
 * by the canonical content container in AppLayout - this component only
 * renders the cards themselves on top of the shared Alert primitive.
 */
export function NoticeBar({ notices, onDismiss }: NoticeBarProps) {
  const { pathname } = useLocation();

  // A notice whose only action points at the page the user is already on is
  // noise - it reads as "something is still wrong here" while the fix screen
  // is open. Drop it while that route is active.
  const visible = notices.filter((notice) => {
    const path = notice.action_url ? internalPath(notice.action_url, window.location.href) : null;
    return !path || !(pathname === path || pathname.startsWith(path + '/'));
  });

  if (visible.length === 0) return null;

  return (
    <div className="space-y-2">
      {visible.map((notice) => {
        const dismissable = notice.dismissable !== false;
        const Icon = notice.icon ? resolveIcon(notice.icon) : undefined;
        // Tone, underline and hover come from the Alert primitive - only the
        // inline spacing and weight are this component's business.
        const linkClass = 'ml-2 font-medium';
        const path = notice.action_url ? internalPath(notice.action_url, window.location.href) : null;
        const label = notice.action_label || __( 'View', 'jkd-toolkit' );
        return (
        <Alert
          key={notice.id}
          variant={notice.type}
          icon={Icon}
          dismissable={dismissable}
          onDismiss={dismissable ? () => onDismiss(notice.id) : undefined}
        >
          <p className="text-sm">
            {notice.message}
            {path ? (
              <Link to={path} className={linkClass}>{label}</Link>
            ) : notice.action_url ? (
              <a href={notice.action_url} className={linkClass}>{label}</a>
            ) : null}
          </p>
        </Alert>
        );
      })}
    </div>
  );
}
