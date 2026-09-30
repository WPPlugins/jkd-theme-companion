import { j as jsxRuntimeExports, r as reactExports, f as useSearchParams, L as Link, u as useParams } from "./vendor-react-CBbdtnf2.js";
import { _ as __, s as sprintf, b as _n } from "./host-runtime-BroS_2SK.js";
import { u as useEnvatoLimit, E as EnvatoLimitNotice, R as RequirementsAlert } from "./module-integrations-BlQO_VUF.js";
import { a as useQuery, b as useQueryClient, u as useMutation } from "./vendor-query-CSqY8G1x.js";
import { a as apiFetch, d as cn, T as Tooltip, k as TooltipTrigger, l as TooltipContent, B as Button, u as useAppStore, S as Skeleton, j as jkdToast, P as PageHeader, E as EmptyState, b as apiFetchData, C as Card, m as CardHeader, n as CardTitle, o as CardDescription, c as CardContent } from "./module-upgrade-DPWVP9sQ.js";
import { E as ErrorState, L as Label, a as Separator, I as Input } from "./module-preferences-DNSD2Xz_.js";
import { B as Badge, P as Progress, A as Alert, a as AlertTitle, b as AlertDescription } from "./module-dashboard-CyZnQrGa.js";
import { aC as Plug, aY as CircleCheck, C as Crown, aJ as Lock, D as Download, ax as ExternalLink, X, aI as Check, aZ as CornerDownRight, L as LoaderCircle, o as TriangleAlert, aR as Circle, i as ChevronRight, V as RefreshCw, j as ChevronDown, a_ as ChevronUp, I as Info, a$ as Images, al as Sparkles, b0 as Ban, Z as Upload, b1 as CloudUpload, n as CircleX } from "./vendor-icons-BSdmf035.js";
import { p as Root, q as Trigger, r as Content, s as Close, t as Title, D as Description, u as Portal, O as Overlay, v as Checkbox$1, w as CheckboxIndicator, x as Root2, L as List, y as Trigger$1, z as Content$1, B as Root2$1, E as Item2, F as Root2$2, G as Trigger$2, J as Icon, V as Value, K as Portal$1, M as Content2, N as Viewport, Q as Item, U as ItemIndicator, W as ItemText, X as ScrollUpButton, Y as ScrollDownButton } from "./vendor-radix-CO8qP6_5.js";
function isComingSoon(e) {
  return e.lock_reason === "pending" || !e.thumbnail && !e.preview_url && !e.installable;
}
const EMPTY_CATALOG = { demos: [], pages: [] };
function useDemoCatalog() {
  return useQuery({
    queryKey: ["demo-catalog"],
    queryFn: () => apiFetch("demo/catalog").then((r) => ({ ...EMPTY_CATALOG, ...r.data }))
  });
}
function normalizePlugin(entry) {
  return typeof entry === "string" ? { slug: entry } : entry;
}
function normalizeIntegration(entry) {
  return typeof entry === "string" ? { slug: entry } : entry;
}
const WPORG_ICONS = ["icon-256x256.png", "icon-128x128.png", "icon.svg"];
function slugToLabel(slug) {
  return slug.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}
