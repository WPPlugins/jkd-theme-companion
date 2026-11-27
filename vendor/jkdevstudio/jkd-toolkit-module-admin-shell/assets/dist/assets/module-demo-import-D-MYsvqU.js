import { j as jsxRuntimeExports, r as reactExports, L as Link, u as useParams } from "./vendor-react-B05Tu29I.js";
import { _ as __, s as sprintf, b as _n } from "./host-runtime-Cz65F_L8.js";
import { u as useEnvatoLimit, U as UpgradeButton, a as EnvatoLimitNotice, E as ErrorState, L as Label, T as ToggleGroup, b as ToggleGroupItem, c as useTabParam, d as Tabs, e as TabsList, f as TabsTrigger, g as TabsContent, I as Input, R as RequirementsAlert } from "./module-changelog-3d85E5Qs.js";
import { a as useQuery, b as useQueryClient, u as useMutation } from "./vendor-query-BbOu8xYd.js";
import { d as cn, a as apiFetch, S as Skeleton, B as Button, A as ApiError, T as Tooltip, o as TooltipTrigger, q as TooltipContent, j as jkdToast, u as useAppStore, P as PageHeader, E as EmptyState, b as apiFetchData, C as Card, l as CardHeader, m as CardTitle, n as CardDescription, c as CardContent } from "./module-upgrade-Bw0Che5E.js";
import { q as ChevronDown, aR as Check, bc as ChevronUp, bd as CircleCheck, b2 as ArrowUpRight, C as Crown, aT as Lock, L as LoaderCircle, D as Download, X, aL as Plug, be as CornerDownRight, n as Minus, v as TriangleAlert, a$ as Circle, aG as ExternalLink, p as ChevronRight, a5 as RefreshCw, I as Info, bf as Images, au as Sparkles, bg as Ban, U as Upload, bh as CloudUpload, u as CircleX } from "./vendor-icons-Dx3hJlRj.js";
import { u as Root2, v as Trigger, w as Icon, V as Value, x as Portal, y as Content2, z as Viewport, B as Item, D as ItemIndicator, E as ItemText, F as ScrollUpButton, G as ScrollDownButton, J as Root, K as Trigger$1, M as Content, N as Close, O as Title, Q as Description, U as Portal$1, W as Overlay, X as Checkbox$1, Y as CheckboxIndicator } from "./vendor-radix-WY0W6de4.js";
import { B as Badge, u as useProLock, c as useUrl, d as Progress, A as Alert, a as AlertTitle, b as AlertDescription } from "./module-dashboard-CmCKk8Ox.js";
import { N as NotInLicenseNotice } from "./module-integrations-Hzo-pfYC.js";
import { a as Separator } from "./module-preferences-BYcf65yk.js";
function Select({
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Root2, { "data-slot": "select", ...props });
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
    Trigger,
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
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Portal, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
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
const placeholderImage = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMjAwIiBoZWlnaHQ9Ijc1MCIgdmlld0JveD0iMCAwIDEyMDAgNzUwIiBmaWxsPSJub25lIj4KICA8cmVjdCB3aWR0aD0iMTIwMCIgaGVpZ2h0PSI3NTAiIGZpbGw9IiNGMUYyRjQiLz4KICA8ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSg0MDMgMzQyKSIgZmlsbD0iI0M3Q0FDRSI+CiAgICA8cGF0aCB0cmFuc2Zvcm09InNjYWxlKDEuMjQpIiBkPSJNNTAgMzkuMjkzMUM1MCA0Ni44NjMyIDQzLjkxNjkgNTMgMzYuNDEzIDUzSDBWMEg1MFYzOS4yOTMxWk0xMS40MTMgMjAuNjUxN0gyNy4xNzM5VjMyLjE2NTVIMTEuNDEzVjQxLjQ4NjJIMzEuMTc1OUMzNS4yNjg5IDQxLjQ4NjIgMzguNTg3IDM4LjEzMTQgMzguNTg3IDMzLjk5MzFWMTEuNTEzOEgxMS40MTNWMjAuNjUxN1oiLz4KICA8L2c+CiAgPHRleHQgeD0iNDg5IiB5PSIzNzUiIGRvbWluYW50LWJhc2VsaW5lPSJjZW50cmFsIiBmb250LWZhbWlseT0iR2Vpc3QsIHN5c3RlbS11aSwgLWFwcGxlLXN5c3RlbSwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSI1NiIgZm9udC13ZWlnaHQ9IjUwMCIgbGV0dGVyLXNwYWNpbmc9IjEiIGZpbGw9IiNDN0NBQ0UiPmprZGV2c3R1ZGlvPC90ZXh0Pgo8L3N2Zz4K";
function DemoCard({
  entry,
  installLabel,
  onInstall,
  importing = null
}) {
  var _a;
  const comingSoon = isComingSoon(entry);
  const [previewLoaded, setPreviewLoaded] = reactExports.useState(false);
  const [iconLoaded, setIconLoaded] = reactExports.useState(false);
  const preview = /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    !previewLoaded && /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "absolute inset-0 rounded-none" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "img",
      {
        src: entry.thumbnail || placeholderImage,
        alt: entry.name,
        loading: "lazy",
        onLoad: () => setPreviewLoaded(true),
        onError: (e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = placeholderImage;
        },
        className: `block w-full ${comingSoon ? "aspect-square object-cover" : previewLoaded ? "h-auto" : "aspect-[4/5] object-cover"} ${previewLoaded ? "opacity-100" : "opacity-0"} transition-[scale,opacity] duration-300 ease-out group-hover/thumb:scale-105 motion-reduce:transition-none motion-reduce:group-hover/thumb:scale-100`
      }
    ),
    entry.imported && /* @__PURE__ */ jsxRuntimeExports.jsxs(Badge, { variant: "success", size: "sm", className: "absolute right-2 top-2 gap-1", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 12, "aria-hidden": true }),
      __("Imported", "jkd-toolkit")
    ] })
  ] });
  const frame = "group/thumb relative block shrink-0 self-start overflow-hidden rounded-lg bg-muted @md/card:w-[46%]";
  return /* @__PURE__ */ jsxRuntimeExports.jsx("article", { className: "@container/card jkd-slab rounded-xl bg-card p-3", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-4 @md/card:flex-row", children: [
    entry.preview_url ? /* @__PURE__ */ jsxRuntimeExports.jsx(
      "a",
      {
        href: entry.preview_url,
        target: "_blank",
        rel: "noopener noreferrer",
        className: frame,
        "aria-label": sprintf(__("%s live demo", "jkd-toolkit"), entry.name),
        children: preview
      }
    ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: frame, children: preview }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-w-0 flex-1 flex-col gap-3 py-1 pr-1", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-w-0 items-start gap-2.5", children: [
          entry.icon && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "relative size-6 shrink-0", children: [
            !iconLoaded && /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "absolute inset-0 rounded" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "img",
              {
                src: entry.icon,
                alt: "",
                className: cn("size-6 rounded object-cover transition-opacity", iconLoaded ? "opacity-100" : "opacity-0"),
                loading: "lazy",
                onLoad: () => setIconLoaded(true),
                onError: () => setIconLoaded(true)
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "min-w-0 break-words text-lg font-semibold uppercase tracking-wide text-foreground", children: entry.name }),
          comingSoon && // No file uploaded yet, so it is missing for everyone - a note beside
          // the name, not a dead button.
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "shrink-0 text-sm text-muted-foreground", children: __("(coming soon)", "jkd-toolkit") })
        ] }),
        ((_a = entry.category) == null ? void 0 : _a.trim()) && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-xs font-medium uppercase tracking-wide text-muted-foreground", children: entry.category })
      ] }),
      entry.subtitle && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "line-clamp-5 text-sm leading-normal text-muted-foreground", children: entry.subtitle }),
      !comingSoon && entry.locked && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-auto", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        NotInLicenseNotice,
        {
          reason: __("Envato licenses include the designs that shipped with the theme on Envato. This one comes with a license bought from us.", "jkd-toolkit")
        }
      ) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        CardActions,
        {
          entry,
          installLabel,
          onInstall,
          importing,
          className: !(entry.locked && !comingSoon) ? "mt-auto" : void 0
        }
      )
    ] })
  ] }) });
}
function CardActions({
  entry,
  installLabel,
  onInstall,
  importing = null,
  className
}) {
  const { upgradeUrl } = useEnvatoLimit();
  const marketing = useProLock().reason === "marketing";
  const subscribeUrl = useUrl("subscribe");
  const comingSoon = isComingSoon(entry);
  const installable = entry.installable ?? (Boolean(entry.url) || entry.requires_download === true);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: cn("flex flex-wrap items-center gap-x-1.5 gap-y-2", className), children: [
    comingSoon ? subscribeUrl && /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "link", size: "sm", className: "h-auto gap-1 p-0", asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { href: subscribeUrl, target: "_blank", rel: "noopener noreferrer", children: [
      __("Notify me", "jkd-toolkit"),
      /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowUpRight, { size: 15, "aria-hidden": true })
    ] }) }) : entry.locked ? (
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
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Crown, { size: 15, "aria-hidden": true }),
            __("Upgrade", "jkd-toolkit")
          ]
        }
      ) }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
        Button,
        {
          variant: "dark",
          size: "sm",
          disabled: true,
          title: __("This design is not included with an Envato license.", "jkd-toolkit"),
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 15, "aria-hidden": true }),
            __("Not included", "jkd-toolkit")
          ]
        }
      )
    ) : installable ? (
      // One import at a time: the server refuses a second, so the button
      // says so before anyone clicks.
      /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "primary", size: "sm", disabled: importing !== null, onClick: () => onInstall(entry), children: importing === "this" ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 15, className: "animate-spin", "aria-hidden": true }),
        __("Importing...", "jkd-toolkit")
      ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { size: 15, "aria-hidden": true }),
        installLabel
      ] }) })
    ) : marketing ? (
      // Free site: the way in is the upgrade, not a dead padlock.
      /* @__PURE__ */ jsxRuntimeExports.jsx(UpgradeButton, { label: __("Upgrade", "jkd-toolkit") })
    ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
      Button,
      {
        variant: "dark",
        size: "sm",
        disabled: true,
        title: __("This premium demo needs the Pro plugin and an active license to install.", "jkd-toolkit"),
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 15, "aria-hidden": true }),
          __("Pro", "jkd-toolkit")
        ]
      }
    ),
    entry.preview_url && /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "dark", size: "icon-sm", asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
      "a",
      {
        href: entry.preview_url,
        target: "_blank",
        rel: "noopener noreferrer",
        "aria-label": __("Live preview", "jkd-toolkit"),
        title: __("Live preview", "jkd-toolkit"),
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowUpRight, { "aria-hidden": true })
      }
    ) })
  ] });
}
function PageCard({
  entry,
  installLabel,
  onInstall,
  importing = null
}) {
  const [previewLoaded, setPreviewLoaded] = reactExports.useState(false);
  const preview = /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    !previewLoaded && /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "absolute inset-0 rounded-none" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "img",
      {
        src: entry.thumbnail || placeholderImage,
        alt: entry.name,
        loading: "lazy",
        onLoad: () => setPreviewLoaded(true),
        onError: (e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = placeholderImage;
        },
        className: cn(
          "block w-full transition-[scale,opacity] duration-300 ease-out group-hover/thumb:scale-105 motion-reduce:transition-none motion-reduce:group-hover/thumb:scale-100",
          // The whole screenshot at its own ratio; a fixed box only holds the skeleton.
          previewLoaded ? "h-auto opacity-100" : "aspect-[4/3] object-cover opacity-0"
        )
      }
    ),
    entry.imported && /* @__PURE__ */ jsxRuntimeExports.jsxs(Badge, { variant: "success", size: "sm", className: "absolute right-2 top-2 gap-1", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 12, "aria-hidden": true }),
      __("Imported", "jkd-toolkit")
    ] })
  ] });
  const frame = "group/thumb relative block overflow-hidden rounded-lg bg-muted";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("article", { className: "jkd-slab flex flex-col gap-3 rounded-xl bg-card p-3", children: [
    entry.preview_url ? /* @__PURE__ */ jsxRuntimeExports.jsx(
      "a",
      {
        href: entry.preview_url,
        target: "_blank",
        rel: "noopener noreferrer",
        className: frame,
        "aria-label": sprintf(__("%s live demo", "jkd-toolkit"), entry.name),
        children: preview
      }
    ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: frame, children: preview }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "line-clamp-2 text-sm font-semibold text-foreground", children: entry.name }),
      isComingSoon(entry) && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "shrink-0 text-sm text-muted-foreground", children: __("(coming soon)", "jkd-toolkit") })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(CardActions, { entry, installLabel, onInstall, importing, className: "mt-auto" })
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
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Trigger$1, { "data-slot": "dialog-trigger", ...props });
}
function DialogPortal({
  ...props
}) {
  const container = typeof document !== "undefined" ? document.getElementById("jkd-toolkit-app") ?? void 0 : void 0;
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Portal$1, { "data-slot": "dialog-portal", container, ...props });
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
const STEP_TIMEOUT_MS = 12e4;
const BUSY_WAITS = 100;
function stepErrorMessage(err) {
  if (err instanceof ApiError) {
    if ([502, 503, 504].includes(err.status) || err.kind === "invalid_json" || err.kind === "timeout") {
      return __(
        "The server stopped the import part-way, usually because of a PHP time or memory limit. Anything already imported is kept. Start the import again in a few minutes to continue.",
        "jkd-toolkit"
      );
    }
    if (err.kind === "network") {
      return __(
        "The connection to your site dropped. Anything already imported is kept. Start the import again in a few minutes to continue.",
        "jkd-toolkit"
      );
    }
    return err.message;
  }
  return err instanceof Error && err.message ? err.message : __("Import failed.", "jkd-toolkit");
}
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
  const [issuesMinor, setIssuesMinor] = reactExports.useState(false);
  const [preflight, setPreflight] = reactExports.useState(null);
  const [conflicts, setConflicts] = reactExports.useState([]);
  const [requirements, setRequirements] = reactExports.useState([]);
  const [ranImport, setRanImport] = reactExports.useState(false);
  const reset = reactExports.useCallback(() => {
    setPhase("idle");
    setGroups([]);
    setSite({ name: "", url: "" });
    setPercent(0);
    setStep("");
    setLog("");
    setErrorMessage("");
    setIssueSummary(null);
    setIssuesMinor(false);
    setPreflight(null);
    setConflicts([]);
    setRequirements([]);
    setRanImport(false);
  }, []);
  const analyze = reactExports.useCallback(async (slug, type) => {
    setErrorMessage("");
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
      setErrorMessage(e instanceof Error ? e.message : __("Could not read the pack.", "jkd-toolkit"));
      setPhase("error");
    }
  }, []);
  const runImport = reactExports.useCallback(
    async (slug, type, selection, strategy, fromStep) => {
      var _a, _b;
      const first = fromStep ? Math.max(0, STEP_SEQUENCE.indexOf(fromStep)) : 0;
      setPhase("importing");
      setPercent(0);
      setStep(STEP_SEQUENCE[first]);
      if (first > 0) setRanImport(true);
      setLog(__("Preparing import...", "jkd-toolkit"));
      setErrorMessage("");
      try {
        for (let s = first; s < STEP_SEQUENCE.length; s++) {
          const current = STEP_SEQUENCE[s];
          setStep(current);
          const startPct = s > 0 ? STEP_END_PERCENT[STEP_SEQUENCE[s - 1]] ?? 0 : 0;
          const endPct = STEP_END_PERCENT[current] ?? percent;
          let data;
          let prevDone = -1;
          do {
            const initSelection = strategy ? { ...selection, strategy } : selection;
            const body = JSON.stringify({
              slug,
              type,
              step: current,
              ...current === "init" ? { selection: initSelection } : {}
            });
            let res;
            for (let attempt = 0, waits = 0; ; ) {
              try {
                res = await apiFetch("demo/pack/import", {
                  method: "POST",
                  body,
                  timeout: STEP_TIMEOUT_MS
                });
              } catch (err) {
                if (current === "init" || attempt >= 2) throw err;
                await sleep(3e3 * (attempt + 1));
                attempt++;
                continue;
              }
              if (((_a = res.data) == null ? void 0 : _a.status) === "busy" && waits < BUSY_WAITS) {
                waits++;
                await sleep(3e3);
                continue;
              }
              break;
            }
            data = res.data;
            if (current === "init" && data.status === "running") setRanImport(true);
            if (current === "init") queryClient.invalidateQueries({ queryKey: ["demo-job"] });
            if (data.requirements) setRequirements(data.requirements);
            if (data.status === "cancelled") {
              setPhase("stopped");
              queryClient.invalidateQueries({ queryKey: ["demo-job"] });
              return;
            }
            if (data.status === "failed") {
              const last = (_b = data.errors) == null ? void 0 : _b[data.errors.length - 1];
              const msg = typeof last === "string" ? last : (last == null ? void 0 : last.message) || data.log || __("Import failed.", "jkd-toolkit");
              setErrorMessage(msg);
              setPhase("error");
              queryClient.invalidateQueries({ queryKey: ["demo-job"] });
              return;
            }
            const finished = current === "done" && data.status.startsWith("complete");
            if (data.status !== "running" && !finished) {
              setErrorMessage(
                data.status === "interrupted" ? __("The import was interrupted. Anything already imported is kept. Start the import again to continue, or undo it.", "jkd-toolkit") : data.status === "busy" ? __("The previous step is still running on the server. Wait a few minutes, then start the import again to continue.", "jkd-toolkit") : __("The import stopped unexpectedly. Anything already imported is kept. Start the import again to continue.", "jkd-toolkit")
              );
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
            setIssuesMinor(data.issues_minor === true);
          }
        }
        setPercent(100);
        setPhase("done");
        queryClient.invalidateQueries({ queryKey: ["demo-catalog"] });
        queryClient.invalidateQueries({ queryKey: ["onboarding"] });
      } catch (err) {
        setErrorMessage(stepErrorMessage(err));
        setPhase("error");
        queryClient.invalidateQueries({ queryKey: ["demo-job"] });
      }
    },
    [percent, queryClient]
  );
  const beginImport = reactExports.useCallback(
    async (slug, type, selection) => {
      var _a;
      setErrorMessage("");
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
    [runImport]
  );
  const resumeImport = reactExports.useCallback(
    async (job) => {
      const slug = job.demo_slug ?? "";
      const type = job.demo_type ?? "demos";
      const selection = job.selection ?? {};
      if (job.status === "running" && job.step && job.step !== "init") {
        await runImport(slug, type, selection, void 0, job.step);
        return;
      }
      await runImport(slug, type, selection);
    },
    [runImport]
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
    issuesMinor,
    preflight,
    conflicts,
    // What the requirements step could not set up on its own, so the success
    // screen can tell the user what still needs doing.
    failedRequirements: requirements.filter((r) => r.status === "failed"),
    // An error screen after the run started: offer to undo what it wrote.
    canRollBack: phase === "error" && ranImport,
    analyze,
    continueToSelection,
    beginImport,
    resumeImport,
    resolveConflicts,
    cancelConflicts,
    reset
  };
}
const studioMark = "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20width='64'%20height='64'%20viewBox='0%200%2064%2064'%20fill='none'%3e%3crect%20width='64'%20height='64'%20fill='%234F46E5'/%3e%3cpath%20transform='translate(14%2014.5)%20scale(0.72)'%20fill='%23FFFFFF'%20d='M50%2039.2931C50%2046.8632%2043.9169%2053%2036.413%2053H0V0H50V39.2931ZM11.413%2020.6517H27.1739V32.1655H11.413V41.4862H31.1759C35.2689%2041.4862%2038.587%2038.1314%2038.587%2033.9931V11.5138H11.413V20.6517Z'/%3e%3c/svg%3e";
function normalizePlugin(entry) {
  return typeof entry === "string" ? { slug: entry } : entry;
}
function normalizeIntegration(entry) {
  return typeof entry === "string" ? { slug: entry } : entry;
}
const WPORG_ICONS = ["icon-256x256.png", "icon-128x128.png", "icon.svg", "icon-256x256.gif"];
function isCompanionPlugin(slug) {
  var _a;
  const data = window.__JKD_TOOLKIT__;
  const known = [
    (_a = data == null ? void 0 : data.companion) == null ? void 0 : _a.slug,
    (data == null ? void 0 : data.theme_base_name) ? `${String(data.theme_base_name).toLowerCase().replace(/[^a-z0-9]+/g, "-")}-pro` : ""
  ].filter(Boolean);
  return known.includes(slug);
}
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
  reactExports.useEffect(() => setAttempt(0), [p.slug, p.thumbnail, wporg]);
  const companion = isCompanionPlugin(p.slug);
  const candidates = [
    ...companion ? [studioMark] : p.thumbnail ? [p.thumbnail] : [],
    ...!companion && (wporg || !p.thumbnail) ? WPORG_ICONS.map((name) => `https://ps.w.org/${p.slug}/assets/${name}`) : []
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
const MARKS = {
  none: { icon: Check, tone: "bg-[var(--badge-success-fill)] text-[var(--badge-success-text)]" },
  install: { icon: Download, tone: "bg-[var(--badge-info-fill)] text-[var(--badge-info-text)]" },
  manual: { icon: TriangleAlert, tone: "bg-[var(--badge-warning-fill)] text-[var(--badge-warning-text)]" },
  skipped: { icon: Minus, tone: "bg-muted text-muted-foreground" }
};
function ActionMark({ action, reason = "" }) {
  const { icon: Icon2, tone } = MARKS[action];
  const text = {
    none: __("Ready", "jkd-toolkit"),
    install: __("Installed during the import", "jkd-toolkit"),
    manual: reason,
    skipped: __("Skipped", "jkd-toolkit")
  }[action];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: cn("inline-flex size-6 shrink-0 items-center justify-center rounded-md", tone), title: text, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Icon2, { size: 14, "aria-hidden": true }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "sr-only", children: text })
  ] });
}
function RequirementsPane({
  preflight,
  plugins,
  skipped,
  onToggleIntegration,
  onContinue
}) {
  const pluginRows = (preflight == null ? void 0 : preflight.plugins) ?? [];
  const integrationRows = (preflight == null ? void 0 : preflight.integrations) ?? [];
  const known = new Map(plugins.map((p) => [normalizePlugin(p).slug, normalizePlugin(p)]));
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-h-0 flex-1 flex-col gap-4", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "shrink-0 text-base font-semibold text-foreground", children: __("The import will set these up first.", "jkd-toolkit") }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "-mx-1 min-h-0 flex-1 space-y-4 overflow-y-auto px-1 pb-1", children: [
      pluginRows.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-medium text-foreground", children: __("Plugins", "jkd-toolkit") }),
        pluginRows.map((p) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-7 items-center gap-2 text-sm", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            PluginLogo,
            {
              plugin: p.source === "companion" ? { slug: p.slug, name: p.name, thumbnail: studioMark } : known.get(p.slug) ?? { slug: p.slug, name: p.name },
              wporg: p.source !== "companion",
              size: "sm"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "min-w-0 flex-1 truncate text-foreground", children: p.name }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(ActionMark, { action: p.action, reason: pluginManualReason(p) })
        ] }, p.slug))
      ] }),
      integrationRows.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-medium text-foreground", children: __("Integrations", "jkd-toolkit") }),
        integrationRows.map((i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-0.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex h-7 cursor-pointer items-center gap-2 text-sm", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              Checkbox,
              {
                checked: !skipped.has(i.slug),
                onCheckedChange: () => onToggleIntegration(i.slug),
                "aria-label": i.name || slugToLabel(i.slug)
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(IntegrationLogo, { integration: i, size: "sm" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: cn("min-w-0 flex-1 truncate", skipped.has(i.slug) ? "text-muted-foreground line-through" : "text-foreground"), children: i.name || slugToLabel(i.slug) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(ActionMark, { action: skipped.has(i.slug) ? "skipped" : i.action })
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
    /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "primary", className: "mt-2 w-full shrink-0", onClick: onContinue, children: __("Continue", "jkd-toolkit") })
  ] });
}
function StopImport({ onStopped }) {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = reactExports.useState(false);
  const [stopping, setStopping] = reactExports.useState(false);
  const stop = async () => {
    setStopping(true);
    try {
      await apiFetch("demo/cancel", { method: "POST" });
    } finally {
      setStopping(false);
      setConfirming(false);
      queryClient.invalidateQueries({ queryKey: ["demo-job"] });
      onStopped == null ? void 0 : onStopped();
    }
  };
  if (!confirming) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "danger-soft", size: "sm", className: "self-start", onClick: () => setConfirming(true), children: __("Stop import", "jkd-toolkit") });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    InlineConfirm,
    {
      title: __("Stop the import?", "jkd-toolkit"),
      body: __("Anything already imported stays on your site.", "jkd-toolkit"),
      cancelLabel: __("Keep importing", "jkd-toolkit"),
      confirmLabel: __("Stop import", "jkd-toolkit"),
      confirmVariant: "destructive",
      busy: stopping,
      onCancel: () => setConfirming(false),
      onConfirm: stop
    }
  );
}
function RollbackImport({ onDone }) {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = reactExports.useState(false);
  const [busy, setBusy] = reactExports.useState(false);
  const rollBack = async () => {
    setBusy(true);
    try {
      await apiFetch("demo/cancel", { method: "POST" });
      for (let attempt = 0; ; attempt++) {
        try {
          await apiFetch("demo/rollback", { method: "POST" });
          break;
        } catch (err) {
          if (!(err instanceof ApiError) || err.status !== 409 || attempt >= 20) throw err;
          await new Promise((r) => setTimeout(r, 3e3));
        }
      }
      jkdToast({ type: "success", message: __("The import was removed.", "jkd-toolkit") });
      onDone == null ? void 0 : onDone();
    } catch (e) {
      jkdToast({
        type: "error",
        message: e instanceof Error ? e.message : __("The import could not be removed.", "jkd-toolkit")
      });
    } finally {
      setBusy(false);
      setConfirming(false);
      queryClient.invalidateQueries({ queryKey: ["demo-job"] });
      queryClient.invalidateQueries({ queryKey: ["demo-catalog"] });
    }
  };
  if (!confirming) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "danger-soft", size: "sm", className: "self-start", onClick: () => setConfirming(true), children: __("Undo import", "jkd-toolkit") });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    InlineConfirm,
    {
      title: __("Undo this import?", "jkd-toolkit"),
      body: __("The posts, pages and images it added are deleted, and anything it replaced is put back.", "jkd-toolkit"),
      cancelLabel: __("Keep it", "jkd-toolkit"),
      confirmLabel: __("Undo import", "jkd-toolkit"),
      confirmVariant: "destructive",
      busy,
      onCancel: () => setConfirming(false),
      onConfirm: rollBack
    }
  );
}
function InlineConfirm({
  title,
  body,
  cancelLabel,
  confirmLabel,
  confirmVariant = "primary",
  busy = false,
  onCancel,
  onConfirm
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3 rounded-lg border p-3", role: "alertdialog", "aria-label": title, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-foreground", children: title }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: body })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "dark", size: "sm", onClick: onCancel, disabled: busy, children: cancelLabel }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: confirmVariant, size: "sm", onClick: onConfirm, disabled: busy, children: confirmLabel })
    ] })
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
      className: "max-h-[78vh] w-full self-start rounded-lg border border-border object-contain"
    }
  );
}
function DemoImportModal({
  entry,
  type,
  selectable,
  resume = null,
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
    canRollBack,
    issueSummary,
    issuesMinor,
    preflight,
    conflicts,
    failedRequirements,
    analyze,
    continueToSelection,
    beginImport,
    resumeImport,
    resolveConflicts,
    cancelConflicts,
    reset
  } = useDemoPack();
  const [checked, setChecked] = reactExports.useState(/* @__PURE__ */ new Set());
  const [clearWidgets, setClearWidgets] = reactExports.useState(true);
  const [thumbnails, setThumbnails] = reactExports.useState(true);
  const canClearWidgets = type === "demos";
  const [skipped, setSkipped] = reactExports.useState(/* @__PURE__ */ new Set());
  const toggleSkip = (slug) => setSkipped((prev) => {
    const next = new Set(prev);
    if (next.has(slug)) next.delete(slug);
    else next.add(slug);
    return next;
  });
  reactExports.useEffect(() => setSkipped(/* @__PURE__ */ new Set()), [entry == null ? void 0 : entry.slug]);
  const requirementCount = ((preflight == null ? void 0 : preflight.plugins) ?? []).filter((p) => p.action === "install").length + ((preflight == null ? void 0 : preflight.integrations) ?? []).filter((i) => i.action === "install" && !skipped.has(i.slug)).length;
  reactExports.useEffect(() => {
    if (!entry) return;
    if (resume) resumeImport(resume);
    else analyze(entry.slug, type);
  }, [entry == null ? void 0 : entry.slug]);
  reactExports.useEffect(() => {
    setChecked(new Set(groups.map((g) => g.id)));
  }, [groups]);
  const selection = reactExports.useMemo(
    () => ({
      ...buildSelection(groups, checked),
      clear_widgets: canClearWidgets && clearWidgets,
      thumbnails,
      requirement_count: requirementCount,
      skip_integrations: [...skipped]
    }),
    [groups, checked, canClearWidgets, clearWidgets, thumbnails, requirementCount, skipped]
  );
  const nothingSelected = selection.content.length === 0 && !selection.media && !selection.settings && !selection.widgets && !selection.theme_options && !selection.customizer && !selection.fonts;
  const [confirmClose, setConfirmClose] = reactExports.useState(false);
  reactExports.useEffect(() => {
    if (phase !== "importing") setConfirmClose(false);
  }, [phase]);
  const handleOpenChange = (open) => {
    if (open) return;
    if (phase === "importing" && !confirmClose) {
      setConfirmClose(true);
      return;
    }
    setConfirmClose(false);
    onClose();
    reset();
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
      onInteractOutside: (e) => e.preventDefault(),
      onEscapeKeyDown: (e) => e.preventDefault(),
      children: entry && (isDone ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        SuccessState,
        {
          homeUrl,
          issueSummary,
          issuesMinor,
          failedRequirements,
          onClose: () => handleOpenChange(false)
        }
      ) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-8 sm:grid-cols-[3fr_2fr] sm:gap-12", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(PreviewPane, { entry }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "relative min-h-0 sm:min-h-[380px]", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-full flex-col gap-4 sm:absolute sm:inset-0 sm:py-2 sm:pr-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "shrink-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(DialogTitle, { className: "text-[22px] font-semibold leading-tight text-foreground", children: entry.name }),
            entry.subtitle ? /* @__PURE__ */ jsxRuntimeExports.jsx(DialogDescription, { className: "mt-1 text-sm text-muted-foreground", children: entry.subtitle }) : /* @__PURE__ */ jsxRuntimeExports.jsx(DialogDescription, { className: "sr-only", children: entry.name })
          ] }),
          phase === "analyzing" && /* @__PURE__ */ jsxRuntimeExports.jsx(
            PendingState,
            {
              title: __("Preparing the demo...", "jkd-toolkit"),
              description: __("Checking what the demo includes and what your site needs.", "jkd-toolkit")
            }
          ),
          phase === "stopped" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-1 flex-col items-center justify-center gap-3 text-center", role: "status", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-lg font-semibold text-foreground", children: __("Import stopped", "jkd-toolkit") }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: __("Anything already imported stays on your site.", "jkd-toolkit") })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "primary", onClick: () => handleOpenChange(false), children: __("Close", "jkd-toolkit") })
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
                onClick: () => entry && analyze(entry.slug, type),
                children: __("Try again", "jkd-toolkit")
              }
            ),
            canRollBack && /* @__PURE__ */ jsxRuntimeExports.jsx(RollbackImport, { onDone: () => handleOpenChange(false) })
          ] }),
          phase === "checking" && /* @__PURE__ */ jsxRuntimeExports.jsx(
            PendingState,
            {
              title: __("Checking for existing content...", "jkd-toolkit"),
              description: __("Looking for posts and pages that already exist on your site.", "jkd-toolkit")
            }
          ),
          phase === "importing" && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              ImportProgress,
              {
                percent,
                step,
                log,
                steps: displaySteps(selection, requirementCount)
              }
            ),
            confirmClose ? /* @__PURE__ */ jsxRuntimeExports.jsx(
              InlineConfirm,
              {
                title: __("Close this window?", "jkd-toolkit"),
                body: __("The import keeps going. You can open its progress again from this page.", "jkd-toolkit"),
                cancelLabel: __("Stay here", "jkd-toolkit"),
                confirmLabel: __("Close", "jkd-toolkit"),
                onCancel: () => setConfirmClose(false),
                onConfirm: () => handleOpenChange(false)
              }
            ) : /* @__PURE__ */ jsxRuntimeExports.jsx(StopImport, {})
          ] }),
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
              skipped,
              onToggleIntegration: toggleSkip,
              onContinue: continueToSelection
            }
          ),
          phase === "ready" && /* @__PURE__ */ jsxRuntimeExports.jsx(
            ReadyPane,
            {
              skipped,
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
  skipped,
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
  const unmet = ((preflight == null ? void 0 : preflight.plugins) ?? []).filter((p) => p.required && p.action === "manual").map((p) => p.name);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-h-0 flex-1 flex-col gap-4", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "shrink-0 text-base font-semibold text-foreground", children: selectable ? __("Choose what to import, then start.", "jkd-toolkit") : __("Review and import.", "jkd-toolkit") }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-h-0 flex-1 space-y-4 overflow-y-auto pr-1", children: [
      blockers.map((issue) => /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { variant: "destructive", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, {}),
        /* @__PURE__ */ jsxRuntimeExports.jsx(AlertTitle, { children: __("This site cannot fit the demo", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(AlertDescription, { children: issue.message })
      ] }, issue.id)),
      unmet.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { variant: "destructive", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, {}),
        /* @__PURE__ */ jsxRuntimeExports.jsx(AlertTitle, { children: __("Set these up first", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(AlertDescription, { children: sprintf(
          /* translators: %s: comma-separated plugin names. */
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
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-lg border border-border p-3", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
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
          ) }),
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
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2.5", children: [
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
        ),
        thumbnails && /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { variant: "warning", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, {}),
          /* @__PURE__ */ jsxRuntimeExports.jsx(AlertDescription, { children: __("This makes the import much slower. WordPress makes several copies of each image in different sizes.", "jkd-toolkit") })
        ] })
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
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "dark", size: "sm", onClick: onDuplicate, children: __("Keep both", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "primary", size: "sm", onClick: onOverwrite, children: __("Overwrite", "jkd-toolkit") })
      ] })
    ] })
  ] });
}
function SuccessState({
  homeUrl,
  issueSummary,
  issuesMinor = false,
  failedRequirements,
  onClose
}) {
  const note = issuesMinor ? null : issueSummary;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-4 py-4 text-center", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(DialogTitle, { className: "sr-only", children: __("Import complete", "jkd-toolkit") }),
    note ? /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { size: 44, className: "text-amber-500", "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 44, className: "text-emerald-600", "aria-hidden": true }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-lg font-semibold text-foreground", children: note ? __("Demo installed, with some gaps", "jkd-toolkit") : `${__("Congratulations! Demo installed", "jkd-toolkit")} 🎉` }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-base text-muted-foreground", children: note ?? __("The demo content is on your site now.", "jkd-toolkit") })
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
      /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "dark", onClick: onClose, children: __("Back to admin", "jkd-toolkit") })
    ] })
  ] });
}
function PendingState({ title, description }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-1 flex-col items-center justify-center gap-4 text-center", role: "status", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "inline-flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary", children: /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 32, className: "animate-spin", "aria-hidden": true }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-lg font-semibold text-foreground", children: title }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: description })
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
    init: [0, 4],
    requirements: [4, 10],
    terms: [10, 16],
    media: [16, 52],
    content: [52, 80],
    rewrite: [80, 90],
    settings: [90, 97],
    done: [100, 100]
  };
  const [start, end] = bands[(job == null ? void 0 : job.step) ?? ""] ?? [0, 0];
  const total = (job == null ? void 0 : job.total) ?? 0;
  const done = (job == null ? void 0 : job.done) ?? 0;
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
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(StopImport, { onStopped: onClose })
  ] }) });
}
const ALL = "__all__";
const DEMOS_GRID = "grid grid-cols-1 gap-5 @4xl/page:grid-cols-2";
const PAGES_GRID = "grid grid-cols-1 gap-5 @md/page:grid-cols-2 @2xl/page:grid-cols-3 @4xl/page:grid-cols-4";
function typeConfig(type) {
  switch (type) {
    case "pages":
      return { installLabel: __("Import page", "jkd-toolkit"), selectable: true };
    case "demos":
    default:
      return { installLabel: __("Import demo", "jkd-toolkit"), selectable: true };
  }
}
function entryCategories(entry) {
  return (entry.category ?? "").split(",").map((c) => c.trim()).filter(Boolean);
}
function firstIndex(entries, category) {
  return entries.findIndex((e) => entryCategories(e).includes(category));
}
function FilterBar({
  categories,
  active,
  onSelect
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Select, { value: active, onValueChange: onSelect, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(SelectTrigger, { className: "w-56", "aria-label": __("Category", "jkd-toolkit"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(SelectValue, {}) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SelectContent, { children: categories.map((cat) => /* @__PURE__ */ jsxRuntimeExports.jsxs(SelectItem, { value: cat.id, children: [
      cat.label,
      " ",
      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "opacity-60", children: [
        "(",
        cat.count,
        ")"
      ] })
    ] }, cat.id)) })
  ] });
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
    // the customer to click the same button again in both cases. A warning, not
    // an error: a failed refresh keeps the last catalogue, nothing is broken.
    onError: (err) => jkdToast({
      type: "warning",
      message: err instanceof Error && err.message ? err.message : __("Could not refresh the demo catalogue. Please try again.", "jkd-toolkit")
    })
  });
  const [activeCategory, setActiveCategory] = reactExports.useState(ALL);
  const [modalEntry, setModalEntry] = reactExports.useState(null);
  const { job, isRunning } = useRunningImport();
  const [watching, setWatching] = reactExports.useState(false);
  const ledger = job == null ? void 0 : job.ledger;
  const leftContent = Boolean(
    ledger && ["posts", "attachments", "terms", "overwritten"].some((k) => {
      const v = ledger[k];
      return Array.isArray(v) ? v.length > 0 : Boolean(v && Object.keys(v).length > 0);
    })
  );
  const unfinished = (job == null ? void 0 : job.status) === "interrupted" || (job == null ? void 0 : job.status) === "failed" && leftContent;
  const interruptedKey = unfinished ? String((job == null ? void 0 : job.started_at) ?? "") : "";
  const [dismissed, setDismissed] = reactExports.useState(() => {
    try {
      return window.localStorage.getItem("jkd-demo-interrupted") ?? "";
    } catch {
      return "";
    }
  });
  const dismissInterrupted = () => {
    setDismissed(interruptedKey);
    try {
      window.localStorage.setItem("jkd-demo-interrupted", interruptedKey);
    } catch {
    }
  };
  const { installLabel, selectable } = typeConfig(type);
  const isPages = type === "pages";
  const [resumeJob, setResumeJob] = reactExports.useState(null);
  const stalled = isRunning && (job == null ? void 0 : job.step_live) === false && Date.now() / 1e3 - ((job == null ? void 0 : job.updated_at) ?? Infinity) > 30;
  const resumeEntry = (job == null ? void 0 : job.selection) && job.demo_type === type && (unfinished || stalled) ? entries.find((e) => e.slug === job.demo_slug) : void 0;
  const continueImport = () => {
    if (!job || !resumeEntry) return;
    setWatching(false);
    setResumeJob(job);
    setModalEntry(resumeEntry);
  };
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
    return filtered;
  }, [entries, activeCategory]);
  const sections = reactExports.useMemo(() => {
    if (!isPages || activeCategory !== ALL || categories.length < 2) {
      return [{ label: null, entries: visible }];
    }
    const out = categories.slice(1).map((c) => c.label).sort((a, b) => firstIndex(entries, a) - firstIndex(entries, b)).map((label) => ({ label, entries: entries.filter((e) => entryCategories(e).includes(label)) }));
    const other = entries.filter((e) => entryCategories(e).length === 0);
    return other.length > 0 ? [...out, { label: __("Other pages", "jkd-toolkit"), entries: other }] : out;
  }, [isPages, activeCategory, categories, entries, visible]);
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
        resumeEntry ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", onClick: continueImport, children: __("Continue import", "jkd-toolkit") }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "link", size: "sm", className: "h-auto p-0 font-medium text-current underline underline-offset-2 hover:opacity-75", onClick: () => setWatching(true), children: __("Show progress", "jkd-toolkit") })
      ] })
    ] }),
    lockedCount > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(EnvatoLimitNotice, { title: __("Some designs are not included with an Envato license", "jkd-toolkit"), children: __(
      "Your Envato license covers the designs that shipped with the version on Envato. Anything published since needs a license bought directly from us.",
      "jkd-toolkit"
    ) }),
    isLoading && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: isPages ? PAGES_GRID : DEMOS_GRID, children: Array.from({ length: isPages ? 8 : 4 }, (_, i) => /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: cn("rounded-lg", isPages ? "aspect-[4/3]" : "aspect-[16/10]") }, i)) }),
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
      sections.map((section) => /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "space-y-3", children: [
        section.label && /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-base font-semibold text-foreground", children: section.label }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: isPages ? PAGES_GRID : DEMOS_GRID, children: section.entries.map((entry) => {
          const Card2 = isPages ? PageCard : DemoCard;
          return /* @__PURE__ */ jsxRuntimeExports.jsx(
            Card2,
            {
              entry,
              installLabel,
              onInstall: setModalEntry,
              importing: isRunning ? (job == null ? void 0 : job.demo_slug) === entry.slug ? "this" : "other" : null
            },
            entry.slug
          );
        }) })
      ] }, section.label ?? ""))
    ] }),
    interruptedKey !== "" && dismissed !== interruptedKey && /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { variant: "info", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Info, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx(AlertTitle, { children: __("The last import did not finish", "jkd-toolkit") }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(AlertDescription, { className: "flex flex-col gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: __("Anything already imported is kept. Continue the import, or undo it.", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-3", children: [
          resumeEntry && /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", onClick: continueImport, children: __("Continue import", "jkd-toolkit") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(RollbackImport, {}),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "link", size: "sm", className: "h-auto p-0 font-medium text-current underline underline-offset-2 hover:opacity-75", onClick: dismissInterrupted, children: __("Dismiss", "jkd-toolkit") })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(RunningImportModal, { job, open: watching && isRunning, onClose: () => setWatching(false) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      DemoImportModal,
      {
        entry: modalEntry,
        type,
        selectable,
        resume: resumeJob,
        onClose: () => {
          setModalEntry(null);
          setResumeJob(null);
        }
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
  const anchor = reactExports.useRef(null);
  const shift = reactExports.useRef(false);
  const pick = (index) => {
    if (!singleSelect && shift.current && anchor.current !== null) {
      const [from, to] = [anchor.current, index].sort((a, b) => a - b);
      onToggleAll(ids.slice(from, to + 1), !selected.has(ids[index]));
    } else {
      onToggleItem(ids[index]);
    }
    anchor.current = index;
  };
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
    open && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "max-h-56 space-y-px overflow-y-auto border-t border-border px-3 py-1.5", children: group.items.map((item, index) => {
      const isSelected = selected.has(item.id);
      return /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "label",
        {
          className: "flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1 hover:bg-muted/60",
          onClickCapture: (e) => shift.current = e.shiftKey,
          onMouseDown: (e) => e.shiftKey && e.preventDefault(),
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Checkbox, { checked: isSelected, onCheckedChange: () => pick(index) }),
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
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: cn("min-w-0 flex-1 truncate text-sm", isSelected ? "font-medium text-foreground" : "text-foreground/70"), children: p.name })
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
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "px-2 pb-1 text-xs text-muted-foreground", children: __("Pick what the demo needs. The import installs WordPress.org plugins on its own. The Pro plugin and other plugins must be installed before the import.", "jkd-toolkit") })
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
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
          visibleTypes.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "rounded-lg border border-dashed border-muted-foreground/25 px-3 py-4 text-sm text-muted-foreground", children: __("This site has no pages to export yet.", "jkd-toolkit") }) : visibleTypes.map((group) => /* @__PURE__ */ jsxRuntimeExports.jsx(
            TypeGroup,
            {
              group,
              selected,
              onToggleItem: toggleItem,
              onToggleAll: toggleAll,
              singleSelect
            },
            group.type
          )),
          !singleSelect && visibleTypes.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground", children: __("Hold Shift and click to select a range.", "jkd-toolkit") })
        ] })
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
  const [busy, setBusy] = reactExports.useState(false);
  const [error, setError] = reactExports.useState("");
  const [upload, setUpload] = reactExports.useState(null);
  const handleFile = async (file) => {
    if (!file) return;
    setError("");
    let text;
    try {
      text = await file.text();
    } catch {
      setError(__("Could not read the file.", "jkd-toolkit"));
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      setError(__("Not a valid JSON file.", "jkd-toolkit"));
      return;
    }
    const type = parsed == null ? void 0 : parsed.type;
    if (typeof type !== "string" || !VALID_TYPES.includes(type)) {
      setError(__("This file isn't a demo or page export.", "jkd-toolkit"));
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch("demo/pack/upload", {
        method: "POST",
        body: text
      });
      setUpload({
        type: res.data.type,
        entry: {
          slug: res.data.slug,
          name: res.data.name || file.name.replace(/\.json$/i, ""),
          category: "",
          thumbnail: "",
          url: "",
          preview_url: "",
          imported: false,
          installable: true
        }
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : __("Could not upload the file.", "jkd-toolkit"));
    } finally {
      setBusy(false);
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "max-w-card-action", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Upload, { size: 20 }),
        __("Import a file", "jkd-toolkit")
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: __("Upload a demo or page file you exported from another site, then pick what to import.", "jkd-toolkit") })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "space-y-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        UploadZone,
        {
          icon: CloudUpload,
          accept: ".json",
          ariaLabel: __("Upload an import file - drop a JSON file here or press Enter to browse.", "jkd-toolkit"),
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
      busy && /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "flex items-center gap-1.5 text-sm text-muted-foreground", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 16, className: "animate-spin", "aria-hidden": true }),
        __("Uploading the file...", "jkd-toolkit")
      ] }),
      error && /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "flex items-center gap-1.5 text-sm text-destructive", role: "alert", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { size: 16, "aria-hidden": true }),
        error
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      DemoImportModal,
      {
        entry: (upload == null ? void 0 : upload.entry) ?? null,
        type: (upload == null ? void 0 : upload.type) ?? "demos",
        selectable: true,
        onClose: () => setUpload(null)
      }
    )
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
  const [form, setForm] = reactExports.useState({ php_time_limit: 0, batch_size: 20 });
  const [saveSuccess, setSaveSuccess] = reactExports.useState(false);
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
        actions: /* @__PURE__ */ jsxRuntimeExports.jsx(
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
  UploadZone as U,
  DialogTrigger as a,
  DialogContent as b,
  DialogHeader as c,
  DialogTitle as d,
  DialogDescription as e,
  SelectTrigger as f,
  SelectValue as g,
  SelectContent as h,
  SelectItem as i,
  DemoImportPage$1 as j
};
