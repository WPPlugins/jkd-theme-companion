import { j as jsxRuntimeExports, r as reactExports, L as Link, e as useNavigate } from "./vendor-react-CBbdtnf2.js";
import { _ as __, g as getExtensions, s as sprintf, a as _x, b as _n } from "./host-runtime-BroS_2SK.js";
import { d as cn, e as cva, u as useAppStore, i as isCompanionActive, b as apiFetchData, f as useCompanionInstall, p as proName, B as Button, r as resolveIcon, g as useLicenseGate, S as Skeleton, C as Card, c as CardContent, R as RailToggle } from "./module-upgrade-DYH5-6RU.js";
import { X, aJ as Lock, j as ChevronDown, aR as Circle, az as BookOpen, aK as GraduationCap, r as LifeBuoy, aL as MessagesSquare, ar as History, aa as Globe, aS as Users, q as Star, aT as Bug, ax as ExternalLink, L as LoaderCircle, o as TriangleAlert, C as Crown, a as PackagePlus, aF as KeyRound, aj as Image, A as ArrowRight, a1 as SlidersHorizontal, aU as ArrowUpRight, u as ShieldAlert, s as ShieldCheck } from "./vendor-icons-DuB5vqh7.js";
import { S as Slot } from "./vendor-radix-kMlXHT5m.js";
import { a as useQuery } from "./vendor-query-CSqY8G1x.js";
const alertVariants = cva(
  // A link inside an alert - a `link` button or a plain anchor - inherits the
  // alert's tone instead of the brand accent: an indigo link on an orange panel
  // reads as a piece of another UI that landed there. Underline carries the
  // affordance instead of colour - and it is ALWAYS on, for a `link` button and
  // a plain anchor alike, so two links in the same alert never read as two
  // different kinds of thing.
  //
  // With an icon the alert is a two-column grid, so EVERY direct child sits in
  // column 2 and the icon alone holds column 1. Without that rule anything other
  // than the title/description - a link button, a bare <p> - fell into the icon
  // column on its own row and hung off the left edge of the text.
  // A neutral button inside an alert (`secondary` / `outline` - the ones chosen
  // for "not the main action", not for a colour) takes the alert's own tone from
  // the `--alert-soft-*` vars each variant sets: fill one step denser than the
  // panel, the panel's edge, the panel's title step. A white button on an orange
  // panel reads as a control from another screen that landed there. `primary`,
  // `destructive` and the explicit `*-soft` variants are deliberate choices and
  // are left alone. On the untinted `default` alert the vars are unset and the
  // fallbacks reproduce the ordinary secondary button exactly.
  "group/alert jkd-slab relative grid w-full gap-0.5 rounded-lg px-3.5 py-3 text-left text-sm [&_[data-slot=button][data-variant=secondary]]:bg-[var(--alert-soft-fill,var(--color-background))] [&_[data-slot=button][data-variant=secondary]]:text-[var(--alert-soft-text,var(--color-secondary-foreground))] [&_[data-slot=button][data-variant=secondary]]:[--slab-edge:var(--alert-soft-edge,var(--edge))] [&_[data-slot=button][data-variant=outline]]:bg-[var(--alert-soft-fill,var(--color-background))] [&_[data-slot=button][data-variant=outline]]:text-[var(--alert-soft-text,var(--color-foreground))] [&_[data-slot=button][data-variant=outline]]:[--slab-edge:var(--alert-soft-edge,var(--edge))] [&_[data-slot=button][data-variant=link]]:text-inherit [&_[data-slot=button][data-variant=link]]:underline [&_[data-slot=button][data-variant=link]]:underline-offset-3 [&_[data-slot=button][data-variant=link]]:hover:decoration-2 [&_a:not([data-slot=button])]:text-inherit [&_a:not([data-slot=button])]:underline [&_a:not([data-slot=button])]:underline-offset-3 [&_a:not([data-slot=button])]:hover:decoration-2 has-data-[slot=alert-action]:relative has-data-[slot=alert-action]:pr-18 has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2 has-[>svg]:*:col-start-2 *:[svg]:col-start-1 *:[svg]:row-start-1 *:[svg]:self-start *:[svg]:text-current *:[svg:not([class*='size-'])]:size-5",
  {
    variants: {
      // Every alert carries the slab - a border plus a hard bottom edge - and one
      // tone runs through the whole surface: a light tinted fill, an edge in the
      // same hue, a saturated icon, and prose in the two darkest steps. Set the
      // edge with `--slab-edge`; never add a `border-*` utility, it would beat
      // the slab.
      //
      // Every value comes from the `--alert-*` / `--edge-alert-*` tokens in
      // tokens.css, NOT from the Tailwind ramps. Those ramps are desaturated on
      // purpose (`blue-100` is a slate blue), which gave the alert a grey-blue
      // ground, and the `-500`/`-600` edge that went with it was so dark that
      // the border and the hard edge read as shadow instead of as the tone.
      // Retune an alert in tokens.css - one hue, four steps - not here.
      //
      // Hierarchy lives in the STEPS within one hue - icon, title, body - not in
      // refusing to tint the prose. That is what keeps an alert from reading as
      // one flat block while still reading as one surface.
      variant: {
        default: "bg-card text-card-foreground",
        destructive: "bg-[var(--alert-error-fill)] text-[var(--alert-error-text)] [--slab-edge:var(--edge-alert-error)] *:[svg]:text-[var(--alert-error-icon)] *:data-[slot=alert-title]:text-[var(--alert-error-title)] *:data-[slot=alert-description]:text-[var(--alert-error-text)] [--alert-soft-fill:var(--btn-danger-soft-fill)] [--alert-soft-edge:var(--edge-alert-error)] [--alert-soft-text:var(--alert-error-title)]",
        success: "bg-[var(--alert-success-fill)] text-[var(--alert-success-text)] [--slab-edge:var(--edge-alert-success)] *:[svg]:text-[var(--alert-success-icon)] *:data-[slot=alert-title]:text-[var(--alert-success-title)] *:data-[slot=alert-description]:text-[var(--alert-success-text)] [--alert-soft-fill:var(--btn-success-soft-fill)] [--alert-soft-edge:var(--edge-alert-success)] [--alert-soft-text:var(--alert-success-title)]",
        warning: "bg-[var(--alert-warning-fill)] text-[var(--alert-warning-text)] [--slab-edge:var(--edge-alert-warning)] *:[svg]:text-[var(--alert-warning-icon)] *:data-[slot=alert-title]:text-[var(--alert-warning-title)] *:data-[slot=alert-description]:text-[var(--alert-warning-text)] [--alert-soft-fill:var(--btn-warning-soft-fill)] [--alert-soft-edge:var(--edge-alert-warning)] [--alert-soft-text:var(--alert-warning-title)]",
        info: "bg-[var(--alert-info-fill)] text-[var(--alert-info-text)] [--slab-edge:var(--edge-alert-info)] *:[svg]:text-[var(--alert-info-icon)] *:data-[slot=alert-title]:text-[var(--alert-info-title)] *:data-[slot=alert-description]:text-[var(--alert-info-text)] [--alert-soft-fill:var(--btn-info-soft-fill)] [--alert-soft-edge:var(--edge-alert-info)] [--alert-soft-text:var(--alert-info-title)]",
        brand: "bg-[var(--alert-brand-fill)] text-[var(--alert-brand-text)] [--slab-edge:var(--edge-alert-brand)] *:[svg]:text-[var(--alert-brand-icon)] *:data-[slot=alert-title]:text-[var(--alert-brand-title)] *:data-[slot=alert-description]:text-[var(--alert-brand-text)] [--alert-soft-fill:var(--alert-brand-fill)] [--alert-soft-edge:var(--edge-alert-brand)] [--alert-soft-text:var(--alert-brand-title)]",
        error: "bg-[var(--alert-error-fill)] text-[var(--alert-error-text)] [--slab-edge:var(--edge-alert-error)] *:[svg]:text-[var(--alert-error-icon)] *:data-[slot=alert-title]:text-[var(--alert-error-title)] *:data-[slot=alert-description]:text-[var(--alert-error-text)] [--alert-soft-fill:var(--btn-danger-soft-fill)] [--alert-soft-edge:var(--edge-alert-error)] [--alert-soft-text:var(--alert-error-title)]",
        neutral: "bg-muted text-foreground [--slab-edge:var(--edge-alert-neutral)] [--alert-soft-edge:var(--edge-alert-neutral)] *:[svg]:text-muted-foreground"
      }
    },
    defaultVariants: {
      variant: "default"
    }
  }
);
function Alert({
  className,
  variant,
  icon: Icon,
  dismissable = false,
  onDismiss,
  children,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      "data-slot": "alert",
      role: "alert",
      className: cn(alertVariants({ variant }), className),
      ...props,
      children: [
        Icon && /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { "aria-hidden": "true" }),
        children,
        dismissable && /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: onDismiss,
            "aria-label": __("Dismiss", "jkd-toolkit"),
            className: "absolute top-1.5 right-2 inline-flex h-6 w-6 items-center justify-center rounded-lg text-current/70 hover:text-current hover:bg-current/10 focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-ring",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "size-3.5" })
          }
        )
      ]
    }
  );
}
function AlertTitle({ className, ...props }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      "data-slot": "alert-title",
      className: cn(
        "font-medium group-has-[>svg]/alert:col-start-2",
        className
      ),
      ...props
    }
  );
}
function AlertDescription({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      "data-slot": "alert-description",
      className: cn(
        "text-sm text-balance text-muted-foreground group-has-[>svg]/alert:col-start-2 md:text-pretty [&_p:not(:last-child)]:mb-4",
        className
      ),
      ...props
    }
  );
}
function useProLock() {
  var _a, _b;
  const hasLicenseModule = useAppStore((s) => s.availableModules.license === true);
  const marketing = !!((_a = window.__JKD_TOOLKIT__) == null ? void 0 : _a.upgradeCta);
  let reason = null;
  {
    if (hasLicenseModule) {
      if (!isCompanionActive()) {
        reason = "companion";
      }
    } else if (marketing) {
      reason = "marketing";
    }
  }
  const shouldLock = reason !== null;
  const ext = getExtensions();
  const marketingHref = ext.lockRoute ?? ((_b = ext.navItems[0]) == null ? void 0 : _b.item.to) ?? "/";
  const lockHref = reason === "marketing" ? marketingHref : reason === "license" ? "/license" : "/";
  return { shouldLock, marketing, lockHref, reason };
}
const badgeVariants = cva(
  // Badges carry the shallowest slab - a 1px edge, tinted to the tone the badge
  // already reads as. The border it adds eats 1px top and bottom under
  // border-box, so the size variants below compensate in height.
  "group/badge jkd-slab [--slab-depth:1px] inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full font-medium whitespace-nowrap focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-ring has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:[--slab-edge:var(--edge-danger)] [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground [--slab-edge:var(--edge-brand)] [a]:hover:bg-primary/80",
        secondary: "bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80",
        destructive: "bg-[var(--badge-error-fill)] text-[var(--badge-error-text)] [--slab-edge:var(--edge-badge-error)]",
        outline: "text-foreground [a]:hover:bg-muted [a]:hover:text-muted-foreground",
        // Ghost and link are text, not surfaces - nothing to raise.
        ghost: "border-transparent shadow-none hover:bg-muted hover:text-muted-foreground",
        link: "border-transparent shadow-none text-primary underline-offset-4 hover:underline",
        // Status semantics. Every value comes from the `--badge-*` /
        // `--edge-badge-*` tokens in tokens.css - one hue per tone, three steps
        // down it (fill, text, edge). NOT from the Tailwind ramps: those are
        // deliberately desaturated for prose and chrome, so `blue-100` is a grey
        // box and `blue-700` is near-black, which left the info badge reading as
        // a neutral chip that someone had outlined in blue by mistake.
        success: "bg-[var(--badge-success-fill)] text-[var(--badge-success-text)] [--slab-edge:var(--edge-badge-success)]",
        warning: "bg-[var(--badge-warning-fill)] text-[var(--badge-warning-text)] [--slab-edge:var(--edge-badge-warning)]",
        info: "bg-[var(--badge-info-fill)] text-[var(--badge-info-text)] [--slab-edge:var(--edge-badge-info)]",
        error: "bg-[var(--badge-error-fill)] text-[var(--badge-error-text)] [--slab-edge:var(--edge-badge-error)]",
        // A breaking change is a warning with more weight behind it - same warm
        // hue, no second orange palette.
        breaking: "bg-[var(--badge-warning-fill)] text-[var(--badge-warning-text)] [--slab-edge:var(--edge-badge-warning)]",
        brand: "bg-[var(--badge-brand-fill)] text-[var(--badge-brand-text)] [--slab-edge:var(--edge-badge-brand)]"
      },
      size: {
        // Heights absorb the slab's 1px border top and bottom so a badge keeps
        // its previous visual size.
        default: "h-[22px] px-2 py-0.5 text-xs",
        sm: "h-[22px] px-1.5 text-xs",
        lg: "h-[26px] px-2.5 text-sm"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
);
function Badge({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}) {
  const Comp = asChild ? Slot : "span";
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    Comp,
    {
      "data-slot": "badge",
      "data-variant": variant,
      "data-size": size,
      className: cn(badgeVariants({ variant, size }), className),
      ...props
    }
  );
}
const toneClass = {
  default: "bg-foreground/70",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  destructive: "bg-destructive"
};
function Progress({
  value,
  max = 100,
  tone = "default",
  className,
  ...props
}) {
  const pct = Math.max(0, Math.min(100, value / max * 100));
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      role: "progressbar",
      "aria-valuemin": 0,
      "aria-valuemax": max,
      "aria-valuenow": value,
      "data-slot": "progress",
      className: cn(
        "relative h-1.5 w-full overflow-hidden rounded-full bg-muted",
        className
      ),
      ...props,
      children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          className: cn(
            "h-full rounded-full progress-bar",
            toneClass[tone]
          ),
          style: { width: `${pct}%` }
        }
      )
    }
  );
}
const EMPTY = { steps: [], completed: 0, total: 0, pct: 0 };
function useOnboarding() {
  var _a;
  const seed = (_a = window.__JKD_TOOLKIT__) == null ? void 0 : _a.onboarding;
  const { data, isPending } = useQuery({
    queryKey: ["onboarding"],
    queryFn: () => apiFetchData("onboarding", void 0, "Failed to load setup progress."),
    initialData: seed
  });
  return { data: data ?? EMPTY, loading: isPending };
}
const ICON_SIZE = 16;
const ACTION_IDS = /* @__PURE__ */ new Set(["install-lite", "install-companion", "activate-license"]);
const MAX_VISIBLE_LOCKED = 2;
function DoneIcon({ size = ICON_SIZE, className }) {
  const s = 1 + 8 / size;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 2,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      className,
      "aria-hidden": true,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "10" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "path",
          {
            d: "m9 12 2 2 4-4",
            transform: `translate(12 12) scale(${s}) translate(-12 -12)`,
            vectorEffect: "non-scaling-stroke"
          }
        )
      ]
    }
  );
}
function SetupHealth() {
  var _a;
  const { data, loading } = useOnboarding();
  const [expanded, setExpanded] = reactExports.useState(false);
  const { shouldLock, marketing, lockHref } = useProLock();
  const companion = useCompanionInstall();
  const progressPct = loading ? 0 : data.pct;
  const isLocked = (item) => {
    if (!item.gated || !shouldLock) {
      return false;
    }
    if (ACTION_IDS.has(item.id)) {
      return false;
    }
    if (item.id === "demo-import") {
      return true;
    }
    return item.route === null;
  };
  const actionable = data.steps.filter((s) => !isLocked(s));
  const lockedAll = data.steps.filter(isLocked);
  const visibleLocked = lockedAll.slice(0, MAX_VISIBLE_LOCKED);
  const hiddenLocked = lockedAll.slice(MAX_VISIBLE_LOCKED);
  const liteInstallUrl = ((_a = window.__JKD_TOOLKIT__) == null ? void 0 : _a.lite_install_url) || "";
  const rowCls = "group/step block rounded-lg px-2 py-1.5 -mx-2 transition-colors";
  const renderStep = (item) => {
    const locked = isLocked(item);
    const ItemIcon = locked ? Lock : item.done ? DoneIcon : Circle;
    const iconCls = !locked && item.done ? "text-emerald-600" : "text-muted-foreground";
    const inner = /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-2.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(ItemIcon, { size: ICON_SIZE, className: `mt-0.5 shrink-0 ${iconCls}` }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1 space-y-0.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "span",
            {
              className: `text-sm font-medium leading-snug ${!locked && item.done ? "text-emerald-700 line-through" : "text-foreground"}`,
              children: item.label
            }
          ),
          item.optional && !shouldLock && /* @__PURE__ */ jsxRuntimeExports.jsx(
            Badge,
            {
              variant: "secondary",
              size: "sm",
              className: "transition-colors group-hover/step:bg-muted-foreground/20 group-hover/step:text-foreground",
              children: __("Optional", "jkd-toolkit")
            }
          )
        ] }),
        item.description && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "line-clamp-2 text-sm leading-snug text-muted-foreground", children: item.description })
      ] })
    ] });
    if (item.id === "install-lite" && !item.done && liteInstallUrl) {
      return /* @__PURE__ */ jsxRuntimeExports.jsx("li", { className: "m-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: liteInstallUrl, className: `${rowCls} hover:bg-muted`, children: inner }) }, item.id);
    }
    if (item.id === "install-companion" && !item.done) {
      if (companion.canAct) {
        return /* @__PURE__ */ jsxRuntimeExports.jsx("li", { className: "m-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: companion.run,
            disabled: companion.busy,
            className: `${rowCls} w-full text-left hover:bg-muted disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40`,
            children: inner
          }
        ) }, item.id);
      }
      return /* @__PURE__ */ jsxRuntimeExports.jsx("li", { className: "m-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/license", className: `${rowCls} hover:bg-muted`, children: inner }) }, item.id);
    }
    const linkTo = locked ? !marketing ? lockHref : null : item.route;
    if (linkTo) {
      return /* @__PURE__ */ jsxRuntimeExports.jsx("li", { className: "m-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: linkTo, className: `${rowCls} hover:bg-muted`, children: inner }) }, item.id);
    }
    return /* @__PURE__ */ jsxRuntimeExports.jsx("li", { className: `m-0 ${rowCls}`, children: inner }, item.id);
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "space-y-4 p-4", "aria-label": __("Setup checklist", "jkd-toolkit"), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-base font-medium leading-snug text-foreground", children: __("Setup checklist", "jkd-toolkit") }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Progress, { value: progressPct, max: 100, tone: progressPct === 100 ? "success" : "default" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: loading ? __("Loading...", "jkd-toolkit") : sprintf(
          /* translators: 1: completed recommended steps, 2: total recommended steps */
          __("%1$d of %2$d recommended steps complete", "jkd-toolkit"),
          data.completed,
          data.total
        ) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("ul", { className: "m-0 list-none p-0", children: [
        actionable.map(renderStep),
        visibleLocked.map(renderStep),
        expanded && hiddenLocked.map(renderStep),
        hiddenLocked.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("li", { className: "m-0", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => setExpanded((v) => !v),
            className: `${rowCls} flex items-center gap-2.5 text-left text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40`,
            "aria-expanded": expanded,
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: ICON_SIZE, className: "shrink-0" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "flex-1 text-sm font-medium leading-snug", children: expanded ? __("Show less", "jkd-toolkit") : sprintf(
                /* translators: %d: number of additional gated features */
                __("+%d more with Pro", "jkd-toolkit"),
                hiddenLocked.length
              ) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                ChevronDown,
                {
                  size: 14,
                  className: `shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`
                }
              )
            ]
          }
        ) })
      ] })
    ] })
  ] });
}
function useUrl(key) {
  const links = useAppStore((s) => s.links);
  const value = links[key];
  if (value === void 0 || value === null || value === "") {
    return null;
  }
  return value;
}
function ResourcesList() {
  const docs = useUrl("docs");
  const knowledgeBase = useUrl("knowledge_base");
  const support = useUrl("support");
  const supportForum = useUrl("support_forum");
  const changelog = useUrl("changelog");
  const mainWebsite = useUrl("main_website");
  const customersHub = useUrl("customers_hub");
  const rate = useUrl("rate");
  const bugReport = useUrl("bug_report");
  const items = [];
  if (docs) items.push({ label: __("Documentation", "jkd-toolkit"), href: docs, icon: BookOpen });
  if (knowledgeBase) items.push({ label: __("Knowledge base", "jkd-toolkit"), href: knowledgeBase, icon: GraduationCap });
  if (support) items.push({ label: __("Technical support", "jkd-toolkit"), href: support, icon: LifeBuoy });
  if (supportForum) items.push({ label: __("Support forum", "jkd-toolkit"), href: supportForum, icon: MessagesSquare });
  if (changelog) items.push({ label: __("Changelog", "jkd-toolkit"), href: changelog, icon: History });
  if (mainWebsite) items.push({ label: __("Our website", "jkd-toolkit"), href: mainWebsite, icon: Globe });
  if (customersHub) items.push({ label: __("Customers Hub", "jkd-toolkit"), href: customersHub, icon: Users });
  if (rate) items.push({ label: __("Rate us", "jkd-toolkit"), href: rate, icon: Star });
  if (bugReport) items.push({ label: __("Report a bug", "jkd-toolkit"), href: bugReport, icon: Bug });
  if (items.length === 0) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { "aria-label": __("Resources", "jkd-toolkit"), className: "space-y-2 p-4", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-base font-medium leading-snug text-foreground", children: __("Resources", "jkd-toolkit") }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "m-0 flex flex-col [&>li]:m-0", children: items.map((item) => {
      const Icon = item.icon;
      return /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "a",
        {
          href: item.href,
          target: "_blank",
          rel: "noopener noreferrer",
          className: "group flex items-center gap-2 rounded-lg -mx-2 px-2 py-1.5 text-sm text-foreground hover:bg-muted",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { className: "h-4 w-4 text-muted-foreground group-hover:text-foreground", "aria-hidden": true }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "flex-1 truncate", children: item.label }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              ExternalLink,
              {
                className: "h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-60",
                "aria-hidden": true
              }
            )
          ]
        }
      ) }, item.label);
    }) })
  ] });
}
function UtilityRail() {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "divide-y divide-border", children: [
    getExtensions().railSections.map((Section, i) => /* @__PURE__ */ jsxRuntimeExports.jsx(Section, {}, i)),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SetupHealth, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(ResourcesList, {})
  ] });
}
function CompanionAlert() {
  const { state, installing, busy, label, Icon, run } = useCompanionInstall();
  if (!state || state === "active") {
    return null;
  }
  const pro = proName();
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { variant: "brand", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(AlertDescription, { className: "text-sm font-medium text-current", children: [
      installing ? sprintf(
        /* translators: %s: Pro plugin name */
        __("Install %s to add premium demos, theme options, and updates.", "jkd-toolkit"),
        pro
      ) : sprintf(
        /* translators: %s: Pro plugin name */
        __("%s is installed but not active. Activate it to use all Pro features.", "jkd-toolkit"),
        pro
      ),
      " ",
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        Button,
        {
          variant: "link",
          onClick: run,
          disabled: busy,
          className: "h-auto p-0 align-baseline text-sm font-medium text-current underline underline-offset-2 hover:decoration-2",
          children: label
        }
      ),
      busy && /* @__PURE__ */ jsxRuntimeExports.jsx(
        LoaderCircle,
        {
          className: "ml-1.5 inline-block size-3.5 animate-spin align-[-0.125em] text-current",
          "aria-hidden": "true"
        }
      )
    ] })
  ] });
}
const INSTALL_ERRORS = ["not_found", "install_failed", "activate_failed"];
function useInstallError() {
  const [code] = reactExports.useState(() => {
    const raw = new URLSearchParams(window.location.search).get("jkd_toolkit_lite");
    return INSTALL_ERRORS.includes(raw) ? raw : null;
  });
  reactExports.useEffect(() => {
    if (!code) {
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.delete("jkd_toolkit_lite");
    window.history.replaceState({}, "", url.toString());
  }, [code]);
  return code;
}
function LiteAlert() {
  var _a, _b;
  const liteActive = useAppStore((s) => s.availableModules.lite_bridge === true);
  const lite = useAppStore((s) => s.lite);
  const proPlugin = useAppStore((s) => s.proPlugin);
  const freemium = !!((_a = window.__JKD_TOOLKIT__) == null ? void 0 : _a.upgradeCta);
  const liteUrl = (lite == null ? void 0 : lite.install_url) || ((_b = window.__JKD_TOOLKIT__) == null ? void 0 : _b.lite_install_url) || "";
  const installError = useInstallError();
  if (!freemium) {
    return null;
  }
  const linkClass = "h-auto p-0 align-baseline text-sm font-medium text-current underline underline-offset-2 hover:decoration-2";
  if (installError && !liteActive) {
    const fallbackUrl = (lite == null ? void 0 : lite.fallback_url) || "";
    const message = installError === "activate_failed" ? __(
      "WordPress installed JKD Theme Companion but could not turn it on. Activate it on the Plugins screen.",
      "jkd-toolkit"
    ) : installError === "not_found" ? __(
      "WordPress could not download JKD Theme Companion from the plugin directory. Try again in a minute.",
      "jkd-toolkit"
    ) : __("The install did not finish. Try again, or install the plugin yourself.", "jkd-toolkit");
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { variant: "destructive", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(AlertDescription, { className: "text-sm font-medium text-current", children: [
        message,
        " ",
        installError !== "activate_failed" && liteUrl && /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, variant: "link", className: linkClass, children: /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: liteUrl, children: __("Try again", "jkd-toolkit") }) }),
        fallbackUrl && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          installError !== "activate_failed" && liteUrl ? " " : "",
          /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, variant: "link", className: linkClass, children: /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: fallbackUrl, children: (lite == null ? void 0 : lite.state) === "missing" ? __("Install it yourself", "jkd-toolkit") : __("Open the Plugins screen", "jkd-toolkit") }) })
        ] })
      ] })
    ] });
  }
  if ((proPlugin == null ? void 0 : proPlugin.state) === "installed" && proPlugin.activate_url) {
    const pro = proName();
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { variant: "brand", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Crown, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(AlertDescription, { className: "text-sm font-medium text-current", children: [
        sprintf(
          /* translators: %s: Pro plugin name */
          __("%s is installed but not active. Activate it to use the Pro features.", "jkd-toolkit"),
          pro
        ),
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, variant: "link", className: linkClass, children: /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: proPlugin.activate_url, children: sprintf(
          /* translators: %s: Pro plugin name */
          __("Activate %s", "jkd-toolkit"),
          pro
        ) }) })
      ] })
    ] });
  }
  if ((proPlugin == null ? void 0 : proPlugin.state) === "active") {
    return null;
  }
  if (liteActive || !liteUrl) {
    return null;
  }
  const installing = (lite == null ? void 0 : lite.state) !== "installed";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { variant: "brand", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(PackagePlus, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(AlertDescription, { className: "text-sm font-medium text-current", children: [
      installing ? __("Install the free JKD Theme Companion to add demo import, integrations, fonts and more.", "jkd-toolkit") : __("JKD Theme Companion is installed but not active. Activate it to add demo import, integrations, fonts and more.", "jkd-toolkit"),
      " ",
      /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, variant: "link", className: linkClass, children: /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: liteUrl, children: installing ? __("Install JKD Theme Companion", "jkd-toolkit") : __("Activate JKD Theme Companion", "jkd-toolkit") }) })
    ] })
  ] });
}
function OnboardingProgressBadge() {
  const { data } = useOnboarding();
  if (data.total === 0) {
    return null;
  }
  const pct = data.pct;
  const complete = pct === 100;
  const variant = complete ? "success" : pct >= 70 ? "info" : pct >= 31 ? "warning" : "secondary";
  const text = complete ? __("Nice work. Your site is fully set up.", "jkd-toolkit") : sprintf(
    /* translators: %d: setup completion percentage */
    __("You've set up %d%% of your site.", "jkd-toolkit"),
    pct
  );
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant, children: complete ? `🎉 ${pct}%` : `${pct}%` }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-foreground", children: text })
  ] });
}
function WelcomeBanner() {
  var _a, _b, _c, _d;
  const navigate = useNavigate();
  const welcome = useAppStore((s) => s.welcome);
  const themeThumbnail = useAppStore((s) => s.themeThumbnail);
  const themeFullName = useAppStore((s) => s.themeFullName);
  const themeVersion = useAppStore((s) => s.themeVersion);
  const hasLicenseModule = useAppStore((s) => s.availableModules.license === true);
  const lite = useAppStore((s) => s.lite);
  const proPlugin = useAppStore((s) => s.proPlugin);
  const displayName = themeFullName || welcome.name || __("Your Theme", "jkd-toolkit");
  const description = welcome.description || __("Set up, customize, and manage your theme from one place.", "jkd-toolkit");
  const screenshot = welcome.screenshot;
  const licenseStatus = (_b = (_a = window.__JKD_TOOLKIT__) == null ? void 0 : _a.license) == null ? void 0 : _b.status;
  const showActivate = hasLicenseModule && licenseStatus !== "active" && licenseStatus !== "grace_period";
  const companion = useCompanionInstall();
  const freemium = !!((_c = window.__JKD_TOOLKIT__) == null ? void 0 : _c.upgradeCta);
  const liteUrl = (lite == null ? void 0 : lite.install_url) || ((_d = window.__JKD_TOOLKIT__) == null ? void 0 : _d.lite_install_url) || "";
  const pro = proName();
  const action = (() => {
    if ((proPlugin == null ? void 0 : proPlugin.state) === "installed" && proPlugin.activate_url) {
      return { kind: "link", label: sprintf(__("Activate %s", "jkd-toolkit"), pro), href: proPlugin.activate_url, icon: Crown };
    }
    if (companion.canAct) {
      return { kind: "companion" };
    }
    if (showActivate) {
      return { kind: "route", label: __("Activate license", "jkd-toolkit"), to: "/license", icon: KeyRound };
    }
    if (freemium && liteUrl && (lite == null ? void 0 : lite.state) === "missing") {
      return { kind: "link", label: __("Install JKD Theme Companion", "jkd-toolkit"), href: liteUrl, icon: PackagePlus };
    }
    if (freemium && liteUrl && (lite == null ? void 0 : lite.state) === "installed") {
      return { kind: "link", label: __("Activate JKD Theme Companion", "jkd-toolkit"), href: liteUrl, icon: PackagePlus };
    }
    return null;
  })();
  const startCustomizing = (variant) => /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant, iconLeft: SlidersHorizontal, onClick: () => navigate("/theme-options"), children: __("Start Customizing", "jkd-toolkit") });
  const secondaryAfterPrimary = showActivate && (action == null ? void 0 : action.kind) === "link" ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "secondary", iconLeft: KeyRound, onClick: () => navigate("/license"), children: __("Activate license", "jkd-toolkit") }) : startCustomizing("secondary");
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col lg:flex-row lg:items-center gap-6 lg:gap-12", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "lg:w-[45%] shrink-0", children: screenshot ? /* @__PURE__ */ jsxRuntimeExports.jsx(
      "img",
      {
        src: screenshot,
        alt: sprintf(
          /* translators: %s: theme name */
          __("%s preview", "jkd-toolkit"),
          displayName
        ),
        className: "block h-auto w-full rounded-lg"
      }
    ) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex aspect-[16/10] w-full flex-col items-center justify-center gap-3 rounded-lg border border-border bg-muted", children: [
      themeThumbnail ? /* @__PURE__ */ jsxRuntimeExports.jsx("img", { src: themeThumbnail, alt: displayName, className: "h-14 w-14 rounded-lg object-contain opacity-70" }) : /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "flex h-12 w-12 items-center justify-center rounded-lg bg-muted-foreground/10", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Image, { size: 24, className: "text-muted-foreground", "aria-hidden": "true" }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground", children: __("No preview image", "jkd-toolkit") })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col justify-center gap-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("h1", { className: "text-xl sm:text-2xl lg:text-3xl font-semibold tracking-tight text-foreground leading-[1.15]", children: [
          displayName,
          themeVersion && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-normal opacity-50 text-[0.7em]", children: [
            " (v",
            themeVersion,
            ")"
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm leading-relaxed text-muted-foreground", children: description }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(OnboardingProgressBadge, {})
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap gap-2", children: [
        action === null && startCustomizing("default"),
        (action == null ? void 0 : action.kind) === "companion" && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "default", iconLeft: companion.Icon, loading: companion.busy, onClick: companion.run, children: companion.label }),
          startCustomizing("secondary")
        ] }),
        (action == null ? void 0 : action.kind) === "route" && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "default", iconLeft: action.icon, onClick: () => navigate(action.to), children: action.label }),
          startCustomizing("secondary")
        ] }),
        (action == null ? void 0 : action.kind) === "link" && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, variant: "default", iconLeft: action.icon, children: /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { href: action.href, children: [
            action.label,
            /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 14, className: "opacity-70" })
          ] }) }),
          secondaryAfterPrimary
        ] })
      ] })
    ] })
  ] });
}
const TOOLS_TABS = ["import-export", "diagnostics", "white-label"];
function resolveQuickActionHref(route) {
  const trimmed = (route ?? "").trim();
  if (trimmed === "") return "/";
  if (!trimmed.includes(":")) {
    return `/${trimmed}`;
  }
  const [head, ...rest] = trimmed.split(":");
  switch (head) {
    case "theme-options": {
      const [page, subpage, group] = rest;
      let path = "/theme-options";
      if (page) path += `/${page}`;
      if (subpage) path += `/${subpage}`;
      return group ? `${path}#group:${group}` : path;
    }
    case "tools": {
      const tab = rest[0];
      return tab && TOOLS_TABS.includes(tab) ? `/tools?tab=${tab}` : "/tools";
    }
    case "fonts": {
      const tab = rest[0];
      return tab ? `/fonts/${tab}` : "/fonts";
    }
    case "version-control": {
      const tab = rest[0];
      return tab ? `/version-control?tab=${tab}` : "/version-control";
    }
    case "ai": {
      const tab = rest[0];
      return tab ? `/ai?tab=${tab}` : "/ai";
    }
    default:
      return `/${[head, ...rest].join("/")}`;
  }
}
function ProChip({ className }) {
  var _a, _b, _c;
  if (!((_a = window.__JKD_TOOLKIT__) == null ? void 0 : _a.upgradeCta)) {
    return null;
  }
  const Icon = resolveIcon(((_c = (_b = window.__JKD_TOOLKIT__) == null ? void 0 : _b.upgradeCta) == null ? void 0 : _c.icon) || "Crown");
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Badge, { variant: "brand", size: "sm", className: cn("gap-1", className), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { size: 12, className: "shrink-0", "aria-hidden": "true" }),
    _x("PRO", "edition badge", "jkd-toolkit")
  ] });
}
const GRID_SIZE = 15;
function useGridColumns(ref) {
  const [cols, setCols] = reactExports.useState(1);
  reactExports.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const tracks = getComputedStyle(el).gridTemplateColumns.split(" ").filter(Boolean).length;
      setCols(tracks > 0 ? tracks : 1);
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return cols;
}
function QuickActionsCard() {
  var _a;
  const navigate = useNavigate();
  const gridRef = reactExports.useRef(null);
  const cols = useGridColumns(gridRef);
  const availableModules = useAppStore((s) => s.availableModules);
  const customizerPages = useAppStore((s) => s.customizerPages);
  const { lockHref } = useProLock();
  const marketing = !!((_a = window.__JKD_TOOLKIT__) == null ? void 0 : _a.upgradeCta);
  const tier = availableModules.pro_bridge === true ? "pro" : availableModules.lite_bridge === true ? "lite" : "base";
  const tiles = [
    { id: "license", label: __("License", "jkd-toolkit"), subtitle: __("Manage your license.", "jkd-toolkit"), icon: "KeyRound", route: "license", tiers: ["pro"], requires: "license" },
    { id: "demo-import", label: __("Demo Import", "jkd-toolkit"), subtitle: __("Import a starter site.", "jkd-toolkit"), icon: "Download", route: "demo-import", tiers: ["lite", "pro"], requires: "demo_import" },
    { id: "theme-options", label: __("Theme Options", "jkd-toolkit"), subtitle: __("Customize your theme.", "jkd-toolkit"), icon: "SlidersHorizontal", route: "theme-options", tiers: ["pro"], requires: "theme_options", requiresLicense: true },
    { id: "fonts", label: __("Fonts Library", "jkd-toolkit"), subtitle: __("Manage your fonts.", "jkd-toolkit"), icon: "Type", route: "fonts:library", tiers: ["lite", "pro"], requires: "fonts_library" },
    // Base-only fundamentals (hidden in Pro).
    { id: "customize", label: __("Customize", "jkd-toolkit"), subtitle: __("Open the Customizer.", "jkd-toolkit"), icon: "Paintbrush", route: "customize", tiers: ["base", "lite"], baseOnly: true },
    ...getExtensions().quickActionTiles,
    // Fundamentals present in every tier.
    { id: "info", label: __("System Info", "jkd-toolkit"), subtitle: __("Environment details.", "jkd-toolkit"), icon: "Info", route: "info", tiers: ["base", "lite", "pro"], requires: "info" },
    { id: "preferences", label: __("Preferences", "jkd-toolkit"), subtitle: __("Toolkit settings.", "jkd-toolkit"), icon: "Settings2", route: "preferences", tiers: ["base", "lite", "pro"], requires: "preferences" },
    // JKD Theme Companion layer.
    { id: "notifications", label: __("Notifications", "jkd-toolkit"), subtitle: __("Open your inbox.", "jkd-toolkit"), icon: "Bell", route: "notifications", tiers: ["lite", "pro"], requires: "notifications" },
    { id: "changelog", label: __("Changelog", "jkd-toolkit"), subtitle: __("What's new.", "jkd-toolkit"), icon: "History", route: "version-control:changelog", tiers: ["lite", "pro"], requires: "changelog" },
    { id: "mcp", label: __("MCP", "jkd-toolkit"), subtitle: __("Connect AI agents.", "jkd-toolkit"), icon: "Sparkles", route: "ai:mcp", tiers: ["lite", "pro"], requires: "ai" },
    // Pro layer (license-gated).
    { id: "ai-assistant", label: __("AI Assistant", "jkd-toolkit"), subtitle: __("Configure the AI service.", "jkd-toolkit"), icon: "Bot", route: "ai:assistant", tiers: ["pro"], requires: "ai_assistant", requiresLicense: true },
    { id: "updates", label: __("Updates", "jkd-toolkit"), subtitle: __("Check for updates.", "jkd-toolkit"), icon: "RefreshCw", route: "version-control:updates", tiers: ["pro"], requires: "version-control", requiresLicense: true },
    { id: "rollback", label: __("Rollback", "jkd-toolkit"), subtitle: __("Restore a version.", "jkd-toolkit"), icon: "RotateCcw", route: "version-control:rollback", tiers: ["pro"], requires: "version-control", requiresLicense: true },
    { id: "import-export", label: __("Import / Export", "jkd-toolkit"), subtitle: __("Back up your settings.", "jkd-toolkit"), icon: "ArrowDownUp", route: "tools:import-export", tiers: ["pro"], requires: "tools", requiresLicense: true },
    { id: "white-label", label: __("White Label", "jkd-toolkit"), subtitle: __("Brand the dashboard.", "jkd-toolkit"), icon: "Palette", route: "tools:white-label", tiers: ["pro"], requires: "white_label", requiresLicense: true },
    { id: "integrations", label: __("Integrations", "jkd-toolkit"), subtitle: __("Connect your plugins.", "jkd-toolkit"), icon: "Puzzle", route: "integrations", tiers: ["pro"], requires: "integrations", requiresLicense: true }
  ];
  const isLive = (t) => {
    if (!t.tiers.includes(tier)) return false;
    if (t.requires && availableModules[t.requires] !== true) return false;
    if (t.requiresLicense && false) ;
    return true;
  };
  const themeOptionsActive = availableModules.theme_options === true;
  const hasLicenseModule = availableModules.license === true;
  const showCustomizerTiles = !themeOptionsActive && customizerPages.length > 0;
  const customizerTiles = showCustomizerTiles ? customizerPages.map((p) => ({
    id: `customizer-page:${p.id}`,
    label: p.title,
    subtitle: p.description || __("Open in the Customizer.", "jkd-toolkit"),
    icon: p.icon || "Paintbrush",
    route: "customize",
    tiers: ["base", "lite"],
    href: p.url
  })) : [];
  const baseLive = tiles.filter(isLive).slice(0, GRID_SIZE);
  const baseGated = tiles.filter((t) => !t.baseOnly && !isLive(t)).slice(0, Math.max(0, GRID_SIZE - baseLive.length));
  let cells = [
    ...baseLive.map((t) => ({ tile: t, locked: false })),
    ...baseGated.map((t) => ({ tile: t, locked: true }))
  ];
  if (showCustomizerTiles) {
    if (hasLicenseModule) {
      cells = cells.filter((c) => c.tile.id !== "license");
      const licenseTile = {
        id: "license",
        label: __("License", "jkd-toolkit"),
        subtitle: __("Manage your license.", "jkd-toolkit"),
        icon: "KeyRound",
        route: "license",
        tiers: ["base", "lite", "pro"]
      };
      cells = [
        { tile: licenseTile, locked: false },
        ...customizerTiles.slice(0, 5).map((t) => ({ tile: t, locked: false })),
        ...cells
      ];
    } else {
      const custCells = customizerTiles.slice(0, 5).map((t) => ({ tile: t, locked: false }));
      const infoIdx = cells.findIndex((c) => c.tile.id === "info");
      const at = infoIdx >= 0 ? infoIdx + 1 : 0;
      cells = [...cells.slice(0, at), ...custCells, ...cells.slice(at)];
    }
  }
  const open = (t, locked) => {
    var _a2;
    if (locked) {
      navigate(lockHref);
      return;
    }
    if (t.href) {
      window.location.href = t.href;
      return;
    }
    if (t.route === "customize") {
      const url = (_a2 = window.__JKD_TOOLKIT__) == null ? void 0 : _a2.customize_url;
      if (url) window.location.href = url;
      return;
    }
    navigate(resolveQuickActionHref(t.route));
  };
  const renderTile = (t, locked) => {
    const Icon = resolveIcon(t.icon);
    const isProTile = !t.tiers.includes("lite");
    return /* @__PURE__ */ jsxRuntimeExports.jsx("li", { className: "m-0", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "button",
      {
        type: "button",
        onClick: () => open(t, locked),
        className: cn(
          // The tile is a surface like any other: the slab carries it, on a
          // plain ground. Focus is an OUTLINE - a ring is a box-shadow and
          // would paint over the slab's bottom edge.
          "group jkd-slab relative flex h-full w-full flex-col rounded-lg bg-background p-3 text-left focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-ring",
          // A locked tile is inert-looking: it neither lifts nor shifts.
          // An unlocked one moves on its edge only - no fill change.
          !locked && "jkd-slab-lift"
        ),
        children: [
          locked && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "absolute right-2.5 top-2.5 z-10", children: !marketing ? (
            // Bundled-but-unlicensed: no marketing chip, just a padlock.
            /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 13, "aria-hidden": true, className: "text-muted-foreground" })
          ) : isProTile ? /* @__PURE__ */ jsxRuntimeExports.jsx(ProChip, {}) : /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "secondary", className: "text-[11px]", children: __("Lite", "jkd-toolkit") }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Icon,
            {
              size: 18,
              "aria-hidden": true,
              className: cn(
                "mb-2.5",
                locked ? "text-muted-foreground/50" : "text-muted-foreground group-hover:text-foreground"
              )
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: cn("text-sm font-medium leading-snug", locked ? "text-foreground/50" : "text-foreground"), children: t.label }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: cn("mt-1 text-sm leading-snug", locked ? "text-muted-foreground/60" : "text-muted-foreground"), children: t.subtitle })
        ]
      }
    ) }, t.id);
  };
  if (cells.length === 0) return null;
  const visible = cols > 1 && cells.length > cols ? cells.slice(0, Math.floor(cells.length / cols) * cols) : cells;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "mt-auto space-y-3", "aria-label": __("Quick actions", "jkd-toolkit"), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-base font-medium leading-snug text-foreground", children: __("Quick actions", "jkd-toolkit") }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "ul",
      {
        ref: gridRef,
        className: "m-0 grid list-none grid-cols-2 gap-3 p-0 @sm/page:grid-cols-3 @2xl/page:grid-cols-4 @4xl/page:grid-cols-5",
        children: visible.map(({ tile, locked }) => renderTile(tile, locked))
      }
    )
  ] });
}
const GRID = "m-0 grid list-none grid-cols-1 gap-3 p-0 @2xl/page:grid-cols-2 @4xl/page:grid-cols-4";
const THUMB = "aspect-[59/30]";
function MoreFromStudio() {
  var _a;
  const { isActive } = useLicenseGate();
  const enabled = !!((_a = window.__JKD_TOOLKIT__) == null ? void 0 : _a.license) && isActive;
  const { data, isPending } = useQuery({
    queryKey: ["dashboardFeatured"],
    queryFn: () => apiFetchData("dashboard/featured", void 0, "Failed to load featured themes."),
    enabled,
    staleTime: Infinity
  });
  if (!enabled) return null;
  if (isPending) return /* @__PURE__ */ jsxRuntimeExports.jsx(MoreFromStudioSkeleton, {});
  if (!(data == null ? void 0 : data.length)) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "space-y-3", "aria-label": __("More from jkdevstudio", "jkd-toolkit"), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-base font-medium leading-snug text-foreground", children: __("More from jkdevstudio", "jkd-toolkit") }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: GRID, children: data.map((t) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "jkd-slab m-0 flex flex-col overflow-hidden rounded-lg bg-background", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "a",
        {
          href: t.url,
          target: "_blank",
          rel: "noopener noreferrer",
          className: `group relative block overflow-hidden bg-muted ${THUMB}`,
          children: [
            t.image && /* @__PURE__ */ jsxRuntimeExports.jsx(
              "img",
              {
                src: t.image,
                alt: "",
                loading: "lazy",
                className: "block size-full object-cover transition-transform duration-300 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              }
            ),
            t.category && /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "secondary", size: "sm", className: "absolute left-2.5 top-2.5", children: t.category })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-1 flex-col gap-3 p-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "m-0 line-clamp-2 text-sm font-medium text-foreground", children: t.name }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-auto flex items-center gap-2", children: [
          t.pricing_url && /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "brand", size: "sm", asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: t.pricing_url, target: "_blank", rel: "noopener noreferrer", children: __("See pricing", "jkd-toolkit") }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "outline", size: "icon-sm", asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            "a",
            {
              href: t.url,
              target: "_blank",
              rel: "noopener noreferrer",
              "aria-label": sprintf(__("View %s", "jkd-toolkit"), t.name),
              title: __("View theme", "jkd-toolkit"),
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowUpRight, { "aria-hidden": true })
            }
          ) })
        ] })
      ] })
    ] }, t.id)) })
  ] });
}
function MoreFromStudioSkeleton() {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "space-y-3", "aria-busy": "true", "aria-label": __("More from jkdevstudio", "jkd-toolkit"), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-5 w-44" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: GRID, children: Array.from({ length: 4 }, (_, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "jkd-slab m-0 flex flex-col overflow-hidden rounded-lg bg-background", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: `rounded-none ${THUMB}` }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-3 p-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-4 w-3/4" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-8 w-24" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "size-8" })
        ] })
      ] })
    ] }, i)) })
  ] });
}
function LicenseGraceCard() {
  var _a;
  const license = (_a = window.__JKD_TOOLKIT__) == null ? void 0 : _a.license;
  if (!license || license.status !== "grace_period") {
    return null;
  }
  const remaining = typeof license.grace_remaining === "number" ? license.grace_remaining : null;
  const total = typeof license.grace_period === "number" ? license.grace_period : null;
  const percent = remaining !== null && total ? Math.min(100, Math.max(0, remaining / total * 100)) : 0;
  const days = remaining ? Math.ceil(remaining / 86400) : null;
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "space-y-3", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-50", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldAlert, { size: 18, className: "text-amber-600", "aria-hidden": true }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-medium text-foreground", children: __("License verification failing", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-0.5 text-sm text-muted-foreground", children: __("Re-verify before the grace period ends to avoid losing access to premium features.", "jkd-toolkit") })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/license", className: "shrink-0 text-sm font-medium text-primary hover:underline", children: __("Re-verify", "jkd-toolkit") })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-baseline justify-between gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: __("Grace period", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: days !== null ? sprintf(_n("%d day left", "%d days left", days, "jkd-toolkit"), days) : __("limited time", "jkd-toolkit") })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Progress, { value: percent, tone: "warning", "aria-label": __("Grace period remaining", "jkd-toolkit") })
    ] })
  ] }) });
}
const dotColors = {
  active: "bg-emerald-500",
  inactive: "bg-gray-400",
  error: "bg-red-500",
  warning: "bg-amber-500"
};
function StatusDot({ variant, pulse, className }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "span",
    {
      className: cn(
        "inline-block w-2 h-2 rounded-full",
        dotColors[variant],
        pulse && variant === "active" && "animate-status-pulse",
        className
      )
    }
  );
}
const statusMap = {
  active: { variant: "success", dot: "active", label: "Active" },
  inactive: { variant: "secondary", dot: "inactive", label: "Inactive" },
  error: { variant: "error", dot: "error", label: "Error" },
  warning: { variant: "warning", dot: "warning", label: "Warning" },
  expired: { variant: "error", dot: "error", label: "Expired" },
  grace_period: { variant: "warning", dot: "warning", label: "Grace Period" },
  blocked: { variant: "error", dot: "error", label: "Blocked" },
  unverified: { variant: "warning", dot: "warning", label: "Unverified" }
};
function StatusBadge({ status, className }) {
  const { variant, dot, label } = statusMap[status];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Badge, { variant, className: cn("gap-1.5", className), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(StatusDot, { variant: dot, pulse: status === "active" }),
    label
  ] });
}
function LicenseStatusCard() {
  var _a;
  const license = (_a = window.__JKD_TOOLKIT__) == null ? void 0 : _a.license;
  if (!(license == null ? void 0 : license.status)) {
    return null;
  }
  const status = license.status;
  const displayStatus = status === "grace_period" ? "unverified" : status;
  const supportDaysLeft = status === "active" && license.supported_until ? Math.max(0, Math.ceil((new Date(license.supported_until).getTime() - Date.now()) / 864e5)) : null;
  const supportedLine = supportDaysLeft !== null ? sprintf(
    /* translators: %d = number of days */
    _n("%d day of premium support left", "%d days of premium support left", supportDaysLeft, "jkd-toolkit"),
    supportDaysLeft
  ) : null;
  const supportLow = supportDaysLeft !== null && supportDaysLeft <= 30;
  const graceDays = status === "grace_period" && license.grace_remaining ? Math.ceil(license.grace_remaining / 86400) : null;
  const gracePercent = status === "grace_period" && license.grace_remaining != null && license.grace_period ? Math.min(100, Math.max(0, license.grace_remaining / license.grace_period * 100)) : null;
  const detail = (() => {
    switch (status) {
      case "active":
        return {
          Icon: ShieldCheck,
          tone: "text-emerald-600",
          title: __("License active", "jkd-toolkit"),
          hint: supportedLine ?? __("All premium features are on.", "jkd-toolkit"),
          cta: __("Manage license", "jkd-toolkit")
        };
      case "grace_period":
        return {
          Icon: ShieldAlert,
          tone: "text-amber-600",
          title: __("Verification failing", "jkd-toolkit"),
          hint: __("Re-verify before the grace period ends to keep access.", "jkd-toolkit"),
          cta: __("Re-verify", "jkd-toolkit")
        };
      case "expired":
        return {
          Icon: ShieldAlert,
          tone: "text-destructive",
          title: __("License inactive", "jkd-toolkit"),
          hint: __("Verification lapsed. Re-activate to restore premium features.", "jkd-toolkit"),
          cta: __("Re-activate", "jkd-toolkit")
        };
      default:
        return {
          Icon: KeyRound,
          tone: "text-muted-foreground",
          title: __("Not activated", "jkd-toolkit"),
          hint: __("Activate your license to use every premium feature.", "jkd-toolkit"),
          cta: __("Activate license", "jkd-toolkit")
        };
    }
  })();
  const { Icon, tone, title, hint, cta } = detail;
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "h-full", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "space-y-4", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-w-0 items-start gap-2.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { size: 24, className: `mt-0.5 shrink-0 ${tone}`, "aria-hidden": true }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-medium text-foreground", children: title }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: `mt-0.5 text-sm leading-relaxed ${status === "active" && supportLow ? "text-amber-600" : "text-muted-foreground"}`, children: hint })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(StatusBadge, { status: displayStatus })
    ] }),
    gracePercent !== null && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-baseline justify-between gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-medium text-foreground", children: __("Verification grace period", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-muted-foreground", children: graceDays !== null ? sprintf(_n("%d day left", "%d days left", graceDays, "jkd-toolkit"), graceDays) : __("limited time", "jkd-toolkit") })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Progress, { value: gracePercent, tone: "warning", "aria-label": __("Grace period remaining", "jkd-toolkit") })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      Link,
      {
        to: "/license",
        className: "inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline",
        children: [
          cta,
          /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 14, "aria-hidden": true })
        ]
      }
    )
  ] }) });
}
function DashboardPage() {
  var _a;
  const hasLicense = !!((_a = window.__JKD_TOOLKIT__) == null ? void 0 : _a.license);
  const Promo = getExtensions().dashboardPromoCard;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "@container/page flex flex-1 flex-col gap-8", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(RailToggle, { className: "self-end" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(WelcomeBanner, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(LicenseGraceCard, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "space-y-3", "aria-label": __("License", "jkd-toolkit"), children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-base font-medium leading-snug text-foreground", children: __("License", "jkd-toolkit") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-full max-w-[400px]", children: hasLicense ? /* @__PURE__ */ jsxRuntimeExports.jsx(LicenseStatusCard, {}) : Promo ? /* @__PURE__ */ jsxRuntimeExports.jsx(Promo, {}) : null })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(QuickActionsCard, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(MoreFromStudio, {})
  ] });
}
const DashboardPage$1 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: DashboardPage
}, Symbol.toStringTag, { value: "Module" }));
export {
  Alert as A,
  Badge as B,
  CompanionAlert as C,
  DashboardPage$1 as D,
  LiteAlert as L,
  Progress as P,
  UtilityRail as U,
  AlertTitle as a,
  AlertDescription as b,
  ProChip as c,
  useProLock as u
};
