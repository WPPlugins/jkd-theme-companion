import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react';
import { Search } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import { Button } from '../ui/button';
import { SearchOverlay } from './SearchOverlay';

/**
 * Action Buttons block - sidebar launcher cluster pinned to the bottom of the
 * sidebar, above the Upgrade CTA.
 *
 * The command-palette Search (bound to ⌘/ / Ctrl-/; ⌘K is reserved by
 * browsers/WordPress native search) is part of the BASE shell and ALWAYS shows -
 * it is a plain navigation helper, never behind a paywall. Auto-mounted
 * launchers (e.g. What's New) self-register by living at the convention path
 *   packages/<tier>/module-*​/resources/js/sidebar-actions/*Launcher.tsx
 * exporting a DEFAULT React component. The `Launcher` suffix is the mounting
 * contract - sibling files (panels, helpers) in the same folder are not
 * auto-mounted. Each launcher GATES ITSELF on its backing module's runtime
 * presence (`availableModules.<slug>`) and returns null when absent, so the
 * cluster needs no edition check here.
 */

// Discover launchers across both tiers; *Launcher.tsx only so sibling files
// (panels/helpers) aren't treated as entry points (they lack a default export).
const launchers = import.meta.glob<{ default: ComponentType }>(
  '/packages/*/module-*/resources/js/sidebar-actions/*Launcher.tsx'
);

const launcherComponents = Object.entries(launchers)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, loader]) => ({
    path,
    Component: lazy(loader),
  }));

export function ActionButtonsBlock() {
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    // ⌘/ (Ctrl-/) - ⌘K is taken by Firefox's search-bar focus and WordPress's
    // own block-editor shortcuts, so the palette would never open reliably.
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === '/') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <div className="flex items-stretch gap-2 px-3 pb-3">
        <Button
          type="button"
          variant="field"
          onClick={() => setSearchOpen(true)}
          className="group flex-1 justify-start gap-2 pl-2.5 pr-2 font-normal text-muted-foreground"
          aria-label={__( 'Open search', 'jkd-toolkit' )}
        >
          <Search size={15} className="shrink-0" aria-hidden />
          <span className="flex-1 truncate">{__( 'Search...', 'jkd-toolkit' )}</span>
          {/* Hint: pure typography - no background, border, shadow or padding.
              Every property WordPress's native `kbd` element style sets is
              re-stated as a Tailwind utility so the (0,1,0) utility specificity
              wins over WP's (0,0,1) element rule; the color accents on hover. */}
          <kbd className="hidden h-5 shrink-0 select-none items-center border-0 bg-transparent p-0 text-[11px] font-medium leading-none tracking-tight text-muted-foreground shadow-none transition-colors group-hover:text-foreground sm:inline-flex">
            ⌘/
          </kbd>
        </Button>
        {launcherComponents.map(({ path, Component }) => (
          <Suspense key={path} fallback={null}>
            <Component />
          </Suspense>
        ))}
      </div>
      <SearchOverlay open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
