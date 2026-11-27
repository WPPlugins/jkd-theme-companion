import { SetupHealth } from './SetupHealth';
import { ResourcesList } from './ResourcesList';
import { getExtensions } from '@/lib/extensions';

/**
 * UtilityRail - the toolkit's single, unified right-hand rail.
 *
 * Mounted once globally in AppLayout beside the page <Outlet/>, so every
 * content screen (Dashboard, Theme Options, Fonts, sub-pages) shares the
 * SAME rail - there is no per-page duplicate. A scope opts out with its
 * `hideRail` flag (subPageScopes), which AppLayout reads.
 *
 * Composition (top to bottom):
 *   1. Sidebar Promo Banner  (no License module, upgrade_cta.banner.title set)
 *   2. Setup checklist       (always - drives first-run completion)
 *   3. Resources             (hidden entirely when no resource links resolve)
 *
 * Each block is a full-width section owning its own padding; the rail renders
 * them on one white panel separated by plain dividers (no nested bordered
 * cards). Search + What's New launchers (ActionButtonsBlock) live in the LEFT
 * navigation sidebar's footer.
 */
export function UtilityRail() {
  return (
    <div className="divide-y divide-border">
      {/* Rail sections contributed by optional modules (e.g. the marketing
          Sidebar Promo Banner) - absent packages contribute nothing. */}
      {getExtensions().railSections.map((Section, i) => (
        <Section key={i} />
      ))}
      <SetupHealth />
      <ResourcesList />
    </div>
  );
}

