import { Crown, Check } from 'lucide-react';
import { Link } from 'react-router';
import { __ } from '@wordpress/i18n';
import { useUpgradeCta } from './lib/upgradeCta';
import { Button } from '@/components/ui/button';
import { DismissButton } from '@/components/ui/dismiss-button';
import { useDismissed } from '@/hooks/useDismissed';

/**
 * SidebarPromoBanner - top-of-rail Pro pitch.
 *
 * Hero image + title + subtitle + up to 5 feature bullets + Upgrade button.
 * Content comes from `upgrade_cta.banner` in jkd.config.php (emitted only
 * when the License module is absent; otherwise the hook's `cta` is null). Hides itself when the banner has no title or when no
 * upgrade URL resolves or once the user dismissed it (key `sidebar-banner`,
 * permanent, per user); the toolkit never ships a placeholder banner.
 *
 * Renders as a full-width rail section (no bordered card); the rail's dividers
 * separate it from the peer blocks (SetupHealth, ResourcesList).
 */
export function SidebarPromoBanner() {
  const { cta, resolveUrl } = useUpgradeCta();
  const { dismissed, dismiss } = useDismissed('sidebar-banner');
  const url = resolveUrl();

  if (!cta || !cta.enabled || !url || dismissed) return null;

  const banner = cta.banner;
  if (!banner || !banner.title) return null;

  const features = (banner.features ?? []).slice(0, 5);

  return (
    <section data-utm-content="sidebar-banner" className="relative space-y-3 p-4" aria-label={__('Upgrade to Pro', 'jkd-toolkit')}>
      <DismissButton onClick={dismiss} className={banner.image ? 'absolute right-2 top-2 bg-background/80' : 'absolute right-2 top-2'} />
      {banner.image && (
        <img
          src={banner.image}
          alt=""
          aria-hidden
          className="h-28 w-full rounded-lg object-cover"
          loading="lazy"
        />
      )}
      <div>
        <h3 className="text-base font-medium leading-snug text-foreground">{banner.title}</h3>
        {banner.subtitle && (
          <p className="text-sm text-muted-foreground">{banner.subtitle}</p>
        )}
      </div>
      {features.length > 0 && (
        <ul className="space-y-1.5 text-sm text-foreground">
          {features.map((feat) => (
            <li key={feat} className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      )}
      {/* Button + its escape-hatch link form one group: 8px between them. */}
      <div className="space-y-2">
          <Button asChild className="w-full jkd-toolkit-upgrade-beam" size="md">
            <a href={url} target="_blank" rel="noopener noreferrer">
              <Crown className="h-4 w-4" aria-hidden />
              {cta.label || __('Upgrade to Pro', 'jkd-toolkit')}
            </a>
          </Button>
          {/* Subtle, link-styled escape hatch to the full comparison - must not
              compete with the Upgrade button above. */}
          <Link
            to="/free-vs-pro"
            className="block text-center text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground"
          >
            {__('See everything in Pro', 'jkd-toolkit')}
          </Link>
        </div>
    </section>
  );
}
