import { NavLink } from 'react-router';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import { useAppStore, type CustomizerPage } from '../../store/appStore';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { useLicenseGate } from '@packages/module-license/resources/js/useLicenseGate';
import { useProLock } from '@/components/access/useProLock';
import { useNotifications } from '@packages/module-notifications/resources/js/useNotifications';
import { useActiveSubPage } from '../../hooks/useActiveSubPage';
import { cn } from '../../lib/utils';
import { resolveIcon } from '../../lib/iconRegistry';
import { getExtensions } from '../../lib/extensions';
import { isNavItemListed } from '../../lib/edition';
import {
  ICON_SIZE,
  ITEM_PADDING_X,
  isItemAccessible,
  renderScopedNavItem,
  SidebarLabel,
  SidebarSection,
} from './sidebarPrimitives';
import { ActionButtonsBlock } from './ActionButtonsBlock';
import { BrandHeader } from './BrandHeader';

export default function Sidebar() {
  const { availableModules } = useAppStore();

  const scope = useActiveSubPage();

  // License gate state - drives padlock badges on licensed entries. We never
  // hide locked entries from the sidebar: they stay visible so the user
  // knows what they'd unlock by activating. While the status is still
  // resolving we paint NO locks: an active Pro license would otherwise flash
  // padlocks on every refresh until the status request returns.
  const { isActive: licenseActive, loading: licenseLoading } = useLicenseGate();
  const showLock = !licenseActive && !licenseLoading;

  // Unread notifications count - drives the badge on the Notifications nav item.
  const { unread } = useNotifications();

  const itemBaseClasses = cn(
    'flex items-center gap-2.5 rounded-lg text-sm py-[7px] transition-colors duration-200 relative',
    ITEM_PADDING_X
  );

  // Filter scope items by module presence. Gated mirrors (`gated: true`) render
  // as a padlocked mirror when not accessible, so the item set + ORDER stay the
  // same once a companion is on the site (locked items sink to the bottom).
  // Non-gated items hide when their backing PHP module isn't loaded.
  const visibleScopeItems = scope.items.filter((item) => isNavItemListed(item, availableModules));

  // Locked (not-yet-accessible) entries always sink to the BOTTOM of the list,
  // regardless of their declared position. A stable partition (filter, not sort)
  // keeps the relative order within each group; once the license activates the
  // items become accessible and the natural order returns.
  const orderCtx = { showLock, availableModules };
  const orderedScopeItems = [
    ...visibleScopeItems.filter((item) => isItemAccessible(item, orderCtx)),
    ...visibleScopeItems.filter((item) => !isItemAccessible(item, orderCtx)),
  ];

  // Theme Options schema pages + the static System/Advanced sub-page render ONLY
  // when the Theme Options module is actually present (Pro Companion). That whole
  // schema-driven nav is owned by module-theme-options and contributed via the
  // extensions registry - the host never imports the Pro-only module. In a
  // JkdToolkit Lite install the module is absent, so the scope shows only the
  // Customizer fallback below.
  const wantsThemeOptionsSchema =
    scope.dynamicSection === 'theme-options-schema' &&
    availableModules.theme_options === true;
  const ThemeOptionsSchemaNav = getExtensions().themeOptionsSchemaNav;

  // The Customizer hotlinks block lives at the bottom of the Theme Options scope
  // in BOTH states: when the module is absent (base/bundled/Lite) it sits under a
  // "this is a Pro feature, meanwhile use the Customizer" upsell alert; when the
  // module is present the upsell drops away and the Customizer links remain as a
  // handy companion to the real nav (Customizer = styling, Theme Options =
  // functionality - the two are complementary, not mutually exclusive). Built
  // here (host-owned so it also shows in Lite) and handed to the schema nav via
  // `customizerSlot` so it keeps its place BETWEEN the dynamic pages and System.
  const customizerPages = useAppStore((s) => s.customizerPages);
  const showCustomizerFallback =
    scope.dynamicSection === 'theme-options-schema' && customizerPages.length > 0;
  const customizerFallback = showCustomizerFallback ? (
    <ThemeOptionsCustomizerFallback
      pages={customizerPages}
      itemBaseClasses={itemBaseClasses}
    />
  ) : null;

  return (
    <aside className="flex flex-col min-h-0 flex-1 w-[260px] bg-white rounded-lg shadow-sm relative z-20 overflow-hidden" aria-label={__( 'Theme navigation', 'jkd-toolkit' )}>
      {/* Header - one structural shell across every page (same px-3 py-2 box,
          same size-8 leading mark, same title/subtitle typography). Only the
          CONTENT differs: a scope that declares `header` (Theme Options, Fonts)
          fills it with an IconBox + section title/description; the Dashboard
          fills it with the theme thumbnail + name + version. */}
      {scope.header ? (
        <SidebarContextHeader header={scope.header} />
      ) : (
        <BrandHeader className="px-3 py-2 border-b border-gray-100" />
      )}

      {/* Navigation - scope-aware Level 2 items.
          flex+gap, NOT space-y: with `important: true` (tailwind.config.js) the
          space-y `> * ~ *` rule (specificity 0,3,0) beats any `mt-*` on a child
          (0,1,0) even though both are !important - so section dividers below
          (SidebarSection's `mt-3`) could never set their own top gap. `gap`
          spaces items without emitting that override. */}
      <nav className="flex-1 p-[10px] flex flex-col gap-px overflow-x-hidden" aria-label={__( 'Theme pages', 'jkd-toolkit' )}>
        {orderedScopeItems.map((item) =>
          renderScopedNavItem(
            item.id === 'notifications' ? { ...item, badge: unread } : item,
            {
              itemBaseClasses,
              showLock,
              availableModules,
            }
          )
        )}

        {/* Theme Options schema nav (dynamic pages + System) is module-owned and
            arrives via the extensions registry - present only when the Pro
            module is loaded. It renders the host-provided Customizer fallback in
            its slot to keep the Customizer above the System group. When the
            module is absent, the Customizer fallback renders on its own. */}
        {wantsThemeOptionsSchema && ThemeOptionsSchemaNav ? (
          <ThemeOptionsSchemaNav
            showLock={showLock}
            itemBaseClasses={itemBaseClasses}
            customizerSlot={customizerFallback}
          />
        ) : (
          customizerFallback
        )}
      </nav>

      {/* Pinned bottom cluster. Search always shows (base shell helper); the
          What's New launcher self-gates on the announcements module (Lite + Pro,
          absent in base). The Upgrade CTA is contributed by the optional
          marketing module via the extension registry (absent otherwise). */}
      {(() => {
        const Dock = getExtensions().sidebarDock;
        return Dock ? <Dock /> : null;
      })()}
      <ActionButtonsBlock />
      {(() => {
        const Cta = getExtensions().sidebarCta;
        return Cta ? <Cta /> : null;
      })()}

      {/* The "powered by" attribution now lives in the native WP admin footer
          on the Dashboard (admin_footer_text), so it isn't duplicated here. */}
    </aside>
  );
}

