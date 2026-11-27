import type { ReactNode } from 'react';
import { ExternalLink, Crown } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { GateShell } from '@/components/access/GateShell';
import { useEnvatoLimit } from '@/components/access/useEnvatoLimit';
import envatoLogo from '@/assets/envato.svg';

/**
 * The ONE screen every Envato-limited surface shows in place of its feature.
 *
 * Distinct from the Pro gates next to it, and the difference has to reach the
 * reader: nothing here is missing or unactivated. The licence is valid and the
 * feature is simply outside what an Envato licence covers, so the copy names
 * Envato, names what is not included, and says a licence bought from us does
 * include it. A generic "upgrade to unlock" would read as a bug to someone who
 * has already paid.
 *
 * `description` is the one sentence that changes per feature; everything else -
 * the mark, the two routes out (buy from us, or upgrade the Envato license you
 * already own), the CTA, the article link - is fixed so the surfaces read as one
 * consistent boundary rather than four separate walls.
 */
/** Both ways out, in one sentence. Named on every Envato surface, because a
 *  customer who already paid on the marketplace needs to hear that the upgrade
 *  path exists - not only the buy-from-us one. */
function routesOut(): string {
  return __( 'You can buy a license from us, or upgrade the Envato license you already own.', 'jkd-toolkit' );
}

export function EnvatoLimitScreen({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  const { upgradeUrl, kbUrl } = useEnvatoLimit();

  return (
    // The full-screen form keeps to the one per-feature sentence: the button
    // and the article carry the routes out, so the copy does not repeat them.
    <GateShell image={envatoLogo} title={title} description={description}>
      {upgradeUrl && (
        <Button asChild>
          <a href={upgradeUrl} target="_blank" rel="noopener noreferrer">
            <Crown data-icon="inline-start" aria-hidden />
            {__( 'Upgrade your license', 'jkd-toolkit' )}
          </a>
        </Button>
      )}
      {kbUrl && (
        <Button asChild variant="link" className="h-auto p-0 font-medium">
          <a href={kbUrl} target="_blank" rel="noopener noreferrer">
            {__( 'What an Envato license covers', 'jkd-toolkit' )}
            <ExternalLink data-icon="inline-end" aria-hidden />
          </a>
        </Button>
      )}
    </GateShell>
  );
}

/**
 * The inline form of the same message, for a surface that stays usable.
 *
 * Updates and Demos are not walled off - the customer still needs to see that a
 * new version exists, or which demos ship with the theme - so the limit is a
 * band above the content rather than a screen instead of it.
 */
export function EnvatoLimitNotice({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  const { upgradeUrl, kbUrl } = useEnvatoLimit();

  return (
    <Alert variant="warning" className={className}>
      {/* The mark rides INSIDE the title, not in the alert's icon slot: that
          slot is a grid column reserved for an <svg>, so an <img> dropped into
          it took a row of its own and the logo sat above the sentence it
          belongs to. */}
      <AlertTitle>
        <img src={envatoLogo} alt="" aria-hidden className="mr-1.5 inline-block size-4 align-[-3px]" />
        {title}
      </AlertTitle>
      <AlertDescription className="text-[var(--alert-warning-text)]">
        {children} {routesOut()}
        {/* An alert is a sentence, not a toolbar: its actions are links in the
            panel's own ink, so nothing inside competes with the page's real
            buttons for attention. The icons carry no `data-icon`: the size
            variant's icon padding (`[dir=ltr] has-data-[icon=...]:pl-2`) out-ranks
            `p-0` and pushed the crown off the text edge. */}
        <div className="mt-2.5 flex flex-wrap items-center gap-4">
          {upgradeUrl && (
            <Button asChild variant="link" size="sm" className="h-auto p-0 font-medium text-current underline underline-offset-2 hover:opacity-75">
              <a href={upgradeUrl} target="_blank" rel="noopener noreferrer">
                <Crown aria-hidden />
                {__( 'Upgrade your license', 'jkd-toolkit' )}
              </a>
            </Button>
          )}
          {kbUrl && (
            <Button asChild variant="link" size="sm" className="h-auto p-0 font-medium text-current underline underline-offset-2 hover:opacity-75">
              <a href={kbUrl} target="_blank" rel="noopener noreferrer">
                {__( 'What an Envato license covers', 'jkd-toolkit' )}
                <ExternalLink aria-hidden />
              </a>
            </Button>
          )}
        </div>
      </AlertDescription>
    </Alert>
  );
}
