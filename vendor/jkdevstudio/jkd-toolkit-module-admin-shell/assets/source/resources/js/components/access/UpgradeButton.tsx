import { __ } from '@wordpress/i18n';
import { Link } from 'react-router';
import { resolveUpgradeUrl } from '@packages/module-upgrade/resources/js/lib/upgradeCta';
import { Button } from '@/components/ui/button';
import { resolveIcon } from '@/lib/iconRegistry';
import { useProLock } from './useProLock';

/**
 * The inline "Upgrade" action for a locked spot on a free site. Renders only
 * while the marketing layer is on, so it is safe to drop next to any padlock:
 * a bundled or licensed site gets nothing. Opens the configured upgrade URL,
 * or the in-app Upgrade page when the theme set none.
 */
export function UpgradeButton({ label, className }: { label?: string; className?: string }) {
  const { reason, lockHref } = useProLock();
  if (reason !== 'marketing') return null;

  const Icon = resolveIcon(window.__JKD_TOOLKIT__?.upgradeCta?.icon || 'Crown');
  const content = (
    <>
      <Icon size={14} aria-hidden />
      {label ?? __('Upgrade to Pro', 'jkd-toolkit')}
    </>
  );
  const url = resolveUpgradeUrl();

  return (
    <Button asChild variant="primary" size="sm" className={className}>
      {url ? (
        <a href={url} target="_blank" rel="noopener noreferrer">{content}</a>
      ) : (
        <Link to={lockHref}>{content}</Link>
      )}
    </Button>
  );
}