/**
 * The Theme Options sidebar when the module is GATED (absent). Renders a friendly
 * "this is a Pro feature" alert (CTA varies by lock reason) and the registered
 * top-level Customizer pages as external hotlinks, so the user can still tweak the
 * essentials. Only ever rendered when Theme Options is absent (never a stub).
 */
function ThemeOptionsCustomizerFallback({
  pages,
  itemBaseClasses,
}: {
  pages: CustomizerPage[];
  itemBaseClasses: string;
}) {
  const { reason, lockHref } = useProLock();
  const proPlugin = useAppStore((s) => s.proPlugin);
  // The upsell alert shows only while Theme Options is locked. With the module
  // present, the Customizer links stay but the "unlock the editor" pitch goes.
  const themeOptionsActive = useAppStore((s) => s.availableModules.theme_options === true);

  // Reason-aware CTA. For the companion case we branch on the Pro plugin's ACTUAL
  // on-disk state: an installed-but-inactive plugin needs ACTIVATION (a native WP
  // URL), never a fresh install. Missing -> install; license inactive -> activate
  // the license; freemium -> upgrade. The sidebar header already names the page,
  // so the alert title stays generic (no "Theme Options" repeat).
  const proInstalled = proPlugin?.state === 'installed' && !!proPlugin.activate_url;
  let ctaLabel: string;
  let ctaHref: string;
  let ctaExternal = false;
  if (reason === 'companion') {
    if (proInstalled) {
      ctaLabel = __( 'Activate the Pro plugin', 'jkd-toolkit' );
      ctaHref = proPlugin!.activate_url;
      ctaExternal = true;
    } else {
      ctaLabel = __( 'Install the Pro plugin', 'jkd-toolkit' );
      ctaHref = lockHref;
    }
  } else if (reason === 'license') {
    ctaLabel = __( 'Activate your license', 'jkd-toolkit' );
    ctaHref = lockHref;
  } else {
    ctaLabel = __( 'Upgrade to Pro', 'jkd-toolkit' );
    ctaHref = lockHref;
  }

  const ctaClass = 'mt-1.5 flex w-fit items-center font-medium text-primary hover:underline';

  return (
    <>
      {!themeOptionsActive && (
        <Alert variant="brand" icon={Sparkles} className="mt-2">
          <AlertTitle>{__( 'Unlock the full editor', 'jkd-toolkit' )}</AlertTitle>
          <AlertDescription>
            {__( "It's a Pro feature. Meanwhile, you can tweak the essentials in the Customizer below.", 'jkd-toolkit' )}
            {ctaExternal ? (
              <a href={ctaHref} className={ctaClass}>{ctaLabel}</a>
            ) : (
              <NavLink to={ctaHref} className={ctaClass}>{ctaLabel}</NavLink>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Same bordered SidebarSection chrome as the System/Advanced group, so the
          Customizer reads as a peer section with a matching divider. */}
      {pages.length > 0 && (
        <SidebarSection title={__( 'Customizer', 'jkd-toolkit' )} showLabel isFirst={false}>
          {pages.map((p) => {
            const Icon = resolveIcon(p.icon || 'Paintbrush');
            return (
              <a
                key={p.id}
                href={p.url}
                className={cn(itemBaseClasses, 'text-gray-500 hover:text-brand hover:bg-brand/5')}
                title={p.description || p.title}
              >
                <Icon size={ICON_SIZE} className="flex-shrink-0" />
                <SidebarLabel>
                  <span className="flex-1 truncate">{p.title}</span>
                  <ArrowUpRight size={14} className="ml-auto flex-shrink-0 text-gray-400" aria-hidden="true" />
                </SidebarLabel>
              </a>
            );
          })}
        </SidebarSection>
      )}
    </>
  );
}

function SidebarContextHeader({
  header,
}: {
  header: { title: string; description: string; iconName: string };
}) {
  const Icon = resolveIcon(header.iconName);
  return (
    <div className="flex items-center gap-3 px-3 py-2 border-b border-gray-100 overflow-hidden">
      <div className="flex size-8 flex-shrink-0 items-center justify-center rounded-lg bg-gray-50 text-gray-500">
        <Icon size={16} aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <span className="text-gray-900 text-[14px] font-semibold block leading-tight whitespace-nowrap truncate">
          {header.title}
        </span>
        {header.description && (
          <span className="text-gray-400 text-xs block leading-tight whitespace-nowrap truncate mt-px">
            {header.description}
          </span>
        )}
      </div>
    </div>
  );
}