function labelFor({ slug, name }) {
  if (name) return name;
  return slugToLabel(slug);
}
function PluginLogo({
  plugin,
  className,
  size = "md",
  wporg = false
}) {
  const p = normalizePlugin(plugin);
  const label = labelFor(p);
  const [attempt, setAttempt] = reactExports.useState(0);
  reactExports.useEffect(() => setAttempt(0), [p.slug, p.logo, wporg]);
  const candidates = [
    ...p.logo ? [p.logo] : [],
    ...wporg ? WPORG_ICONS.map((name) => `https://ps.w.org/${p.slug}/assets/${name}`) : []
  ];
  const src = candidates[attempt] ?? null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Tooltip, { disableHoverableContent: true, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
      "span",
      {
        className: cn(
          "inline-flex items-center justify-center overflow-hidden rounded-md",
          size === "sm" ? "size-5" : "size-6",
          !src && "bg-muted text-muted-foreground",
          className
        ),
        children: src ? /* @__PURE__ */ jsxRuntimeExports.jsx(
          "img",
          {
            src,
            alt: label,
            className: "size-full object-contain",
            onError: () => setAttempt((a) => a + 1)
          }
        ) : /* @__PURE__ */ jsxRuntimeExports.jsx(Plug, { size: size === "sm" ? 11 : 13, "aria-hidden": true })
      }
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(TooltipContent, { sideOffset: 6, children: label })
  ] });
}
function IntegrationLogo({
  integration,
  className,
  size = "md"
}) {
  const i = normalizeIntegration(integration);
  const label = labelFor(i);
  const initial = (i.slug.trim().charAt(0) || "?").toUpperCase();
  const [broken, setBroken] = reactExports.useState(false);
  const logo = broken ? null : i.thumbnail;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Tooltip, { disableHoverableContent: true, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
      "span",
      {
        className: cn(
          "inline-flex items-center justify-center overflow-hidden rounded-full font-medium",
          logo ? "bg-muted" : "border border-dashed border-border text-muted-foreground",
          size === "sm" ? "size-5 text-[10px]" : "size-6 text-xs",
          className
        ),
        children: logo ? /* @__PURE__ */ jsxRuntimeExports.jsx("img", { src: logo, alt: label, className: "size-full object-cover", onError: () => setBroken(true) }) : initial
      }
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(TooltipContent, { sideOffset: 6, children: label })
  ] });
}
function IntegrationLogoRow({
  integrations,
  className,
  size = "md"
}) {
  if (!integrations.length) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: cn("flex flex-wrap items-center", size === "sm" ? "gap-1" : "gap-1.5", className), children: integrations.map((integration) => {
    const i = normalizeIntegration(integration);
    return /* @__PURE__ */ jsxRuntimeExports.jsx(IntegrationLogo, { integration: i, size }, i.slug);
  }) });
}
function PluginLogoRow({
  plugins,
  className,
  size = "md"
}) {
  if (!plugins.length) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: cn("flex flex-wrap items-center", size === "sm" ? "gap-1" : "gap-1.5", className), children: plugins.map((plugin) => {
    const p = normalizePlugin(plugin);
    return /* @__PURE__ */ jsxRuntimeExports.jsx(PluginLogo, { plugin: p, size }, p.slug);
  }) });
}
const placeholderImage = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMjAwIiBoZWlnaHQ9Ijc1MCIgdmlld0JveD0iMCAwIDEyMDAgNzUwIiBmaWxsPSJub25lIj4KICA8cmVjdCB3aWR0aD0iMTIwMCIgaGVpZ2h0PSI3NTAiIGZpbGw9IiNGMUYyRjQiLz4KICA8ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSg0MDMgMzQyKSIgZmlsbD0iI0M3Q0FDRSI+CiAgICA8cGF0aCB0cmFuc2Zvcm09InNjYWxlKDEuMjQpIiBkPSJNNTAgMzkuMjkzMUM1MCA0Ni44NjMyIDQzLjkxNjkgNTMgMzYuNDEzIDUzSDBWMEg1MFYzOS4yOTMxWk0xMS40MTMgMjAuNjUxN0gyNy4xNzM5VjMyLjE2NTVIMTEuNDEzVjQxLjQ4NjJIMzEuMTc1OUMzNS4yNjg5IDQxLjQ4NjIgMzguNTg3IDM4LjEzMTQgMzguNTg3IDMzLjk5MzFWMTEuNTEzOEgxMS40MTNWMjAuNjUxN1oiLz4KICA8L2c+CiAgPHRleHQgeD0iNDg5IiB5PSIzNzUiIGRvbWluYW50LWJhc2VsaW5lPSJjZW50cmFsIiBmb250LWZhbWlseT0iR2Vpc3QsIHN5c3RlbS11aSwgLWFwcGxlLXN5c3RlbSwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSI1NiIgZm9udC13ZWlnaHQ9IjUwMCIgbGV0dGVyLXNwYWNpbmc9IjEiIGZpbGw9IiNDN0NBQ0UiPmprZGV2c3R1ZGlvPC90ZXh0Pgo8L3N2Zz4K";
function DemoCard({
  entry,
  installLabel,
  onInstall,
  hideThumbnail = false
}) {
  var _a;
  const { upgradeUrl } = useEnvatoLimit();
  const deps = entry.required_plugins ?? [];
  const integrations = entry.required_integrations ?? [];
  const comingSoon = isComingSoon(entry);
  const installable = entry.installable ?? (Boolean(entry.url) || entry.requires_download === true);
  const MAX_MARKS = 3;
  const shownDeps = deps.slice(0, MAX_MARKS);
  const shownIntegrations = integrations.slice(0, Math.max(0, MAX_MARKS - shownDeps.length));
  const overflow = deps.length + integrations.length - (shownDeps.length + shownIntegrations.length);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "group flex flex-col gap-3", children: [
    !hideThumbnail && // The preview is a surface like any other: it carries the slab, so it
    // gets the same border and hard bottom edge as the cards and controls
    // around it. No hover scale - the image is the content, and zooming it
    // under the cursor moves the design the customer is trying to read.
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "jkd-slab relative overflow-hidden rounded-lg bg-muted", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "img",
        {
          src: entry.thumbnail || placeholderImage,
          alt: entry.name,
          loading: "lazy",
          onError: (e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = placeholderImage;
          },
          className: "block h-auto w-full"
        }
      ),
      entry.imported && /* @__PURE__ */ jsxRuntimeExports.jsxs(Badge, { variant: "success", size: "sm", className: "absolute right-2 top-2 gap-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 12, "aria-hidden": true }),
        __("Imported", "jkd-toolkit")
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-w-0 items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "min-w-0 truncate text-lg font-semibold text-foreground", children: entry.name }),
          comingSoon && // The package has no file uploaded yet, so it is missing for
          // everyone - a note beside the name, not a dead button.
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "shrink-0 text-sm text-muted-foreground", children: __("(coming soon)", "jkd-toolkit") }),
          (deps.length > 0 || integrations.length > 0) && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex shrink-0 items-center gap-1", children: [
            shownDeps.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(PluginLogoRow, { plugins: shownDeps, size: "sm" }),
            shownIntegrations.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(IntegrationLogoRow, { integrations: shownIntegrations, size: "sm" }),
            overflow > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(Badge, { variant: "secondary", size: "sm", className: "px-1.5", children: [
              "+",
              overflow
            ] })
          ] })
        ] }),
        ((_a = entry.category) == null ? void 0 : _a.trim()) && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-sm text-muted-foreground", children: entry.category }),
        entry.subtitle && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-sm text-muted-foreground", children: entry.subtitle })
      ] }),
      hideThumbnail && entry.imported && /* @__PURE__ */ jsxRuntimeExports.jsxs(Badge, { variant: "success", size: "sm", className: "shrink-0 gap-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 12, "aria-hidden": true }),
        __("Imported", "jkd-toolkit")
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-4", children: [
      comingSoon ? null : entry.locked ? (
        // Not a Pro padlock: the license is valid and this design is simply
        // newer than the version it covers. So the card offers the way to get
        // it rather than a dead disabled button - a locked design is the best
        // possible moment to show the upgrade. Without an upgrade URL there is
        // nowhere to send anyone, and only then does it fall back to the
        // padlock.
        upgradeUrl ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "primary", size: "sm", asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "a",
          {
            href: upgradeUrl,
            target: "_blank",
            rel: "noopener noreferrer",
            title: __("This design comes with a license bought from us.", "jkd-toolkit"),
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Crown, { size: 15, "aria-hidden": true }),
              __("Upgrade", "jkd-toolkit")
            ]
          }
        ) }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
          Button,
          {
            variant: "secondary",
            size: "sm",
            disabled: true,
            title: __("This design is not included with an Envato license.", "jkd-toolkit"),
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 15, "aria-hidden": true }),
              __("Not included", "jkd-toolkit")
            ]
          }
        )
      ) : installable ? /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { variant: "primary", size: "sm", onClick: () => onInstall(entry), children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { size: 15, "aria-hidden": true }),
        installLabel
      ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
        Button,
        {
          variant: "secondary",
          size: "sm",
          disabled: true,
          title: __("This premium demo needs the Pro plugin and an active license to install.", "jkd-toolkit"),
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 15, "aria-hidden": true }),
            __("Pro", "jkd-toolkit")
          ]
        }
      ),
      entry.preview_url && /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "link", size: "sm", className: "h-auto gap-1 px-0 py-0 font-medium", asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { href: entry.preview_url, target: "_blank", rel: "noopener noreferrer", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { size: 15, "aria-hidden": true }),
        __("Live demo", "jkd-toolkit")
      ] }) })
    ] })
  ] });
}
function Dialog({
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Root, { "data-slot": "dialog", ...props });
}
function DialogTrigger({
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Trigger, { "data-slot": "dialog-trigger", ...props });
}
function DialogPortal({
  ...props
}) {
  const container = typeof document !== "undefined" ? document.getElementById("jkd-toolkit-app") ?? void 0 : void 0;
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Portal, { "data-slot": "dialog-portal", container, ...props });
}
function DialogOverlay({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    Overlay,
    {
      "data-slot": "dialog-overlay",
      style: { top: "var(--wp-admin--admin-bar--height, 32px)" },
      className: cn(
        "fixed inset-x-0 bottom-0 isolate z-[99990] bg-black/40 backdrop-blur-sm duration-200 data-[state=open]:animate-in data-[state=open]:fade-in-0",
        className
      ),
      ...props
    }
  );
}
function DialogContent({
  className,
  overlayClassName,
  children,
  showCloseButton = true,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(DialogPortal, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(DialogOverlay, { className: overlayClassName }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      Content,
      {
        "data-slot": "dialog-content",
        className: cn(
          // Enter-only animation - no exit animation (Radix replays it on close,
          // which reads as a "re-close" flicker; mirrors the OverlayModal, which
          // simply unmounts).
          "fixed top-1/2 left-1/2 z-[99991] grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-lg bg-popover p-4 text-sm text-popover-foreground jkd-slab [--slab-depth:3px] duration-200 outline-none sm:max-w-sm data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
          className
        ),
        ...props,
        children: [
          children,
          showCloseButton && /* @__PURE__ */ jsxRuntimeExports.jsx(Close, { "data-slot": "dialog-close", asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
            Button,
            {
              variant: "ghost",
              className: "absolute top-2.5 right-2.5 cursor-pointer text-muted-foreground hover:bg-transparent hover:text-foreground",
              size: "icon-sm",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "size-[18px]" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "sr-only", children: "Close" })
              ]
            }
          ) })
        ]
      }
    )
  ] });
}
function DialogHeader({ className, ...props }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      "data-slot": "dialog-header",
      className: cn("flex flex-col gap-1", className),
      ...props
    }
  );
}
function DialogTitle({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    Title,
    {
      "data-slot": "dialog-title",
      className: cn(
        "m-0 text-base leading-snug font-medium",
        className
      ),
      ...props
    }
  );
}
function DialogDescription({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    Description,
    {
      "data-slot": "dialog-description",
      className: cn(
        "m-0 text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className
      ),
      ...props
    }
  );
}
function Checkbox({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    Checkbox$1,
    {
      "data-slot": "checkbox",
      className: cn(
        "peer jkd-slab [--slab-depth:1px] relative inline-flex size-[18px] shrink-0 items-center justify-center rounded-[4px] bg-transparent outline-none cursor-pointer",
        "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-ring",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "aria-invalid:[--slab-edge:var(--edge-danger)]",
        "data-[state=checked]:[--slab-edge:var(--edge-brand)] data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground",
        className
      ),
      ...props,
      children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        CheckboxIndicator,
        {
          "data-slot": "checkbox-indicator",
          className: "grid place-content-center text-current",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "size-[12px]", strokeWidth: 3 })
        }
      )
    }
  );
}
const DEV_MOCK_GROUPS = [
  { id: "content:post", kind: "content", post_type: "post", label: "Posts", count: 48 },
  { id: "content:page", kind: "content", post_type: "page", label: "Pages", count: 17 },
  { id: "content:category", kind: "content", post_type: "category", label: "Categories", count: 12 },
  { id: "content:portfolio", kind: "content", post_type: "portfolio", label: "Portfolio Items", count: 24 },
  { id: "content:product", kind: "content", post_type: "product", label: "Products", count: 63 },
  { id: "content:testimonial", kind: "content", post_type: "testimonial", label: "Testimonials", count: 9 },
  { id: "content:team", kind: "content", post_type: "team", label: "Team Members", count: 8 },
  { id: "content:service", kind: "content", post_type: "service", label: "Services", count: 6 },
  { id: "content:faq", kind: "content", post_type: "faq", label: "FAQs", count: 21 },
  { id: "content:event", kind: "content", post_type: "event", label: "Events", count: 14 },
  { id: "content:gallery", kind: "content", post_type: "gallery", label: "Galleries", count: 5 },
  { id: "content:nav_menu_item", kind: "content", post_type: "nav_menu_item", label: "Menus", count: 3 },
  { id: "media", kind: "media", label: "Media Library", count: 312 },
  { id: "settings", kind: "settings", label: "Reading & front-page settings", count: 1 }
];
const DEV_MOCK_CONFLICTS = [
  { post_type: "page", label: "Pages", title: "Home", slug: "home", existing_id: 2 },
  { post_type: "page", label: "Pages", title: "About", slug: "about", existing_id: 8 },
  { post_type: "page", label: "Pages", title: "Contact", slug: "contact", existing_id: 9 },
  { post_type: "post", label: "Posts", title: "Hello World", slug: "hello-world", existing_id: 1 },
  { post_type: "post", label: "Posts", title: "Sample Story", slug: "sample-story", existing_id: 14 }
];
const STEP_SEQUENCE = ["init", "requirements", "terms", "media", "content", "rewrite", "settings", "done"];
const STEP_END_PERCENT = {
  init: 4,
  requirements: 10,
  terms: 16,
  media: 52,
  content: 80,
  rewrite: 90,
  settings: 97,
  done: 100
};
const MOCK_STEP_LOG = {
  init: "Preparing import...",
  requirements: "Setting up required plugins...",
  terms: "Importing categories and tags...",
  media: "Importing media...",
  content: "Importing content...",
  rewrite: "Finalizing links and images...",
  settings: "Applying site settings...",
  done: "Import complete."
};
const PACK_DISPLAY_STEPS = [
  { key: "terms", label: __("Categories and tags", "jkd-toolkit") },
  { key: "media", label: __("Images and files", "jkd-toolkit") },
  { key: "content", label: __("Posts and pages", "jkd-toolkit") },
  { key: "rewrite", label: __("Links and references", "jkd-toolkit") },
  { key: "settings", label: __("Site settings", "jkd-toolkit") }
];
function displaySteps(selection, requirementCount = 0) {
  if (!selection) return PACK_DISPLAY_STEPS;
  const steps = [];
  if (selection.requirements && requirementCount > 0) {
    steps.push({ key: "requirements", label: __("Required plugins", "jkd-toolkit") });
  }
  steps.push({ key: "terms", label: __("Categories and tags", "jkd-toolkit") });
  if (selection.media) steps.push({ key: "media", label: __("Images and files", "jkd-toolkit") });
  if (selection.content.length > 0) {
    steps.push({ key: "content", label: __("Posts and pages", "jkd-toolkit") });
  }
  if (selection.media || selection.content.length > 0) {
    steps.push({ key: "rewrite", label: __("Links and references", "jkd-toolkit") });
  }
  if (selection.settings) steps.push({ key: "settings", label: __("Site settings", "jkd-toolkit") });
  if (selection.widgets) steps.push({ key: "settings", label: __("Widgets", "jkd-toolkit") });
  if (selection.theme_options) {
    steps.push({ key: "settings", label: __("Theme options", "jkd-toolkit") });
  }
  if (selection.customizer) {
    steps.push({ key: "settings", label: __("Customizer", "jkd-toolkit") });
  }
  if (selection.fonts) steps.push({ key: "settings", label: __("Fonts", "jkd-toolkit") });
  return steps;
}
function stepIndex(step) {
  return STEP_SEQUENCE.indexOf(step);
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function useDemoPack() {
  const queryClient = useQueryClient();
  const [phase, setPhase] = reactExports.useState("idle");
  const [groups, setGroups] = reactExports.useState([]);
  const [site, setSite] = reactExports.useState({ name: "", url: "" });
  const [percent, setPercent] = reactExports.useState(0);
  const [step, setStep] = reactExports.useState("");
  const [log, setLog] = reactExports.useState("");
  const [errorMessage, setErrorMessage] = reactExports.useState("");
  const [issueSummary, setIssueSummary] = reactExports.useState(null);
  const [preflight, setPreflight] = reactExports.useState(null);
  const [conflicts, setConflicts] = reactExports.useState([]);
  const [mock, setMock] = reactExports.useState(false);
  const [requirements, setRequirements] = reactExports.useState([]);
  const reset = reactExports.useCallback(() => {
    setPhase("idle");
    setGroups([]);
    setSite({ name: "", url: "" });
    setPercent(0);
    setStep("");
    setLog("");
    setErrorMessage("");
    setIssueSummary(null);
    setPreflight(null);
    setConflicts([]);
    setMock(false);
    setRequirements([]);
  }, []);
  const analyze = reactExports.useCallback(async (slug, type, requiresDownload = false) => {
    var _a, _b;
    setErrorMessage("");
    setMock(false);
    const isMockCandidate = Boolean((_a = window.__JKD_TOOLKIT__) == null ? void 0 : _a.is_dev) || slug === "magazine";
    if (requiresDownload || isMockCandidate) {
      setPhase("downloading");
      if (requiresDownload && !isMockCandidate) {
        try {
          await apiFetch("demo/download", {
            method: "POST",
            body: JSON.stringify({ slug, type })
          });
        } catch (e) {
          console.warn("[jkd-toolkit] demo download failed", e);
        }
      } else {
        await sleep(1400);
      }
    }
    setPhase("analyzing");
    try {
      const res = await apiFetch("demo/pack/analyze", {
        method: "POST",
        body: JSON.stringify({ slug, type })
      });
      setGroups(res.data.groups ?? []);
      setSite(res.data.site ?? { name: "", url: "" });
      const pf = res.data.preflight ?? null;
      setPreflight(pf);
      setPhase(pf && pf.missing > 0 ? "requirements" : "ready");
    } catch (e) {
      if (((_b = window.__JKD_TOOLKIT__) == null ? void 0 : _b.is_dev) || slug === "magazine") {
        console.warn("[jkd-toolkit] demo pack analyze failed - using mock groups", e);
        setGroups(DEV_MOCK_GROUPS);
        setSite({ name: "Mock Demo Site", url: window.location.origin });
        setMock(true);
        setPhase("ready");
        return;
      }
      setErrorMessage(e instanceof Error ? e.message : __("Could not read the pack.", "jkd-toolkit"));
      setPhase("error");
    }
  }, []);
  const runImport = reactExports.useCallback(
    async (slug, type, selection, strategy) => {
      var _a;
      setPhase("importing");
      setPercent(0);
      setStep(STEP_SEQUENCE[0]);
      setLog(__("Preparing import...", "jkd-toolkit"));
      setErrorMessage("");
      if (mock) {
        for (const current of STEP_SEQUENCE) {
          setStep(current);
          setLog(MOCK_STEP_LOG[current]);
          await sleep(current === "content" || current === "media" ? 900 : 500);
          setPercent(STEP_END_PERCENT[current] ?? 0);
        }
        setPercent(100);
        setPhase("done");
        queryClient.invalidateQueries({ queryKey: ["demo-catalog"] });
        queryClient.invalidateQueries({ queryKey: ["onboarding"] });
        return;
      }
      try {
        for (let s = 0; s < STEP_SEQUENCE.length; s++) {
          const current = STEP_SEQUENCE[s];
          setStep(current);
          const startPct = s > 0 ? STEP_END_PERCENT[STEP_SEQUENCE[s - 1]] ?? 0 : 0;
          const endPct = STEP_END_PERCENT[current] ?? percent;
          let data;
          let prevDone = -1;
          do {
            const initSelection = strategy ? { ...selection, strategy } : selection;
            const res = await apiFetch("demo/pack/import", {
              method: "POST",
              body: JSON.stringify({
                slug,
                type,
                step: current,
                ...current === "init" ? { selection: initSelection } : {}
              })
            });
            data = res.data;
            if (data.requirements) setRequirements(data.requirements);
            if (data.status === "failed") {
              const first = (_a = data.errors) == null ? void 0 : _a[0];
              const msg = typeof first === "string" ? first : (first == null ? void 0 : first.message) || data.log || __("Import failed.", "jkd-toolkit");
              setErrorMessage(msg);
              setPhase("error");
              queryClient.invalidateQueries({ queryKey: ["demo-job"] });
              return;
            }
            setPercent(
              data.total > 0 && data.done < data.total ? Math.round(startPct + (endPct - startPct) * (data.done / data.total)) : endPct
            );
            if (data.log) setLog(data.log);
            if (data.done <= prevDone) break;
            prevDone = data.done;
          } while (data.status === "running" && data.step === current && data.done < data.total);
          if (data.status === "complete_with_warnings") {
            setIssueSummary(data.log ?? null);
          }
        }
        setPercent(100);
        setPhase("done");
        queryClient.invalidateQueries({ queryKey: ["demo-catalog"] });
        queryClient.invalidateQueries({ queryKey: ["onboarding"] });
      } catch (e) {
        setErrorMessage(e instanceof Error ? e.message : __("Import failed.", "jkd-toolkit"));
        setPhase("error");
      }
    },
    [mock, percent, queryClient]
  );
  const beginImport = reactExports.useCallback(
    async (slug, type, selection) => {
      var _a;
      setErrorMessage("");
      if (mock) {
        setConflicts(DEV_MOCK_CONFLICTS);
        setPhase("conflicts");
        return;
      }
      setPhase("checking");
      try {
        const res = await apiFetch(
          "demo/pack/conflicts",
          { method: "POST", body: JSON.stringify({ slug, type, selection }) }
        );
        const list = ((_a = res.data) == null ? void 0 : _a.conflicts) ?? [];
        if (list.length > 0) {
          setConflicts(list);
          setPhase("conflicts");
          return;
        }
      } catch (e) {
        console.warn("[jkd-toolkit] conflict scan failed - importing without prompt", e);
      }
      await runImport(slug, type, selection);
    },
    [mock, runImport]
  );
  const resolveConflicts = reactExports.useCallback(
    (slug, type, selection, strategy) => {
      setConflicts([]);
      return runImport(slug, type, selection, strategy);
    },
    [runImport]
  );
  const continueToSelection = reactExports.useCallback(() => setPhase("ready"), []);
  const cancelConflicts = reactExports.useCallback(() => {
    setConflicts([]);
    setPhase("ready");
  }, []);
  return {
    phase,
    groups,
    site,
    percent,
    step,
    log,
    errorMessage,
    issueSummary,
    preflight,
    conflicts,
    // What the requirements step could not set up on its own, so the success
    // screen can tell the user what still needs doing.
    failedRequirements: requirements.filter((r) => r.status === "failed"),
    analyze,
    continueToSelection,
    beginImport,
    resolveConflicts,
    cancelConflicts,
    reset
  };
}
const studioMark = "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20width='64'%20height='64'%20viewBox='0%200%2064%2064'%20fill='none'%3e%3crect%20width='64'%20height='64'%20fill='%2318181B'/%3e%3cpath%20transform='translate(14%2014.5)%20scale(0.72)'%20fill='%23FFFFFF'%20d='M50%2039.2931C50%2046.8632%2043.9169%2053%2036.413%2053H0V0H50V39.2931ZM11.413%2020.6517H27.1739V32.1655H11.413V41.4862H31.1759C35.2689%2041.4862%2038.587%2038.1314%2038.587%2033.9931V11.5138H11.413V20.6517Z'/%3e%3c/svg%3e";
function pluginManualReason(plugin) {
  switch (plugin.source) {
    case "companion":
      return __("Comes with your theme. Install and turn it on.", "jkd-toolkit");
    case "external":
      return __("Install it yourself.", "jkd-toolkit");
    default:
      return __("Ask a network admin to install it.", "jkd-toolkit");
  }
}
function integrationManualReason(status) {
  switch (status) {
    case "gated":
      return __("Needs the Pro plugin and a license.", "jkd-toolkit");
    case "toolkit_outdated":
      return __("Needs a toolkit update.", "jkd-toolkit");
    case "unknown":
      return __("Not available on this site.", "jkd-toolkit");
    default:
      return __("Turn it on yourself.", "jkd-toolkit");
  }
}
function ActionMark({ action, reason }) {
  if (action === "none") {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "span",
      {
        className: "inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--badge-success-fill)] text-[var(--badge-success-text)]",
        title: __("Ready", "jkd-toolkit"),
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 12, "aria-hidden": true }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "sr-only", children: __("Ready", "jkd-toolkit") })
        ]
      }
    );
  }
  if (action === "install") {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "info", size: "sm", children: __("Auto-install", "jkd-toolkit") });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "warning", size: "sm", children: reason });
}
function RequirementsPane({
  preflight,
  plugins,
  onContinue
}) {
  const pluginRows = (preflight == null ? void 0 : preflight.plugins) ?? [];
  const integrationRows = (preflight == null ? void 0 : preflight.integrations) ?? [];
  const known = new Map(plugins.map((p) => [normalizePlugin(p).slug, normalizePlugin(p)]));
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-h-0 flex-1 flex-col gap-4", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-h-0 flex-1 space-y-4 overflow-y-auto pr-1", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: __("The import will set these up first.", "jkd-toolkit") }),
      pluginRows.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-medium text-foreground", children: __("Plugins", "jkd-toolkit") }),
        pluginRows.map((p) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 text-sm", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            PluginLogo,
            {
              plugin: (
                // The theme's own Pro plugin has no directory icon; it is ours.
                p.source === "companion" ? { slug: p.slug, name: p.name, logo: studioMark } : known.get(p.slug) ?? { slug: p.slug, name: p.name }
              ),
              wporg: p.source === "wordpress.org",
              size: "sm"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "min-w-0 flex-1 truncate text-foreground", children: p.name }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(ActionMark, { action: p.action, reason: pluginManualReason(p) })
        ] }, p.slug))
      ] }),
      integrationRows.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-medium text-foreground", children: __("Integrations", "jkd-toolkit") }),
        integrationRows.map((i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 text-sm", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(IntegrationLogo, { integration: i, size: "sm" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "min-w-0 flex-1 truncate text-foreground", children: i.name || slugToLabel(i.slug) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(ActionMark, { action: i.action, reason: integrationManualReason(i.status) })
          ] }),
          (i.requires ?? []).map((dep) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "flex items-center gap-2 pl-7 text-xs text-muted-foreground",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(CornerDownRight, { size: 12, className: "shrink-0 opacity-60", "aria-hidden": true }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "min-w-0 flex-1 truncate", children: dep.name || slugToLabel(dep.slug) }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "shrink-0", children: dep.status === "active" ? __("Ready", "jkd-toolkit") : __("Comes with it", "jkd-toolkit") })
              ]
            },
            dep.slug
          ))
        ] }, i.slug))
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "primary", className: "w-full shrink-0", onClick: onContinue, children: __("Continue", "jkd-toolkit") })
  ] });
}
function buildSelection(groups, checked) {
  return {
    content: groups.filter((g) => g.kind === "content" && g.post_type && checked.has(g.id)).map((g) => g.post_type),
    media: checked.has("media"),
    settings: checked.has("settings"),
    widgets: checked.has("widgets"),
    theme_options: checked.has("theme_options"),
    customizer: checked.has("customizer"),
    fonts: checked.has("fonts"),
    requirements: true
  };
}
function PreviewPane({ entry }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "img",
    {
      src: entry.thumbnail || placeholderImage,
      alt: entry.name,
      onError: (e) => {
        e.currentTarget.onerror = null;
        e.currentTarget.src = placeholderImage;
      },
      className: "max-h-[78vh] w-full self-start rounded-lg object-contain"
    }
  );
}
function DemoImportModal({
  entry,
  type,
  selectable,
  onClose
}) {
  const homeUrl = useAppStore((s) => s.homeUrl);
  const {
    phase,
    groups,
    percent,
    step,
    log,
    errorMessage,
    issueSummary,
    preflight,
    conflicts,
    failedRequirements,
    analyze,
    continueToSelection,
    beginImport,
    resolveConflicts,
    cancelConflicts,
    reset
  } = useDemoPack();
  const [checked, setChecked] = reactExports.useState(/* @__PURE__ */ new Set());
  const [clearWidgets, setClearWidgets] = reactExports.useState(true);
  const [thumbnails, setThumbnails] = reactExports.useState(true);
  const canClearWidgets = type === "demos";
  const requirementCount = ((preflight == null ? void 0 : preflight.plugins) ?? []).filter((p) => p.action === "install").length + ((preflight == null ? void 0 : preflight.integrations) ?? []).filter((i) => i.action === "install").length;
  reactExports.useEffect(() => {
    if (entry) analyze(entry.slug, type, Boolean(entry.requires_download));
  }, [entry == null ? void 0 : entry.slug]);
  reactExports.useEffect(() => {
    setChecked(new Set(groups.map((g) => g.id)));
  }, [groups]);
  const selection = reactExports.useMemo(
    () => ({
      ...buildSelection(groups, checked),
      clear_widgets: canClearWidgets && clearWidgets,
      thumbnails,
      requirement_count: requirementCount
    }),
    [groups, checked, canClearWidgets, clearWidgets, thumbnails, requirementCount]
  );
  const nothingSelected = selection.content.length === 0 && !selection.media && !selection.settings && !selection.widgets && !selection.theme_options && !selection.customizer && !selection.fonts;
  const handleOpenChange = (open) => {
    if (!open) {
      onClose();
      reset();
    }
  };
  const toggle = (id) => setChecked((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });
  const startImport = () => {
    if (entry) beginImport(entry.slug, type, selection);
  };
  const isDone = phase === "done";
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Dialog, { open: entry !== null, onOpenChange: handleOpenChange, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
    DialogContent,
    {
      className: cn(
        "[--slab-depth:0px]",
        isDone ? "sm:max-w-md" : "max-h-[88vh] w-[95vw] sm:max-w-[1100px]"
      ),
      showCloseButton: phase !== "importing",
      children: entry && (isDone ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        SuccessState,
        {
          homeUrl,
          issueSummary,
          failedRequirements,
          onClose: () => handleOpenChange(false)
        }
      ) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-8 sm:grid-cols-[3fr_2fr] sm:gap-12", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(PreviewPane, { entry }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "relative min-h-0 sm:min-h-[380px]", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-full flex-col gap-4 sm:absolute sm:inset-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "shrink-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(DialogTitle, { className: "text-[22px] font-semibold leading-tight text-foreground", children: entry.name }),
            entry.subtitle ? /* @__PURE__ */ jsxRuntimeExports.jsx(DialogDescription, { className: "mt-1 text-sm text-muted-foreground", children: entry.subtitle }) : /* @__PURE__ */ jsxRuntimeExports.jsx(DialogDescription, { className: "sr-only", children: entry.name })
          ] }),
          phase === "downloading" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-1 flex-col justify-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-2 text-sm font-medium text-foreground", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 15, className: "animate-spin", "aria-hidden": true }),
              __("Downloading demo...", "jkd-toolkit")
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: __("Fetching the demo package - this only takes a moment.", "jkd-toolkit") })
          ] }),
          phase === "analyzing" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-5 w-2/3" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-5 w-1/2" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-5 w-3/5" })
          ] }),
          phase === "error" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-1 flex-col items-center justify-center gap-3 text-center", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { size: 40, className: "text-destructive", "aria-hidden": true }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-lg font-semibold text-foreground", children: __("Something went wrong", "jkd-toolkit") }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: errorMessage })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              Button,
              {
                variant: "primary",
                onClick: () => entry && analyze(entry.slug, type, Boolean(entry.requires_download)),
                children: __("Try again", "jkd-toolkit")
              }
            )
          ] }),
          phase === "checking" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-1 flex-col justify-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-2 text-sm font-medium text-foreground", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 15, className: "animate-spin", "aria-hidden": true }),
              __("Checking for existing content...", "jkd-toolkit")
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: __("Looking for posts and pages that already exist on your site.", "jkd-toolkit") })
          ] }),
          phase === "importing" && /* @__PURE__ */ jsxRuntimeExports.jsx(
            ImportProgress,
            {
              percent,
              step,
              log,
              steps: displaySteps(selection, requirementCount)
            }
          ),
          phase === "conflicts" && /* @__PURE__ */ jsxRuntimeExports.jsx(
            ConflictPrompt,
            {
              conflicts,
              onOverwrite: () => entry && resolveConflicts(entry.slug, type, selection, "overwrite"),
              onDuplicate: () => entry && resolveConflicts(entry.slug, type, selection, "duplicate"),
              onCancel: cancelConflicts
            }
          ),
          phase === "requirements" && /* @__PURE__ */ jsxRuntimeExports.jsx(
            RequirementsPane,
            {
              preflight,
              plugins: entry.required_plugins ?? [],
              onContinue: continueToSelection
            }
          ),
          phase === "ready" && /* @__PURE__ */ jsxRuntimeExports.jsx(
            ReadyPane,
            {
              selectable,
              groups,
              checked,
              toggle,
              nothingSelected,
              preflight,
              clearWidgets: canClearWidgets ? clearWidgets : null,
              onClearWidgetsChange: setClearWidgets,
              thumbnails,
              onThumbnailsChange: setThumbnails,
              onStart: startImport
            }
          )
        ] }) })
      ] }))
    }
  ) });
}
function ReadyPane({
  selectable,
  groups,
  checked,
  toggle,
  nothingSelected,
  preflight,
  clearWidgets,
  onClearWidgetsChange,
  thumbnails,
  onThumbnailsChange,
  onStart
}) {
  const blockers = ((preflight == null ? void 0 : preflight.environment) ?? []).filter((e) => e.level === "error");
  const cautions = ((preflight == null ? void 0 : preflight.environment) ?? []).filter((e) => e.level === "warning");
  const unmet = [
    ...((preflight == null ? void 0 : preflight.plugins) ?? []).filter((p) => p.required && p.action === "manual").map((p) => p.name),
    ...((preflight == null ? void 0 : preflight.integrations) ?? []).filter((i) => i.action === "manual").map((i) => i.name || i.slug)
  ];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-h-0 flex-1 flex-col gap-4", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-h-0 flex-1 space-y-4 overflow-y-auto pr-1", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: selectable ? __("Choose what to import, then start.", "jkd-toolkit") : __("Review and import.", "jkd-toolkit") }),
      blockers.map((issue) => /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { variant: "destructive", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, {}),
        /* @__PURE__ */ jsxRuntimeExports.jsx(AlertTitle, { children: __("This site cannot fit the demo", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(AlertDescription, { children: issue.message })
      ] }, issue.id)),
      unmet.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { variant: "destructive", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, {}),
        /* @__PURE__ */ jsxRuntimeExports.jsx(AlertTitle, { children: __("Set these up first", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(AlertDescription, { children: sprintf(
          /* translators: %s: comma-separated plugin and integration names. */
          __("The demo is built on %s. Install and turn them on, then open this demo again.", "jkd-toolkit"),
          unmet.join(", ")
        ) })
      ] }),
      cautions.map((issue) => /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { variant: "warning", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, {}),
        /* @__PURE__ */ jsxRuntimeExports.jsx(AlertTitle, { children: __("Some files will be skipped", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(AlertDescription, { children: issue.message })
      ] }, issue.id)),
      selectable ? groups.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: __("This pack has no importable content.", "jkd-toolkit") }) : (
        // Collapsed by default: a demo is normally imported whole, and fifteen
        // checkboxes are fifteen decisions nobody asked for. The count is what
        // is currently selected, so unticking a row is visible while closed.
        /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            CounterDisclosure,
            {
              label: __("Import everything", "jkd-toolkit"),
              count: groups.reduce((n, g) => checked.has(g.id) ? n + g.count : n, 0),
              children: groups.map((g) => /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex cursor-pointer items-center gap-2.5 text-sm", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Checkbox, { checked: checked.has(g.id), onCheckedChange: () => toggle(g.id) }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-foreground", children: g.label }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-muted-foreground", children: [
                  "(",
                  g.count,
                  ")"
                ] })
              ] }, g.id))
            }
          ),
          groups.some((g) => !checked.has(g.id)) && /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { variant: "warning", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, {}),
            /* @__PURE__ */ jsxRuntimeExports.jsx(AlertTitle, { children: __("Some parts are left out", "jkd-toolkit") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(AlertDescription, { children: __(
              "The demo is built as one piece. What you skip can leave missing images, empty menus or links that go nowhere.",
              "jkd-toolkit"
            ) })
          ] })
        ] })
      ) : /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "space-y-1.5 text-sm text-muted-foreground", children: groups.map((g) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-center justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: g.label }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "tabular-nums", children: g.count })
      ] }, g.id)) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2.5 border-t pt-4", children: [
        clearWidgets !== null && /* @__PURE__ */ jsxRuntimeExports.jsx(
          ImportOption,
          {
            checked: clearWidgets,
            onChange: onClearWidgetsChange,
            label: __("Clear widget areas first", "jkd-toolkit"),
            help: __(
              "Anything already in a widget area moves to Inactive Widgets, so only the demo's widgets show.",
              "jkd-toolkit"
            )
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          ImportOption,
          {
            checked: thumbnails,
            onChange: onThumbnailsChange,
            label: __("Create image sizes", "jkd-toolkit"),
            help: __(
              "Turn it off for a faster import. Images still arrive at full size, without the crops the theme uses for thumbnails.",
              "jkd-toolkit"
            )
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      Button,
      {
        variant: "primary",
        className: "w-full shrink-0",
        onClick: onStart,
        disabled: groups.length === 0 || selectable && nothingSelected || blockers.length > 0 || unmet.length > 0,
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { size: 15, "aria-hidden": true }),
          __("Start Import", "jkd-toolkit")
        ]
      }
    )
  ] });
}
function ImportOption({
  checked,
  onChange,
  label,
  help
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex cursor-pointer items-start gap-2.5 text-sm", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Checkbox, { className: "mt-0.5", checked, onCheckedChange: (v) => onChange(v === true) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex flex-col gap-0.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-foreground", children: label }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground", children: help })
    ] })
  ] });
}
function CounterDisclosure({
  label,
  count,
  defaultOpen = false,
  children
}) {
  const [open, setOpen] = reactExports.useState(defaultOpen);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      Button,
      {
        type: "button",
        variant: "ghost",
        size: "sm",
        className: "h-auto gap-1.5 px-0 font-normal hover:bg-transparent aria-expanded:bg-transparent",
        "aria-expanded": open,
        onClick: () => setOpen((o) => !o),
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            ChevronRight,
            {
              size: 15,
              "aria-hidden": true,
              className: cn("shrink-0 transition-transform", open && "rotate-90")
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-foreground", children: label }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "opacity-60", children: [
            "(",
            count,
            ")"
          ] })
        ]
      }
    ),
    open && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2 pl-[26px] pt-1.5", children })
  ] });
}
function ImportProgress({
  percent,
  step,
  log,
  steps = PACK_DISPLAY_STEPS
}) {
  const current = stepIndex(step);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-1 flex-col justify-center gap-4", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between text-sm", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium text-foreground", children: __("Importing...", "jkd-toolkit") }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "tabular-nums text-muted-foreground", children: [
        percent,
        "%"
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Progress, { value: percent }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "space-y-2.5", children: steps.map((s, i) => {
      const idx = stepIndex(s.key);
      const done = current > idx;
      const active = current === idx;
      return /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-center gap-2.5 text-sm", children: [
        done ? /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 16, className: "shrink-0 text-emerald-600", "aria-hidden": true }) : active ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 16, className: "shrink-0 animate-spin text-foreground", "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Circle, { size: 16, className: "shrink-0 text-muted-foreground/40", "aria-hidden": true }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "span",
          {
            className: cn(
              done && "text-foreground",
              active && "font-medium text-foreground",
              !done && !active && "text-muted-foreground"
            ),
            children: s.label
          }
        )
      ] }, `${s.key}:${i}`);
    }) }),
    log && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "sr-only", children: log })
  ] });
}
function ConflictPrompt({
  conflicts,
  onOverwrite,
  onDuplicate,
  onCancel
}) {
  const total = conflicts.length;
  const SAMPLE = 3;
  const byType = reactExports.useMemo(() => {
    const map = /* @__PURE__ */ new Map();
    for (const c of conflicts) {
      const label = c.label || c.post_type;
      map.set(label, [...map.get(label) ?? [], c.title || c.slug]);
    }
    return [...map.entries()];
  }, [conflicts]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-h-0 flex-1 flex-col gap-4", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-h-0 flex-1 space-y-4 overflow-y-auto pr-1", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { variant: "warning", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, {}),
        /* @__PURE__ */ jsxRuntimeExports.jsx(AlertTitle, { children: sprintf(
          /* translators: %d: number of conflicting items */
          _n("%d item already exists", "%d items already exist", total, "jkd-toolkit"),
          total
        ) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(AlertDescription, { children: __("Choose what happens to these before importing.", "jkd-toolkit") })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "space-y-2 text-sm", children: byType.map(([label, titles]) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-baseline gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium text-foreground", children: label }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-muted-foreground", children: [
            "(",
            titles.length,
            ")"
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "truncate text-muted-foreground", children: [
          titles.slice(0, SAMPLE).join(", "),
          titles.length > SAMPLE && sprintf(
            /* translators: %d: number of further items not listed by name */
            __(" and %d more", "jkd-toolkit"),
            titles.length - SAMPLE
          )
        ] })
      ] }, label)) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex shrink-0 flex-wrap items-center justify-between gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        Button,
        {
          variant: "link",
          size: "sm",
          className: "px-0 text-destructive underline hover:text-destructive/80",
          onClick: onCancel,
          children: __("Cancel", "jkd-toolkit")
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "secondary", size: "sm", onClick: onDuplicate, children: __("Keep both", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "primary", size: "sm", onClick: onOverwrite, children: __("Overwrite", "jkd-toolkit") })
      ] })
    ] })
  ] });
}
function SuccessState({
  homeUrl,
  issueSummary,
  failedRequirements,
  onClose
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-4 py-4 text-center", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(DialogTitle, { className: "sr-only", children: __("Import complete", "jkd-toolkit") }),
    issueSummary ? /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { size: 44, className: "text-amber-500", "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 44, className: "text-emerald-600", "aria-hidden": true }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-lg font-semibold text-foreground", children: issueSummary ? __("Demo installed, with some gaps", "jkd-toolkit") : `${__("Congratulations! Demo installed", "jkd-toolkit")} 🎉` }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: issueSummary ?? __("The content has been imported into your site.", "jkd-toolkit") })
    ] }),
    failedRequirements.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { variant: "warning", className: "w-full", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx(AlertTitle, { children: __("Some plugins could not be set up", "jkd-toolkit") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(AlertDescription, { children: /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "space-y-1", children: failedRequirements.map((r) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium", children: r.name }),
        r.error ? `: ${r.error}` : ""
      ] }, `${r.kind}:${r.slug}`)) }) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-center gap-2 pt-1", children: [
      homeUrl && /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "primary", asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { href: homeUrl, target: "_blank", rel: "noopener noreferrer", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { size: 16, "aria-hidden": true }),
        __("View website", "jkd-toolkit")
      ] }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "secondary", onClick: onClose, children: __("Back to admin", "jkd-toolkit") })
    ] })
  ] });
}
function useRunningImport() {
  var _a;
  const query = useQuery({
    queryKey: ["demo-job"],
    queryFn: () => apiFetch("demo/progress").then((r) => r.data ?? {}),
    refetchInterval: (q) => {
      var _a2;
      return ((_a2 = q.state.data) == null ? void 0 : _a2.status) === "running" ? 2500 : false;
    }
  });
  return { job: query.data ?? null, isRunning: ((_a = query.data) == null ? void 0 : _a.status) === "running" };
}
function jobPercent(job) {
  const bands = {
    init: [0, 6],
    terms: [6, 12],
    media: [12, 50],
    content: [50, 80],
    rewrite: [80, 90],
    settings: [90, 97],
    done: [100, 100]
  };
  const [start, end] = bands[(job == null ? void 0 : job.step) ?? ""] ?? [0, 0];
  const total = (job == null ? void 0 : job.total) ?? 0;
  const done = (job == null ? void 0 : job.processed) ?? 0;
  return total > 0 && done < total ? Math.round(start + (end - start) * (done / total)) : end;
}
function RunningImportModal({
  job,
  open,
  onClose
}) {
  var _a;
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Dialog, { open, onOpenChange: (o) => !o && onClose(), children: /* @__PURE__ */ jsxRuntimeExports.jsxs(DialogContent, { className: "sm:max-w-md", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(DialogTitle, { className: "text-[22px] font-semibold leading-tight text-foreground", children: __("Import in progress", "jkd-toolkit") }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(DialogDescription, { className: "sr-only", children: __("The current status of the running import.", "jkd-toolkit") }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      ImportProgress,
      {
        percent: jobPercent(job),
        step: (job == null ? void 0 : job.step) ?? "",
        log: (job == null ? void 0 : job.log) ?? "",
        steps: displaySteps((job == null ? void 0 : job.selection) ?? null, ((_a = job == null ? void 0 : job.selection) == null ? void 0 : _a.requirement_count) ?? 0)
      }
    )
  ] }) });
}
const ALL = "__all__";
function typeConfig(type) {
  switch (type) {
    case "pages":
      return { installLabel: __("Install", "jkd-toolkit"), selectable: true };
    case "demos":
    default:
      return { installLabel: __("Install", "jkd-toolkit"), selectable: true };
  }
}
function entryCategories(entry) {
  return (entry.category ?? "").split(",").map((c) => c.trim()).filter(Boolean);
}
function FilterBar({
  categories,
  active,
  onSelect
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap items-center gap-2", children: categories.map((cat) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
    Button,
    {
      variant: active === cat.id ? "primary" : "secondary",
      size: "sm",
      onClick: () => onSelect(cat.id),
      children: [
        cat.label,
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "opacity-60", children: [
          "(",
          cat.count,
          ")"
        ] })
      ]
    },
    cat.id
  )) });
}
function CatalogGallery({ type, title, subtitle, emptyMessage }) {
  const { data, isLoading, isError, error } = useDemoCatalog();
  const entries = reactExports.useMemo(() => (data == null ? void 0 : data[type]) ?? [], [data, type]);
  const kbUrl = useAppStore((s) => s.knowledgeBase).demo_import;
  const queryClient = useQueryClient();
  const hasHubLayer = useAppStore((s) => s.availableModules.demo_import_hub === true);
  const refresh = useMutation({
    mutationFn: () => apiFetch("demo/refresh", { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["demo-catalog"] });
      jkdToast({ type: "success", message: __("Demo catalogue refreshed.", "jkd-toolkit") });
    },
    // Show what the server actually said - a throttle ("you just refreshed") and
    // an unreachable Hub are different problems, and the generic sentence sent
    // the customer to click the same button again in both cases.
    onError: (err) => jkdToast({
      type: "error",
      message: err instanceof Error && err.message ? err.message : __("Could not refresh the demo catalogue. Please try again.", "jkd-toolkit")
    })
  });
  const [activeCategory, setActiveCategory] = reactExports.useState(ALL);
  const [modalEntry, setModalEntry] = reactExports.useState(null);
  const { job, isRunning } = useRunningImport();
  const [watching, setWatching] = reactExports.useState(false);
  const { installLabel, selectable } = typeConfig(type);
  const categories = reactExports.useMemo(() => {
    const counts = /* @__PURE__ */ new Map();
    for (const e of entries) {
      for (const c of entryCategories(e)) counts.set(c, (counts.get(c) ?? 0) + 1);
    }
    const list = [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([label, count]) => ({ id: label, label, count }));
    return [{ id: ALL, label: __("All", "jkd-toolkit"), count: entries.length }, ...list];
  }, [entries]);
  const lockedCount = reactExports.useMemo(() => entries.filter((e) => e.locked).length, [entries]);
  const visible = reactExports.useMemo(() => {
    const filtered = activeCategory === ALL ? entries : entries.filter((e) => entryCategories(e).includes(activeCategory));
    const rank = (e) => !isComingSoon(e) ? 0 : e.thumbnail ? 1 : 2;
    return [...filtered].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  }, [entries, activeCategory]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "@container/page space-y-6", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      PageHeader,
      {
        title,
        description: subtitle,
        hint: kbUrl ? { url: kbUrl } : void 0,
        actions: hasHubLayer ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
          Button,
          {
            variant: "primary",
            size: "sm",
            onClick: () => refresh.mutate(),
            disabled: refresh.isPending,
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { size: 15, "aria-hidden": true, className: cn(refresh.isPending && "animate-spin") }),
              __("Refresh", "jkd-toolkit")
            ]
          }
        ) : void 0
      }
    ),
    isRunning && /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { variant: "warning", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "animate-spin" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(AlertTitle, { children: __("Import in progress", "jkd-toolkit") }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(AlertDescription, { className: "flex flex-wrap items-center gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: __("Wait for it to finish before starting another one.", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "link", size: "sm", className: "h-auto p-0 font-medium text-current underline underline-offset-2 hover:decoration-2", onClick: () => setWatching(true), children: __("Show progress", "jkd-toolkit") })
      ] })
    ] }),
    lockedCount > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(EnvatoLimitNotice, { title: __("Some designs are not included with an Envato license", "jkd-toolkit"), children: __(
      "Your Envato license covers the designs that shipped with the version on the marketplace. Anything published since needs a license bought directly from us.",
      "jkd-toolkit"
    ) }),
    isLoading && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-1 gap-x-5 gap-y-7 @md/page:grid-cols-2 @2xl/page:grid-cols-3 @4xl/page:grid-cols-4", children: [0, 1, 2, 3].map((i) => /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "aspect-[16/10] rounded-lg" }, i)) }),
    isError && /* @__PURE__ */ jsxRuntimeExports.jsx(
      ErrorState,
      {
        message: error instanceof Error ? error.message : __("Failed to load the catalogue.", "jkd-toolkit")
      }
    ),
    !isLoading && !isError && entries.length === 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(EmptyState, { description: emptyMessage }),
    !isLoading && !isError && entries.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      categories.length > 1 && /* @__PURE__ */ jsxRuntimeExports.jsx(
        FilterBar,
        {
          categories,
          active: activeCategory,
          onSelect: setActiveCategory
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-1 gap-x-5 gap-y-7 @md/page:grid-cols-2 @2xl/page:grid-cols-3 @4xl/page:grid-cols-4", children: visible.map((entry) => /* @__PURE__ */ jsxRuntimeExports.jsx(
        DemoCard,
        {
          entry,
          installLabel,
          onInstall: setModalEntry
        },
        entry.slug
      )) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(RunningImportModal, { job, open: watching && isRunning, onClose: () => setWatching(false) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      DemoImportModal,
      {
        entry: modalEntry,
        type,
        selectable,
        onClose: () => setModalEntry(null)
      }
    )
  ] });
}
function UploadZone({
  icon: Icon2,
  onFiles,
  accept,
  multiple = false,
  ariaLabel,
  children,
  className
}) {
  const inputRef = reactExports.useRef(null);
  const [dragActive, setDragActive] = reactExports.useState(false);
  const browse = () => {
    var _a;
    return (_a = inputRef.current) == null ? void 0 : _a.click();
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      role: "button",
      tabIndex: 0,
      "aria-label": ariaLabel,
      onDragOver: (e) => {
        e.preventDefault();
        setDragActive(true);
      },
      onDragLeave: () => setDragActive(false),
      onDrop: (e) => {
        e.preventDefault();
        setDragActive(false);
        onFiles(e.dataTransfer.files);
      },
      onClick: browse,
      onKeyDown: (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          browse();
        }
      },
      className: cn(
        "flex min-h-[160px] flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-8 text-center transition-colors cursor-pointer",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
        dragActive ? "border-foreground/40 bg-muted" : "border-border hover:border-foreground/30 hover:bg-muted/50",
        className
      ),
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "input",
          {
            ref: inputRef,
            type: "file",
            accept,
            multiple,
            className: "hidden",
            onChange: (e) => {
              onFiles(e.target.files);
              e.target.value = "";
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon2, { size: 32, className: "text-muted-foreground opacity-50", "aria-hidden": true }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm text-muted-foreground", children })
      ]
    }
  );
}
function Tabs({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    Root2,
    {
      "data-slot": "tabs",
      className: cn("flex flex-col gap-4", className),
      ...props
    }
  );
}
function TabsList({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    List,
    {
      "data-slot": "tabs-list",
      className: cn(
        "inline-flex items-center gap-1 border-b border-border",
        className
      ),
      ...props
    }
  );
}
function TabsTrigger({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    Trigger$1,
    {
      "data-slot": "tabs-trigger",
      className: cn(
        "relative inline-flex items-center justify-center gap-2 whitespace-nowrap px-4 py-2.5 text-sm font-medium text-muted-foreground",
        "transition-colors hover:text-foreground",
        // The keyboard focus ring belongs HERE, on the control, not on the panel
        // below. `focus-visible` is what makes it safe: the ring that used to
        // hang around after a click or Escape came from plain `:focus`, which
        // fires for the mouse too.
        "outline-none focus-visible:ring-2 focus-visible:ring-ring/40 rounded-t-md",
        "disabled:pointer-events-none disabled:opacity-50",
        "data-[state=active]:text-brand",
        "after:absolute after:left-0 after:right-0 after:bottom-[-1px] after:h-[2px] after:bg-transparent",
        "data-[state=active]:after:bg-brand",
        className
      ),
      ...props
    }
  );
}
function TabsContent({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    Content$1,
    {
      "data-slot": "tabs-content",
      className: cn("outline-none", className),
      ...props
    }
  );
}
function useTabParam(defaultTab, param = "tab") {
  const [searchParams, setSearchParams] = useSearchParams();
  const value = searchParams.get(param) ?? defaultTab;
  const setValue = (next) => {
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        params.set(param, next);
        return params;
      },
      { replace: true }
    );
  };
  return [value, setValue];
}
function useActivePillRect(rootRef) {
  const [rect, setRect] = reactExports.useState({
    x: 0,
    w: 0,
    visible: false
  });
  reactExports.useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const measure = () => {
      const active = root.querySelector('[data-state="on"]');
      if (!active) {
        setRect((prev) => prev.visible ? { ...prev, visible: false } : prev);
        return;
      }
      const rootRect = root.getBoundingClientRect();
      const activeRect = active.getBoundingClientRect();
      setRect({
        x: activeRect.left - rootRect.left - root.clientLeft,
        w: activeRect.width,
        visible: true
      });
    };
    measure();
    const mutationObserver = new MutationObserver(measure);
    mutationObserver.observe(root, {
      attributes: true,
      attributeFilter: ["data-state"],
      subtree: true
    });
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(root);
    root.querySelectorAll("[data-slot='toggle-group-item']").forEach((el) => {
      resizeObserver.observe(el);
    });
    return () => {
      mutationObserver.disconnect();
      resizeObserver.disconnect();
    };
  }, [rootRef]);
  return rect;
}
function ToggleGroup({
  className,
  children,
  ...props
}) {
  const rootRef = reactExports.useRef(null);
  const pill = useActivePillRect(rootRef);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    Root2$1,
    {
      ref: rootRef,
      "data-slot": "toggle-group",
      className: cn(
        "jkd-slab relative inline-flex items-center gap-px rounded-lg bg-background p-[3px]",
        className
      ),
      ...props,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "span",
          {
            "aria-hidden": true,
            "data-slot": "toggle-group-pill",
            className: cn(
              "jkd-slab [--slab-depth:1px] pointer-events-none absolute inset-y-[3px] left-0 rounded-lg bg-white",
              "transition-[transform,width,opacity] duration-200 ease-out",
              // Initial mount: keep the pill invisible until we've measured the
              // active item, otherwise the first paint shows a flash at x=0/w=0.
              pill.visible ? "opacity-100" : "opacity-0"
            ),
            style: {
              transform: `translateX(${pill.x}px)`,
              width: pill.w
            }
          }
        ),
        children
      ]
    }
  );
}
function ToggleGroupItem({
  className,
  children,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    Item2,
    {
      "data-slot": "toggle-group-item",
      className: cn(
        // `relative` keeps the item above the sliding pill (which is
        // absolutely positioned at the root level).
        "relative z-10 inline-flex items-center justify-center rounded-lg px-3 py-1.5",
        "text-sm font-medium text-gray-600 transition-colors",
        "hover:text-gray-900",
        "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-ring",
        // Text colour only - the white background lives on the sliding pill,
        // NOT here. Painting bg-white here would compete with the animation.
        "data-[state=on]:text-gray-900",
        "disabled:pointer-events-none disabled:opacity-50",
        className
      ),
      ...props,
      children
    }
  );
}
function Select({
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Root2$2, { "data-slot": "select", ...props });
}
function SelectValue({
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Value, { "data-slot": "select-value", ...props });
}
function SelectTrigger({
  className,
  size = "default",
  children,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    Trigger$2,
    {
      "data-slot": "select-trigger",
      "data-size": size,
      className: cn(
        // A Radix trigger is a <button>, not a native <select>, so it needs the
        // slab class - the reset.css native-control block never sees it.
        "jkd-slab jkd-slab-lift flex w-full items-center justify-between gap-1.5 rounded-lg bg-transparent px-3 text-sm whitespace-nowrap outline-none select-none focus-visible:[--slab-edge:var(--edge-focus)] data-[state=open]:[--slab-edge:var(--edge-focus)] disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:[--slab-edge:var(--edge-danger)] data-placeholder:text-muted-foreground h-[35px] *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      ),
      ...props,
      children: [
        children,
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { className: "pointer-events-none size-4 text-muted-foreground" }) })
      ]
    }
  );
}
function SelectContent({
  className,
  children,
  position = "item-aligned",
  align = "center",
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Portal$1, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
    Content2,
    {
      "data-slot": "select-content",
      "data-align-trigger": position === "item-aligned",
      className: cn("relative z-50 max-h-(--radix-select-content-available-height) min-w-36 origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-lg bg-popover text-popover-foreground jkd-slab [--slab-depth:3px] duration-100 data-[align-trigger=true]:animate-none data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95", position === "popper" && "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1", className),
      position,
      align,
      ...props,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(SelectScrollUpButton, {}),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Viewport,
          {
            "data-position": position,
            className: cn(
              "data-[position=popper]:h-(--radix-select-trigger-height) data-[position=popper]:w-full data-[position=popper]:min-w-(--radix-select-trigger-width)",
              position === "popper" && ""
            ),
            children
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(SelectScrollDownButton, {})
      ]
    }
  ) });
}
function SelectItem({
  className,
  children,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    Item,
    {
      "data-slot": "select-item",
      className: cn(
        "relative flex w-full cursor-default items-center gap-1.5 rounded-lg py-1 pr-8 pl-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2",
        className
      ),
      ...props,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "pointer-events-none absolute right-2 flex size-4 items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ItemIndicator, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "pointer-events-none" }) }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(ItemText, { children })
      ]
    }
  );
}
function SelectScrollUpButton({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    ScrollUpButton,
    {
      "data-slot": "select-scroll-up-button",
      className: cn(
        "z-10 flex cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4",
        className
      ),
      ...props,
      children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        ChevronUp,
        {}
      )
    }
  );
}
function SelectScrollDownButton({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    ScrollDownButton,
    {
      "data-slot": "select-scroll-down-button",
      className: cn(
        "z-10 flex cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4",
        className
      ),
      ...props,
      children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        ChevronDown,
        {}
      )
    }
  );
}
function downloadPack(result) {
  const blob = new Blob([result.json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = result.filename;
  link.click();
  URL.revokeObjectURL(url);
}
function useDemoExport() {
  const contentQuery = useQuery({
    queryKey: ["demo-export-content"],
    queryFn: () => apiFetchData(
      "demo/export/content",
      void 0,
      __("Could not load exportable content.", "jkd-toolkit")
    )
  });
  const buildMutation = useMutation({
    mutationFn: (req) => apiFetchData(
      "demo/export/build",
      { method: "POST", body: JSON.stringify(req) },
      __("Export failed.", "jkd-toolkit")
    ),
    onSuccess: downloadPack
  });
  return { contentQuery, buildMutation };
}
const PACK_TYPE_VALUES = ["demo", "page"];
function packTypeLabel(value) {
  switch (value) {
    case "demo":
      return __("Demo (full site)", "jkd-toolkit");
    case "page":
      return __("Page", "jkd-toolkit");
    default:
      return value;
  }
}
function TypeGroup({
  group,
  selected,
  onToggleItem,
  onToggleAll,
  singleSelect = false
}) {
  const [open, setOpen] = reactExports.useState(true);
  const ids = group.items.map((i) => i.id);
  const selectedCount = ids.filter((id) => selected.has(id)).length;
  const allSelected = selectedCount === ids.length && ids.length > 0;
  const someSelected = selectedCount > 0 && !allSelected;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "jkd-slab rounded-lg bg-white", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 px-3 py-2.5", children: [
      !singleSelect && /* @__PURE__ */ jsxRuntimeExports.jsx(
        Checkbox,
        {
          checked: allSelected ? true : someSelected ? "indeterminate" : false,
          onCheckedChange: (c) => onToggleAll(ids, c === true),
          "aria-label": sprintf(
            /* translators: %s: post type label */
            __("Select all %s", "jkd-toolkit"),
            group.label
          )
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => setOpen((o) => !o),
          "aria-expanded": open,
          className: "flex flex-1 items-center gap-2 text-left",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              ChevronRight,
              {
                size: 15,
                className: cn(
                  "shrink-0 text-muted-foreground transition-transform duration-200",
                  open && "rotate-90"
                ),
                "aria-hidden": true
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-medium text-foreground", children: group.label }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: selectedCount > 0 ? sprintf(
              /* translators: 1: selected count, 2: total count */
              __("%1$d / %2$d", "jkd-toolkit"),
              selectedCount,
              ids.length
            ) : sprintf(
              _n("%d item", "%d items", ids.length, "jkd-toolkit"),
              ids.length
            ) })
          ]
        }
      )
    ] }),
    open && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "max-h-56 space-y-px overflow-y-auto border-t border-border px-3 py-1.5", children: group.items.map((item) => {
      const isSelected = selected.has(item.id);
      return /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "label",
        {
          className: "flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1 hover:bg-muted/60",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Checkbox, { checked: isSelected, onCheckedChange: () => onToggleItem(item.id) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "span",
              {
                className: cn(
                  "truncate text-sm",
                  isSelected ? "font-medium text-foreground" : "text-foreground/70"
                ),
                children: item.title
              }
            )
          ]
        },
        item.id
      );
    }) })
  ] });
}
function RequirementsGroup({
  plugins,
  integrations,
  selectedPlugins,
  selectedIntegrations,
  onTogglePlugin,
  onToggleIntegration
}) {
  const [open, setOpen] = reactExports.useState(false);
  const count = selectedPlugins.size + selectedIntegrations.size;
  const total = plugins.length + integrations.length;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "jkd-slab rounded-lg bg-white", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "button",
      {
        type: "button",
        onClick: () => setOpen((o) => !o),
        "aria-expanded": open,
        className: "flex w-full items-center gap-2 px-3 py-2.5 text-left",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            ChevronRight,
            {
              size: 15,
              className: cn(
                "shrink-0 text-muted-foreground transition-transform duration-200",
                open && "rotate-90"
              ),
              "aria-hidden": true
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "flex-1 text-sm font-medium text-foreground", children: __("Required plugins", "jkd-toolkit") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: count > 0 ? sprintf(
            /* translators: 1: selected, 2: total */
            __("%1$d / %2$d", "jkd-toolkit"),
            count,
            total
          ) : sprintf(_n("%d available", "%d available", total, "jkd-toolkit"), total) })
        ]
      }
    ),
    open && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-h-56 space-y-2 overflow-y-auto border-t border-border px-3 py-2", children: [
      plugins.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-px", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "px-2 pt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground", children: __("Plugins", "jkd-toolkit") }),
        plugins.map((p) => {
          const isSelected = selectedPlugins.has(p.slug);
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "label",
            {
              className: "flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1 hover:bg-muted/60",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Checkbox, { checked: isSelected, onCheckedChange: () => onTogglePlugin(p.slug) }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: cn("min-w-0 flex-1 truncate text-sm", isSelected ? "font-medium text-foreground" : "text-foreground/70"), children: p.name }),
                p.source === "external" && /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "secondary", size: "sm", className: "shrink-0", children: __("Manual install", "jkd-toolkit") })
              ]
            },
            p.slug
          );
        })
      ] }),
      integrations.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-px", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "px-2 pt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground", children: __("Integrations", "jkd-toolkit") }),
        integrations.map((i) => {
          const isSelected = selectedIntegrations.has(i.slug);
          return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1 hover:bg-muted/60", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Checkbox, { checked: isSelected, onCheckedChange: () => onToggleIntegration(i.slug) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: cn("truncate text-sm", isSelected ? "font-medium text-foreground" : "text-foreground/70"), children: i.name })
            ] }),
            i.requires.map((dep) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "flex items-center gap-2.5 py-0.5 pl-[34px] pr-2 text-xs text-muted-foreground",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(CornerDownRight, { size: 12, className: "shrink-0 opacity-60", "aria-hidden": true }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "min-w-0 flex-1 truncate", children: dep.name }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "shrink-0", children: __("Required", "jkd-toolkit") })
                ]
              },
              dep.slug
            ))
          ] }, i.slug);
        })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "px-2 pb-1 text-xs text-muted-foreground", children: __("Only plugins from WordPress.org can be required. Custom plugins are not listed. Integrations are the ones set up for your theme.", "jkd-toolkit") })
    ] })
  ] });
}
function ExportBuilder() {
  const { contentQuery, buildMutation } = useDemoExport();
  const [packType, setPackType] = reactExports.useState("demo");
  const [selected, setSelected] = reactExports.useState(/* @__PURE__ */ new Set());
  const [media, setMedia] = reactExports.useState("all");
  const [includeSettings, setIncludeSettings] = reactExports.useState(false);
  const [includeWidgets, setIncludeWidgets] = reactExports.useState(false);
  const [includeThemeOptions, setIncludeThemeOptions] = reactExports.useState(false);
  const [includeCustomizer, setIncludeCustomizer] = reactExports.useState(false);
  const [includeMenus, setIncludeMenus] = reactExports.useState(false);
  const [includeTemplates, setIncludeTemplates] = reactExports.useState(false);
  const [includeFonts, setIncludeFonts] = reactExports.useState(false);
  const [reqPlugins, setReqPlugins] = reactExports.useState(/* @__PURE__ */ new Set());
  const [reqIntegrations, setReqIntegrations] = reactExports.useState(/* @__PURE__ */ new Set());
  const data = contentQuery.data;
  const singleSelect = packType === "page";
  const handlePackTypeChange = (value) => {
    setPackType(value);
    setSelected(/* @__PURE__ */ new Set());
    if (value === "page") {
      setIncludeSettings(false);
      setIncludeWidgets(false);
      setIncludeThemeOptions(false);
      setIncludeCustomizer(false);
      setIncludeMenus(false);
      setIncludeTemplates(false);
      setIncludeFonts(false);
      setReqPlugins(/* @__PURE__ */ new Set());
      setReqIntegrations(/* @__PURE__ */ new Set());
      if (media === "all") setMedia("used");
    }
  };
  const visibleTypes = reactExports.useMemo(() => {
    const types = (data == null ? void 0 : data.types) ?? [];
    return singleSelect ? types.filter((g) => g.type === "page") : types;
  }, [data, singleSelect]);
  const toggleItem = (id) => setSelected((prev) => {
    if (singleSelect) {
      return prev.has(id) ? /* @__PURE__ */ new Set() : /* @__PURE__ */ new Set([id]);
    }
    const next = new Set(prev);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });
  const toggleAll = (ids, select) => setSelected((prev) => {
    const next = new Set(prev);
    ids.forEach((id) => select ? next.add(id) : next.delete(id));
    return next;
  });
  const toggleReqPlugin = (slug) => setReqPlugins((prev) => {
    const next = new Set(prev);
    if (next.has(slug)) next.delete(slug);
    else next.add(slug);
    return next;
  });
  const toggleReqIntegration = (slug) => setReqIntegrations((prev) => {
    const next = new Set(prev);
    if (next.has(slug)) next.delete(slug);
    else next.add(slug);
    return next;
  });
  const totalItems = reactExports.useMemo(
    () => ((data == null ? void 0 : data.types) ?? []).reduce((n, g) => n + g.items.length, 0),
    [data]
  );
  const onBuild = () => {
    buildMutation.mutate(
      {
        type: packType,
        post_ids: [...selected],
        media,
        settings: includeSettings,
        widgets: includeWidgets,
        theme_options: includeThemeOptions,
        customizer: includeCustomizer,
        menus: includeMenus,
        templates: includeTemplates,
        fonts: includeFonts,
        required_plugins: [...reqPlugins],
        required_integrations: [...reqIntegrations]
      },
      {
        onSuccess: (result) => {
          jkdToast({
            type: "success",
            message: sprintf(
              /* translators: 1: post count, 2: media count */
              __("Pack built: %1$d items, %2$d media files.", "jkd-toolkit"),
              result.counts.posts,
              result.counts.media
            )
          });
          if (result.dropped.length > 0) {
            jkdToast({
              type: "warning",
              title: __("Some plugins were left out of the pack", "jkd-toolkit"),
              message: result.dropped.map(slugToLabel).join(", ")
            });
          }
        },
        onError: (err) => jkdToast({
          type: "error",
          message: err instanceof Error ? err.message : __("Export failed.", "jkd-toolkit")
        })
      }
    );
  };
  if (contentQuery.isLoading) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-w-card-action space-y-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-12 rounded-lg" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-40 rounded-lg" })
    ] });
  }
  if (contentQuery.isError) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "max-w-card-action", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
      ErrorState,
      {
        message: contentQuery.error instanceof Error ? contentQuery.error.message : __("Could not load exportable content.", "jkd-toolkit"),
        onRetry: () => contentQuery.refetch()
      }
    ) });
  }
  if (!data || totalItems === 0) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      EmptyState,
      {
        description: __("This site has no content to export yet.", "jkd-toolkit")
      }
    );
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "max-w-card-action", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { size: 20 }),
        __("Export builder", "jkd-toolkit")
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: __("Pick what to include, then build a portable pack. Your content is copied exactly as it is.", "jkd-toolkit") })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "space-y-5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { variant: "warning", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Info, { className: "size-4", "aria-hidden": true }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(AlertDescription, { children: [
          __("This builder makes new demo packs. To move your settings between sites, use the", "jkd-toolkit"),
          " ",
          /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/tools", className: "font-medium underline underline-offset-2", children: __("Tools tab on the dashboard.", "jkd-toolkit") })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: __("Pack type", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(Select, { value: packType, onValueChange: handlePackTypeChange, children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(SelectTrigger, { className: "w-full", children: /* @__PURE__ */ jsxRuntimeExports.jsx(SelectValue, {}) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(SelectContent, { children: PACK_TYPE_VALUES.map((value) => /* @__PURE__ */ jsxRuntimeExports.jsx(SelectItem, { value, children: packTypeLabel(value) }, value)) })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: singleSelect ? __("Page", "jkd-toolkit") : __("Content", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2", children: visibleTypes.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "rounded-lg border border-dashed border-muted-foreground/25 px-3 py-4 text-sm text-muted-foreground", children: __("This site has no pages to export yet.", "jkd-toolkit") }) : visibleTypes.map((group) => /* @__PURE__ */ jsxRuntimeExports.jsx(
          TypeGroup,
          {
            group,
            selected,
            onToggleItem: toggleItem,
            onToggleAll: toggleAll,
            singleSelect
          },
          group.type
        )) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Separator, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: __("Media", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          ToggleGroup,
          {
            type: "single",
            value: media,
            onValueChange: (v) => v && setMedia(v),
            className: "justify-start",
            children: [
              !singleSelect && /* @__PURE__ */ jsxRuntimeExports.jsxs(ToggleGroupItem, { value: "all", className: "gap-1.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Images, { size: 14, "aria-hidden": true }),
                __("All media", "jkd-toolkit")
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(ToggleGroupItem, { value: "used", className: "gap-1.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { size: 14, "aria-hidden": true }),
                __("Only used", "jkd-toolkit")
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(ToggleGroupItem, { value: "none", className: "gap-1.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Ban, { size: 14, "aria-hidden": true }),
                __("None", "jkd-toolkit")
              ] })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground", children: media === "used" ? __("Only the media used by the content you picked.", "jkd-toolkit") : media === "all" ? sprintf(
          /* translators: %d: total media count */
          _n("Includes all %d media file in your library.", "Includes all %d media files in your library.", data.media_total, "jkd-toolkit"),
          data.media_total
        ) : __("No media is included in the pack.", "jkd-toolkit") })
      ] }),
      !singleSelect && data.has_settings && /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex cursor-pointer items-start gap-2.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Checkbox,
          {
            checked: includeSettings,
            onCheckedChange: (c) => setIncludeSettings(c === true),
            className: "mt-0.5"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "space-y-0.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-sm font-medium text-foreground", children: __("Include content site settings", "jkd-toolkit") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-xs text-muted-foreground", children: __("Reading / front-page settings only. Site identity, URLs, and permalinks are never exported.", "jkd-toolkit") })
        ] })
      ] }),
      !singleSelect && (data.has_widgets || data.has_theme_options || data.has_customizer || data.has_fonts || data.has_menus || data.has_templates) && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: __("Site data", "jkd-toolkit") }),
        data.has_widgets && /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex cursor-pointer items-start gap-2.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Checkbox,
            {
              checked: includeWidgets,
              onCheckedChange: (c) => setIncludeWidgets(c === true),
              className: "mt-0.5"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "space-y-0.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-sm font-medium text-foreground", children: __("Widget Areas", "jkd-toolkit") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-xs text-muted-foreground", children: sprintf(
              _n("%d block-widget area and its widgets.", "%d block-widget areas and their widgets.", data.widget_count, "jkd-toolkit"),
              data.widget_count
            ) })
          ] })
        ] }),
        data.has_theme_options && /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex cursor-pointer items-start gap-2.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Checkbox,
            {
              checked: includeThemeOptions,
              onCheckedChange: (c) => setIncludeThemeOptions(c === true),
              className: "mt-0.5"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "space-y-0.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-sm font-medium text-foreground", children: __("Theme Options", "jkd-toolkit") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-xs text-muted-foreground", children: __("The theme's functional options (separate from the Customizer).", "jkd-toolkit") })
          ] })
        ] }),
        data.has_fonts && /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex cursor-pointer items-start gap-2.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Checkbox,
            {
              checked: includeFonts,
              onCheckedChange: (c) => setIncludeFonts(c === true),
              className: "mt-0.5"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "space-y-0.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-sm font-medium text-foreground", children: __("Whole font library", "jkd-toolkit") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-xs text-muted-foreground", children: __(
              "Fonts picked in the settings are always included. Tick this to add every other font in the library too.",
              "jkd-toolkit"
            ) })
          ] })
        ] }),
        data.has_customizer && /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex cursor-pointer items-start gap-2.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Checkbox,
            {
              checked: includeCustomizer,
              onCheckedChange: (c) => setIncludeCustomizer(c === true),
              className: "mt-0.5"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "space-y-0.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-sm font-medium text-foreground", children: __("Customizer Settings", "jkd-toolkit") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-xs text-muted-foreground", children: __(
              "Colors, typography and other Customizer styles, plus the logo and menu locations.",
              "jkd-toolkit"
            ) })
          ] })
        ] }),
        data.has_menus && /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex cursor-pointer items-start gap-2.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Checkbox,
            {
              checked: includeMenus,
              onCheckedChange: (c) => setIncludeMenus(c === true),
              className: "mt-0.5"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "space-y-0.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-sm font-medium text-foreground", children: __("Navigation Menus", "jkd-toolkit") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-xs text-muted-foreground", children: sprintf(
              /* translators: %d: number of navigation menus. */
              _n(
                "%d menu and every item in it. Links to imported pages follow them.",
                "%d menus and every item in them. Links to imported pages follow them.",
                data.menu_count,
                "jkd-toolkit"
              ),
              data.menu_count
            ) })
          ] })
        ] }),
        data.has_templates && /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex cursor-pointer items-start gap-2.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Checkbox,
            {
              checked: includeTemplates,
              onCheckedChange: (c) => setIncludeTemplates(c === true),
              className: "mt-0.5"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "space-y-0.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-sm font-medium text-foreground", children: __("Site Templates & Styles", "jkd-toolkit") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-xs text-muted-foreground", children: sprintf(
              /* translators: %d: number of templates, template parts, patterns and style records. */
              _n(
                "%d template, template part, synced pattern or Styles record.",
                "%d templates, template parts, synced patterns and Styles records.",
                data.template_count,
                "jkd-toolkit"
              ),
              data.template_count
            ) })
          ] })
        ] })
      ] }),
      !singleSelect && (data.plugins.length > 0 || data.integrations.length > 0) && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: __("Requirements", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          RequirementsGroup,
          {
            plugins: data.plugins,
            integrations: data.integrations,
            selectedPlugins: reqPlugins,
            selectedIntegrations: reqIntegrations,
            onTogglePlugin: toggleReqPlugin,
            onToggleIntegration: toggleReqIntegration
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        Button,
        {
          variant: "primary",
          className: "w-full",
          onClick: onBuild,
          disabled: selected.size === 0 && !includeWidgets && !includeThemeOptions && !includeCustomizer && !includeFonts || buildMutation.isPending,
          children: [
            buildMutation.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 16, className: "animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { size: 16 }),
            __("Build & download", "jkd-toolkit")
          ]
        }
      )
    ] })
  ] });
}
const VALID_TYPES = ["demo", "page"];
function ImportTab() {
  const [result, setResult] = reactExports.useState({ state: "idle" });
  const handleFile = async (file) => {
    if (!file) return;
    let text;
    try {
      text = await file.text();
    } catch {
      setResult({ state: "invalid", reason: __("Could not read the file.", "jkd-toolkit") });
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      setResult({ state: "invalid", reason: __("Not a valid JSON file.", "jkd-toolkit") });
      return;
    }
    const type = parsed == null ? void 0 : parsed.type;
    if (typeof type === "string" && VALID_TYPES.includes(type)) {
      setResult({ state: "valid", type });
    } else {
      setResult({
        state: "invalid",
        reason: __("This file isn't a demo or page export.", "jkd-toolkit")
      });
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "max-w-card-action", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Upload, { size: 20 }),
        __("Import a file", "jkd-toolkit")
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: __("Upload an import file you exported from another site. We check it and skip anything we can't read.", "jkd-toolkit") })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "space-y-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        UploadZone,
        {
          icon: CloudUpload,
          accept: ".json",
          ariaLabel: __("Upload a toolkit import file - drop a JSON file here or press Enter to browse.", "jkd-toolkit"),
          onFiles: (files) => handleFile((files == null ? void 0 : files[0]) ?? void 0),
          children: [
            __("Drop a .json import file here,", "jkd-toolkit"),
            /* @__PURE__ */ jsxRuntimeExports.jsx("br", {}),
            __("or", "jkd-toolkit"),
            " ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-foreground underline underline-offset-2", children: __("click to browse", "jkd-toolkit") })
          ]
        }
      ),
      result.state === "valid" && /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "flex items-center gap-1.5 text-sm text-emerald-700", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 16, "aria-hidden": true }),
        __("Valid file. Detected type:", "jkd-toolkit"),
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono", children: result.type })
      ] }),
      result.state === "invalid" && /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "flex items-center gap-1.5 text-sm text-destructive", role: "alert", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { size: 16, "aria-hidden": true }),
        result.reason
      ] })
    ] })
  ] });
}
const TOOLS_TABS = ["import", "export"];
function DemoTools() {
  const [tab, setTab] = useTabParam("import");
  const activeTab = TOOLS_TABS.includes(tab) ? tab : "import";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "@container/page space-y-6", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      PageHeader,
      {
        title: __("Tools", "jkd-toolkit"),
        description: __("Import a file directly, or build an export pack from this site.", "jkd-toolkit")
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Tabs, { value: activeTab, onValueChange: setTab, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(TabsList, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(TabsTrigger, { value: "import", children: __("Import", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(TabsTrigger, { value: "export", children: __("Export", "jkd-toolkit") })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(TabsContent, { value: "import", className: "space-y-6", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ImportTab, {}) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(TabsContent, { value: "export", className: "space-y-6", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ExportBuilder, {}) })
    ] })
  ] });
}
function useDemoSettings() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["demo-settings"],
    queryFn: () => apiFetch("demo/settings").then((r) => r.data)
  });
  const saveMutation = useMutation({
    mutationFn: (settings) => apiFetch("demo/settings", {
      method: "POST",
      body: JSON.stringify(settings)
    }).then((r) => r.data),
    onSuccess: (data) => {
      queryClient.setQueryData(["demo-settings"], data);
    }
  });
  return { query, saveMutation };
}
function SettingRow({
  htmlFor,
  label,
  description,
  children
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 gap-4 border-t border-border py-5 first:border-t-0 first:pt-0 sm:grid-cols-2 sm:gap-12", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor, className: "block leading-snug", children: label }),
      description && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1.5 text-sm leading-relaxed text-muted-foreground", children: description })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { children })
  ] });
}
function DemoSettings() {
  const { query, saveMutation } = useDemoSettings();
  const queryClient = useQueryClient();
  const catalog = useDemoCatalog();
  const [form, setForm] = reactExports.useState({ php_time_limit: 0, batch_size: 20 });
  const [saveSuccess, setSaveSuccess] = reactExports.useState(false);
  const hasHubDemos = Object.values(catalog.data ?? {}).some(
    (list) => list.some((e) => e.requires_download)
  );
  const refreshStock = useMutation({
    mutationFn: () => apiFetch("demo/refresh", { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["demo-catalog"] });
      jkdToast({ type: "success", message: __("Demo stock refreshed.", "jkd-toolkit") });
    },
    onError: (e) => jkdToast({
      type: "error",
      message: e instanceof Error ? e.message : __("Could not refresh demos.", "jkd-toolkit")
    })
  });
  reactExports.useEffect(() => {
    if (query.data) {
      setForm(query.data);
    }
  }, [query.data]);
  const isUnchanged = query.data ? form.php_time_limit === query.data.php_time_limit && form.batch_size === query.data.batch_size : true;
  const onSave = () => {
    saveMutation.mutate(form, {
      onSuccess: () => {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3e3);
      },
      onError: () => jkdToast({ type: "error", message: __("Could not save settings.", "jkd-toolkit") })
    });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      PageHeader,
      {
        title: __("Settings", "jkd-toolkit"),
        description: __("Tune how demo content is imported on your server.", "jkd-toolkit"),
        actions: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          hasHubDemos && /* @__PURE__ */ jsxRuntimeExports.jsxs(
            Button,
            {
              type: "button",
              variant: "secondary",
              size: "sm",
              onClick: () => refreshStock.mutate(),
              disabled: refreshStock.isPending,
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { size: 15, "aria-hidden": true, className: cn(refreshStock.isPending && "animate-spin") }),
                __("Refresh demos", "jkd-toolkit")
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Button,
            {
              type: "button",
              variant: "primary",
              size: "sm",
              onClick: onSave,
              disabled: saveMutation.isPending || isUnchanged || query.isLoading,
              children: saveMutation.isPending ? __("Saving...", "jkd-toolkit") : saveSuccess ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 14 }),
                __("Saved", "jkd-toolkit")
              ] }) : __("Save settings", "jkd-toolkit")
            }
          )
        ] })
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "max-w-card-action", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardTitle, { children: __("Import behavior", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: __("Adjust these only if an import struggles to finish on your host.", "jkd-toolkit") })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { children: query.isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-24 rounded-lg" }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingRow,
          {
            htmlFor: "demo-php-time-limit",
            label: __("PHP time limit (seconds)", "jkd-toolkit"),
            description: __("Give each import step more time to run. 0 keeps your server default.", "jkd-toolkit"),
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              Input,
              {
                id: "demo-php-time-limit",
                type: "number",
                min: 0,
                value: form.php_time_limit,
                onChange: (e) => setForm((f) => ({ ...f, php_time_limit: Number(e.target.value) })),
                className: "max-w-[200px]"
              }
            )
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingRow,
          {
            htmlFor: "demo-batch-size",
            label: __("Batch size", "jkd-toolkit"),
            description: __("How many items to import at once. Lower this if your host runs low on memory.", "jkd-toolkit"),
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              Input,
              {
                id: "demo-batch-size",
                type: "number",
                min: 1,
                value: form.batch_size,
                onChange: (e) => setForm((f) => ({ ...f, batch_size: Number(e.target.value) })),
                className: "max-w-[200px]"
              }
            )
          }
        )
      ] }) })
    ] })
  ] });
}
function DemoImportPage() {
  const { section } = useParams();
  const banner = section === "settings" ? null : /* @__PURE__ */ jsxRuntimeExports.jsx(RequirementsAlert, { feature: "demo-import" });
  let content;
  switch (section) {
    case "pages":
      content = /* @__PURE__ */ jsxRuntimeExports.jsx(
        CatalogGallery,
        {
          type: "pages",
          title: __("Pages", "jkd-toolkit"),
          subtitle: __("Import individual pre-built pages into your site.", "jkd-toolkit"),
          emptyMessage: __("No pages are available for this theme yet.", "jkd-toolkit")
        }
      );
      break;
    case "tools":
      content = /* @__PURE__ */ jsxRuntimeExports.jsx(DemoTools, {});
      break;
    case "settings":
      content = /* @__PURE__ */ jsxRuntimeExports.jsx(DemoSettings, {});
      break;
    case "demos":
    default:
      content = /* @__PURE__ */ jsxRuntimeExports.jsx(
        CatalogGallery,
        {
          type: "demos",
          title: __("Demos", "jkd-toolkit"),
          subtitle: __("Import a full demo site - pages, content, media, and settings in one place.", "jkd-toolkit"),
          emptyMessage: __("No demos are available for this theme yet.", "jkd-toolkit")
        }
      );
  }
  if (!banner) return content;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-4", children: [
    banner,
    content
  ] });
}
const DemoImportPage$1 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: DemoImportPage
}, Symbol.toStringTag, { value: "Module" }));
export {
  Checkbox as C,
  Dialog as D,
  Select as S,
  Tabs as T,
  UploadZone as U,
  TabsList as a,
  TabsTrigger as b,
  TabsContent as c,
  DialogTrigger as d,
  DialogContent as e,
  DialogHeader as f,
  DialogTitle as g,
  DialogDescription as h,
  SelectTrigger as i,
  SelectValue as j,
  SelectContent as k,
  SelectItem as l,
  DemoImportPage$1 as m,
  useTabParam as u
};
