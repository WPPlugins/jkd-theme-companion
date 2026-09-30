import { useState } from 'react';
import { Navigate } from 'react-router';
import { __, sprintf } from '@wordpress/i18n';
import {
  Check,
  Lock,
  Crown,
  BookOpen,
  LifeBuoy,
  MessagesSquare,
  History,
  Map,
  Globe,
  Star,
  Megaphone,
  GraduationCap,
  type LucideIcon,
} from 'lucide-react';
import { useAppStore } from '@/store/appStore';
import { BrandHeader } from '@/components/layout/BrandHeader';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useLite } from './lib/liteInstall';

type Plan = 'free' | 'lite' | 'pro';

interface ResourceBox {
  key: string;
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
}

/**
 * Dedicated Upgrade marketing page - a standalone, centered card (its own header
 * mirrors the nav sidebar brand block). Rendered OUTSIDE AppLayout via a
 * top-level route, ONLY in the marketing layer (the `upgradeCta` payload is
 * emitted solely when the License module is absent). A bundled/licensed build
 * has no payload -> bounce home.
 */
export default function UpgradePage() {
  const cta = useAppStore((s) => s.upgradeCta);
  const links = useAppStore((s) => s.links);
  const welcome = useAppStore((s) => s.welcome);
  const previewImage = useAppStore((s) => s.themePreviewImage);
  const themeBaseName = useAppStore((s) => s.themeBaseName);
  const features = useAppStore((s) => s.features);
  const faq = useAppStore((s) => s.faq);
  const lite = useLite();

  const [plan, setPlan] = useState<Plan>('free');

  if (!cta) {
    return <Navigate to="/" replace />;
  }

  // Brief feature list with per-tier availability so it can light up under the
  // selected plan (free always on, Lite rows on Lite/Pro, Pro rows on Pro).
  const brief = (features ?? [])
    .filter((f) => f.brief)
    .map((f) => ({
      feature: f.feature,
      free: f.base !== false,
      lite: f.lite !== false,
      pro: f.pro !== false,
    }));
  const upgradeUrl = cta.direct_url || cta.url || null;
  const description =
    welcome.description ||
    __('Get everything this theme has to offer.', 'jkd-toolkit');

  const resources = buildResources(links);
  const legal = buildLegal(links);
  const preview = previewImage || welcome.screenshot || '';

  const baseName = themeBaseName || __('Theme', 'jkd-toolkit');
  const tierActive = (tier: 'free' | 'lite' | 'pro') =>
    plan === 'pro' ? true : plan === 'lite' ? tier !== 'pro' : tier === 'free';

  return (
    <div data-utm-content="upgrade-page" className="min-h-[calc(100vh-2rem)] w-full bg-muted/30 p-4">
      {/* Left-aligned (not centered), no extra top padding. */}
      <div className="w-full max-w-xl">
        {/* Same slab as every other surface - border plus a hard bottom edge. */}
        <div className="jkd-slab overflow-hidden rounded-xl bg-white">
          {/* Header - mirrors the nav sidebar brand block; half the vertical pad.
              No bottom border: the preview image starts immediately below. */}
          <div className="px-6 py-2">
            <BrandHeader />
          </div>

          {/* Preview image directly under the header (the dashboard screenshot). */}
          {preview && (
            <img
              src={preview}
              alt=""
              aria-hidden
              className="block h-auto w-full"
            />
          )}

          <div className="space-y-6 px-6 py-6">
            {/* Intro */}
            <div className="space-y-2 text-center">
              <h1 className="text-xl font-semibold tracking-tight text-foreground">
                {cta.label || __('Upgrade to Pro', 'jkd-toolkit')}
              </h1>
              <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
                {cta.message || description}
              </p>
            </div>

            {/* Inline feature list - lights up with the selected plan. */}
            {brief.length > 0 && (
              <ul className="grid gap-2 sm:grid-cols-2">
                {brief.map((f) => {
                  const active = f.free || (f.lite && plan !== 'free') || (f.pro && plan === 'pro');
                  return (
                    <li
                      key={f.feature}
                      className={cn(
                        'flex items-center gap-2 text-sm transition-colors',
                        active ? 'text-foreground' : 'text-muted-foreground/60'
                      )}
                    >
                      {active ? (
                        // Every active item is green - no blue (theme-color) check.
                        <Check size={16} className="shrink-0 text-emerald-500" aria-hidden />
                      ) : (
                        <Lock size={14} className="shrink-0 opacity-50" aria-hidden />
                      )}
                      <span className="truncate">{f.feature}</span>
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Plan picker - 3 button-styled radios. */}
            <RadioGroup value={plan} onValueChange={(v) => setPlan(v as Plan)} className="gap-2">
              <PlanOption
                value="free"
                active={plan === 'free'}
                title={sprintf(/* translators: %s: theme name */ __('%s Free', 'jkd-toolkit'), baseName)}
                subtitle={__('Your current plan', 'jkd-toolkit')}
              />
              <PlanOption
                value="lite"
                active={plan === 'lite'}
                title={__('JKD Theme Companion', 'jkd-toolkit')}
                subtitle={__('Free companion with more features', 'jkd-toolkit')}
              />
              <PlanOption
                value="pro"
                active={plan === 'pro'}
                title={sprintf(/* translators: %s: theme name */ __('%s Pro', 'jkd-toolkit'), baseName)}
                subtitle={__('Everything included', 'jkd-toolkit')}
                price={cta.price}
              />
            </RadioGroup>

            {/* Action - depends on the selected plan. */}
            {plan === 'pro' ? (
              upgradeUrl ? (
                <Button asChild className="w-full">
                  <a href={upgradeUrl} target="_blank" rel="noopener noreferrer">
                    <Crown className="size-4" aria-hidden />
                    {cta.label || __('Upgrade to Pro', 'jkd-toolkit')}
                    {cta.price ? ` - ${cta.price}` : ''}
                  </a>
                </Button>
              ) : (
                <Button className="w-full" disabled>
                  <Crown className="size-4" aria-hidden />
                  {cta.label || __('Upgrade to Pro', 'jkd-toolkit')}
                </Button>
              )
            ) : plan === 'lite' ? (
              lite.state === 'active' ? (
                <Button className="w-full" variant="secondary" disabled>
                  {__('JKD Theme Companion is active', 'jkd-toolkit')}
                </Button>
              ) : (
                <Button asChild className="w-full" variant="secondary">
                  <a href={lite.installUrl}>
                    {lite.state === 'installed'
                      ? __('Activate JKD Theme Companion', 'jkd-toolkit')
                      : __('Install JKD Theme Companion', 'jkd-toolkit')}
                  </a>
                </Button>
              )
            ) : (
              <Button className="w-full" disabled>
                {__('Select a plan to continue', 'jkd-toolkit')}
              </Button>
            )}

            {/* FAQ - framework-owned copy. Set apart from the card above with a
                solid divider + its own top padding. */}
            {faq && faq.length > 0 && (
              <div className="-mx-6 space-y-3 border-t border-border px-6 pt-6">
                <h2 className="text-center text-lg font-semibold text-foreground">
                  {__('Frequently asked questions', 'jkd-toolkit')}
                </h2>
                <Accordion type="single" collapsible className="w-full">
                  {faq.map((item, i) => (
                    <AccordionItem key={i} value={`faq-${i}`}>
                      <AccordionTrigger>{item.q}</AccordionTrigger>
                      <AccordionContent>{item.a}</AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
                {links.faq && (
                  <div className="text-center">
                    <Button variant="link" asChild>
                      <a href={links.faq} target="_blank" rel="noopener noreferrer">
                        {__('See the full FAQ', 'jkd-toolkit')}
                      </a>
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* Resources - small gray icon boxes with compact tooltips. */}
            {resources.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-sm font-semibold text-foreground">{__('Resources', 'jkd-toolkit')}</h2>
                <div className="flex flex-wrap gap-1.5">
                  {resources.map((r) => {
                    const Icon = r.icon;
                    return (
                      <Tooltip key={r.key}>
                        <TooltipTrigger asChild>
                          <a
                            href={r.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={r.label}
                            className="flex size-8 items-center justify-center rounded-lg bg-gray-50 text-muted-foreground transition-colors hover:bg-secondary hover:text-secondary-foreground"
                          >
                            <Icon size={15} aria-hidden />
                          </a>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-[220px] px-2.5 py-1.5">
                          {/* Wrap both lines in ONE flex item so they stack
                              tightly - two bare <p> would each be a flex child of
                              the tooltip's row layout and blow the box up. */}
                          <span className="flex flex-col gap-0.5">
                            <span className="font-medium leading-tight">{r.label}</span>
                            <span className="text-xs leading-snug opacity-80">{r.description}</span>
                          </span>
                        </TooltipContent>
                      </Tooltip>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Legal */}
            {legal.length > 0 && (
              <div className="-mx-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-border px-6 pt-6 text-xs text-muted-foreground">
                {legal.map((l) => (
                  <a
                    key={l.href}
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:text-foreground"
                  >
                    {l.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** One button-styled radio row in the plan picker. */
function PlanOption({
  value,
  active,
  title,
  subtitle,
  price,
}: {
  value: Plan;
  active: boolean;
  title: string;
  subtitle: string;
  price?: string;
}) {
  return (
    <label
      htmlFor={`plan-${value}`}
      className={cn(
        // Hover accents the BORDER (not the background); the active state owns the
        // tinted background.
        'flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors',
        active ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
      )}
    >
      <RadioGroupItem id={`plan-${value}`} value={value} />
      <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
        <div className="min-w-0">
          <span className="block text-base font-medium text-foreground">{title}</span>
          <span className="block text-xs text-muted-foreground">{subtitle}</span>
        </div>
        {price && <span className="shrink-0 text-sm font-semibold text-foreground">{price}</span>}
      </div>
    </label>
  );
}

/** Build the resource icon-box set from the resolved links (only what resolves). */
function buildResources(links: Record<string, string | null>): ResourceBox[] {
  const out: ResourceBox[] = [];
  const push = (key: string, label: string, description: string, icon: LucideIcon) => {
    const href = links[key];
    if (href) out.push({ key, label, description, href, icon });
  };

  push('docs', __('Documentation', 'jkd-toolkit'), __('Guides and setup help.', 'jkd-toolkit'), BookOpen);
  push('knowledge_base', __('Knowledge base', 'jkd-toolkit'), __('Browse help articles.', 'jkd-toolkit'), GraduationCap);
  push('support', __('Technical support', 'jkd-toolkit'), __('Get help from our team.', 'jkd-toolkit'), LifeBuoy);
  // This page only ever renders in the free edition (the marketing module ships
  // where the License module does not), so the wp.org forum belongs here beside
  // our own desk - not instead of it.
  push('support_forum', __('Support forum', 'jkd-toolkit'), __('Ask other users on WordPress.org.', 'jkd-toolkit'), MessagesSquare);
  push('changelog', __('Changelog', 'jkd-toolkit'), __("What's changed in each release.", 'jkd-toolkit'), History);
  push('roadmap', __('Roadmap', 'jkd-toolkit'), __("What we're building next.", 'jkd-toolkit'), Map);
  push('announcements', __("What's New", 'jkd-toolkit'), __('Latest product news.', 'jkd-toolkit'), Megaphone);
  push('main_website', __('Website', 'jkd-toolkit'), __('Visit our main site.', 'jkd-toolkit'), Globe);
  push('rate', __('Rate us', 'jkd-toolkit'), __('Leave a review.', 'jkd-toolkit'), Star);

  return out;
}

/** Legal links footer (only those that resolve). */
function buildLegal(links: Record<string, string | null>): Array<{ label: string; href: string }> {
  const out: Array<{ label: string; href: string }> = [];
  if (links.privacy_policy) out.push({ label: __('Privacy Policy', 'jkd-toolkit'), href: links.privacy_policy });
  if (links.terms_of_use) out.push({ label: __('Terms of Use', 'jkd-toolkit'), href: links.terms_of_use });
  if (links.refund_policy) out.push({ label: __('Refund Policy', 'jkd-toolkit'), href: links.refund_policy });
  return out;
}
