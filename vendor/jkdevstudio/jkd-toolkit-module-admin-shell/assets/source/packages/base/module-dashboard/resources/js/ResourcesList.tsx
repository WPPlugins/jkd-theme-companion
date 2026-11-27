import { LifeBuoy, MessagesSquare, Star, BookOpen, GraduationCap, History, Globe, Users, Bug, ExternalLink, type LucideIcon } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import { useUrl } from '@/lib/useUrl';

/**
 * ResourcesList - list of external resource links in the Utility Rail.
 *
 * A full-width rail section with the same header type as the other rail blocks
 * (SetupHealth, SidebarPromoBanner). Items: Documentation, Knowledge base,
 * Technical support, Support forum, Changelog, Our website, Customers Hub,
 * Rate us, Report a bug - each rendered only when its URL resolves (toolkit +
 * theme + Hub item-info). When nothing resolves the whole section hides.
 *
 * "Upgrade to Pro" lives ONLY in the dedicated Promo Banner and the
 * left-sidebar bottom button - duplicating it in Resources read as
 * pushy/spammy, so it is not in this list.
 */
interface ResourceItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export function ResourcesList() {
  const docs           = useUrl('docs');
  const knowledgeBase  = useUrl('knowledge_base');
  const support        = useUrl('support');
  // The wp.org forum resolves ONLY in the free edition - LinksResolver drops it
  // once the License module is present, so there is no edition check here. Free
  // users get both doors: our desk (which wants a Hub account) and the forum
  // (which does not).
  const supportForum   = useUrl('support_forum');
  const changelog      = useUrl('changelog');
  const mainWebsite    = useUrl('main_website');
  const customersHub   = useUrl('customers_hub');
  const rate           = useUrl('rate');
  const bugReport      = useUrl('bug_report');

  // Order matters - most relevant for the daily-use admin first, marketing
  // links last. Every item is conditional on its URL resolving; the section hides
  // when nothing renders.
  const items: ResourceItem[] = [];
  if (docs)           items.push({ label: __('Documentation', 'jkd-toolkit'),        href: docs,           icon: BookOpen });
  if (knowledgeBase)  items.push({ label: __('Knowledge base', 'jkd-toolkit'),       href: knowledgeBase,  icon: GraduationCap });
  if (support)        items.push({ label: __('Technical support', 'jkd-toolkit'),    href: support,        icon: LifeBuoy });
  if (supportForum)   items.push({ label: __('Support forum', 'jkd-toolkit'),        href: supportForum,   icon: MessagesSquare });
  if (changelog)      items.push({ label: __('Changelog', 'jkd-toolkit'),            href: changelog,      icon: History  });
  if (mainWebsite)    items.push({ label: __('Our website', 'jkd-toolkit'),          href: mainWebsite,    icon: Globe    });
  if (customersHub)   items.push({ label: __('Customers Hub', 'jkd-toolkit'),        href: customersHub,   icon: Users    });
  if (rate)           items.push({ label: __('Rate us', 'jkd-toolkit'),              href: rate,           icon: Star     });
  if (bugReport)      items.push({ label: __('Report a bug', 'jkd-toolkit'),         href: bugReport,      icon: Bug      });

  if (items.length === 0) return null;

  return (
    <section aria-label={__('Resources', 'jkd-toolkit')} className="space-y-2 p-4">
      {/* Full-width rail section - sits on the shared white panel, separated
          from neighbours by the rail's dividers. Title typography matches the
          peer sections (SetupHealth / SidebarPromoBanner). */}
      <h3 className="text-base font-medium leading-snug text-foreground">
        {__('Resources', 'jkd-toolkit')}
      </h3>
      {/* Explicit m-0 on <ul> + <li> defeats any WP-admin list margins that
          leak through Tailwind's scoped preflight. Rows use -mx-2/px-2 so the
          hover surface extends past the icon while text aligns with the title. */}
      <ul className="m-0 flex flex-col [&>li]:m-0">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.label}>
              <a
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-2 rounded-lg -mx-2 px-2 py-1.5 text-sm text-foreground hover:bg-muted"
              >
                <Icon className="h-4 w-4 text-muted-foreground group-hover:text-foreground" aria-hidden />
                <span className="flex-1 truncate">{item.label}</span>
                <ExternalLink
                  className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-60"
                  aria-hidden
                />
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
