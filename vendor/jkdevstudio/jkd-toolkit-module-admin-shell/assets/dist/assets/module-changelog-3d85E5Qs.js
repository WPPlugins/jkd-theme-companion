import { j as jsxRuntimeExports, r as reactExports, L as Link, g as useSearchParams } from "./vendor-react-B05Tu29I.js";
import { _ as __, s as sprintf, b as _n } from "./host-runtime-Cz65F_L8.js";
import { u as useProLock, P as ProChip, B as Badge, A as Alert, a as AlertTitle, b as AlertDescription } from "./module-dashboard-CmCKk8Ox.js";
import { B as Button, d as cn, j as jkdToast, b as apiFetchData, r as resolveIcon, k as resolveUpgradeUrl, C as Card, c as CardContent, S as Skeleton, l as CardHeader, m as CardTitle, n as CardDescription, u as useAppStore, P as PageHeader, F as FeatureGate, E as EmptyState } from "./module-upgrade-Bw0Che5E.js";
import { b3 as CircleAlert, aT as Lock, aS as ArrowRight, L as LoaderCircle, b4 as CircleArrowUp, aR as Check, C as Crown, aG as ExternalLink, a5 as RefreshCw, p as ChevronRight, b5 as ChevronLeft, l as Trash2, E as ShieldAlert, b6 as OctagonAlert, r as Archive, b7 as Hammer, aa as SlidersHorizontal, aK as Wrench, aL as Plug, b8 as Accessibility, b9 as Zap, ad as WandSparkles, ba as TrendingUp, au as Sparkles, al as Tag } from "./vendor-icons-Dx3hJlRj.js";
import { l as Root2, L as List, m as Trigger, n as Content, o as Root2$1, p as Item2, q as Root } from "./vendor-radix-WY0W6de4.js";
import { b as useQueryClient, a as useQuery, u as useMutation } from "./vendor-query-BbOu8xYd.js";
import { u as useHubRateLimit } from "./module-announcements-WqdNpcGm.js";
function ErrorState({
  title,
  message,
  onRetry,
  className
}) {
  const resolvedTitle = title ?? __("Something went wrong", "jkd-toolkit");
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: cn(
        "flex flex-col items-center justify-center py-16 text-center",
        className
      ),
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mb-4", children: /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { size: 24, className: "text-destructive" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-base font-semibold text-foreground", children: resolvedTitle }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground mt-1.5 max-w-[360px]", children: message }),
        onRetry && /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", className: "mt-5", onClick: onRetry, children: __("Try again", "jkd-toolkit") })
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
    Trigger,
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
    Content,
    {
      "data-slot": "tabs-content",
      className: cn("outline-none", className),
      ...props
    }
  );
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
  size = "default",
  ...props
}) {
  const rootRef = reactExports.useRef(null);
  const pill = useActivePillRect(rootRef);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    Root2$1,
    {
      ref: rootRef,
      "data-slot": "toggle-group",
      "data-size": size,
      className: cn(
        "group/tg jkd-slab relative inline-flex items-center gap-1 rounded-lg bg-background p-1",
        "data-[size=sm]:gap-0.5 data-[size=sm]:p-0.5",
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
              // The active option is the accent, not a white chip on a white track:
              // the selection has to read at a glance.
              "jkd-slab [--slab-depth:1px] [--slab-edge:var(--edge-brand)] pointer-events-none absolute inset-y-1 left-0 rounded-md bg-primary group-data-[size=sm]/tg:inset-y-0.5",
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
        "relative z-10 inline-flex items-center justify-center gap-1.5 rounded-md px-3.5 py-1.5",
        "text-sm font-medium text-gray-600 transition-colors",
        "hover:text-gray-900",
        "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-ring",
        // Text colour only - the background lives on the sliding pill,
        // NOT here. Painting it here would compete with the animation.
        "data-[state=on]:text-primary-foreground data-[state=on]:hover:text-primary-foreground",
        "disabled:pointer-events-none disabled:opacity-50",
        "group-data-[size=sm]/tg:gap-1.5 group-data-[size=sm]/tg:px-2.5 group-data-[size=sm]/tg:py-1 group-data-[size=sm]/tg:text-xs",
        className
      ),
      ...props,
      children
    }
  );
}
function gatedLoading(enabled, isPending) {
  return enabled && isPending;
}
function formatPublishedAt(value) {
  if (typeof value === "number") return new Date(value * 1e3).toLocaleDateString();
  if (typeof value === "string") return value.slice(0, 10);
  return "";
}
function normalizeChangelog(raw) {
  const releases = Array.isArray(raw.releases) ? raw.releases : [];
  return {
    versions: releases.map((r) => ({
      version: String(r.version ?? ""),
      kind: String(r.type ?? ""),
      date: formatPublishedAt(r.published_at ?? r.date),
      entries: Array.isArray(r.changelog) ? r.changelog.map((e) => ({
        type: String(e.type ?? ""),
        description: String(e.description ?? "")
      })) : []
    })),
    refreshed_at: typeof raw.refreshed_at === "number" ? raw.refreshed_at : void 0
  };
}
function useChangelog() {
  const queryClient = useQueryClient();
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ["changelog"],
    queryFn: async () => normalizeChangelog(
      await apiFetchData("changelog", void 0, __("Could not load the release notes.", "jkd-toolkit"))
    )
  });
  const refreshMutation = useMutation({
    mutationFn: () => apiFetchData("changelog/refresh", { method: "POST" }),
    onSuccess: (data2) => {
      queryClient.setQueryData(["changelog"], normalizeChangelog(data2));
      jkdToast({ type: "success", message: __("Release notes updated.", "jkd-toolkit") });
    },
    onError: () => {
      jkdToast({ type: "error", message: __("Could not refresh. Try again.", "jkd-toolkit") });
    }
  });
  return {
    data: data ?? null,
    loading: isPending,
    error: (error == null ? void 0 : error.message) ?? null,
    refetch,
    refresh: refreshMutation.mutate,
    refreshing: refreshMutation.isPending
  };
}
function useLiteChangelog(enabled) {
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ["changelog-lite"],
    enabled,
    queryFn: async () => normalizeChangelog(
      await apiFetchData("changelog/lite", void 0, __("Could not load the JKD Theme Companion release notes.", "jkd-toolkit"))
    )
  });
  return {
    data: data ?? null,
    loading: gatedLoading(enabled, isPending),
    error: (error == null ? void 0 : error.message) ?? null,
    refetch
  };
}
function UpgradeButton({ label, className }) {
  var _a, _b;
  const { reason, lockHref } = useProLock();
  if (reason !== "marketing") return null;
  const Icon = resolveIcon(((_b = (_a = window.__JKD_TOOLKIT__) == null ? void 0 : _a.upgradeCta) == null ? void 0 : _b.icon) || "Crown");
  const content = /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { size: 14, "aria-hidden": true }),
    label ?? __("Upgrade to Pro", "jkd-toolkit")
  ] });
  const url = resolveUpgradeUrl();
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, variant: "primary", size: "sm", className, children: url ? /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: url, target: "_blank", rel: "noopener noreferrer", children: content }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: lockHref, children: content }) });
}
function Input({ className, type = "text", invalid, "aria-invalid": ariaInvalid, ...props }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "input",
    {
      type,
      "data-slot": "input",
      "aria-invalid": ariaInvalid ?? (invalid || void 0),
      className: cn(
        // Border, bottom edge and focus state come from the native-control
        // block in resources/css/reset.css, not from a class here: WP admin's
        // own `input:focus` rules outrank an unlayered class, so only that
        // !important block reliably holds. Retune by setting the --slab-depth
        // or --slab-edge custom property, not by adding a border or shadow
        // utility. Note that Tailwind scans this comment too, so an example of
        // the arbitrary-property syntax here would emit a junk utility class.
        "h-[35px] w-full min-w-0 rounded-lg bg-transparent px-3 py-1.5 text-sm outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-muted/30 disabled:opacity-50 aria-invalid:[--slab-edge:var(--edge-danger)]",
        className
      ),
      ...props
    }
  );
}
const inputBaseClass = "h-[35px] w-full min-w-0 rounded-lg bg-transparent px-3 py-1.5 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:bg-muted/30 disabled:opacity-50";
function Label({
  className,
  required = false,
  children,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    Root,
    {
      "data-slot": "label",
      className: cn(
        "flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className
      ),
      ...props,
      children: [
        children,
        required && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": "true", className: "text-destructive", children: "*" })
      ]
    }
  );
}
const STATUS_KEY = ["native-updates"];
function useNativeUpdates() {
  return useQuery({
    queryKey: STATUS_KEY,
    queryFn: () => apiFetchData("updates/native", void 0, __("Failed to load updates.", "jkd-toolkit")),
    staleTime: 60 * 1e3
  });
}
function useRunNativeUpdate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (target) => apiFetchData(
      "updates/native/run",
      { method: "POST", body: JSON.stringify({ target }) },
      __("Update failed.", "jkd-toolkit")
    ),
    onSuccess: () => qc.invalidateQueries({ queryKey: STATUS_KEY })
  });
}
function NativeRow({
  label,
  data,
  busy,
  onUpdate
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-3 rounded-lg border border-border bg-white p-3 sm:flex-row sm:items-center", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-w-0 flex-1 flex-col gap-0.5 text-left", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-medium text-foreground", children: label }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-sm text-muted-foreground", children: [
        __("Installed:", "jkd-toolkit"),
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "info", size: "sm", className: "ml-0.5 align-middle", children: data.current || "-" }),
        data.update_available && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          " ",
          /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 14, className: "inline align-middle text-muted-foreground", "aria-hidden": true }),
          " ",
          /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "info", size: "sm", className: "align-middle", children: data.latest })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "sm:w-44 sm:text-right", children: data.update_available ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { type: "button", disabled: busy, onClick: onUpdate, children: busy ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "animate-spin", "aria-hidden": true }),
      __("Updating...", "jkd-toolkit")
    ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleArrowUp, { "aria-hidden": true }),
      sprintf(__("Update to %s", "jkd-toolkit"), data.latest)
    ] }) }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1.5 text-xs text-muted-foreground", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "size-3.5 text-emerald-600", "aria-hidden": true }),
      __("Up to date", "jkd-toolkit")
    ] }) })
  ] });
}
function NativeUpdatesTab({ themeLabel, pluginLabel }) {
  const { data: status, isPending, error, refetch } = useNativeUpdates();
  const run = useRunNativeUpdate();
  if (isPending) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "max-w-card-action", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "space-y-3 pt-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-14 w-full" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-14 w-full" })
    ] }) });
  }
  if (error || !status) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      ErrorState,
      {
        title: __("Could not load update status.", "jkd-toolkit"),
        message: error instanceof Error ? error.message : __("Try again in a moment.", "jkd-toolkit"),
        onRetry: () => refetch()
      }
    );
  }
  const onUpdate = (target) => run.mutate(target, {
    onSuccess: (r) => {
      if (r.success) {
        jkdToast({ type: "success", message: r.message });
        setTimeout(() => window.location.reload(), 600);
      } else {
        jkdToast({ type: "error", message: r.message });
      }
    },
    onError: (e) => jkdToast({ type: "error", message: e.message })
  });
  const runningTarget = run.isPending ? run.variables : null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "max-w-card-action", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(CardTitle, { children: __("Updates", "jkd-toolkit") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: __("Your theme and JKD Theme Companion update through WordPress.org. Install the latest here, or from the Themes and Plugins pages.", "jkd-toolkit") })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "space-y-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        NativeRow,
        {
          label: themeLabel,
          data: status.theme,
          busy: runningTarget === "theme",
          onUpdate: () => onUpdate("theme")
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        NativeRow,
        {
          label: __("JKD Theme Companion", "jkd-toolkit"),
          data: status.plugin,
          busy: runningTarget === "plugin",
          onUpdate: () => onUpdate("plugin")
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-3 rounded-lg border border-dashed border-border bg-muted/30 p-3 opacity-90 sm:flex-row sm:items-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-w-0 flex-1 flex-col gap-0.5 text-left", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 13, className: "shrink-0 text-muted-foreground", "aria-hidden": true }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-medium text-foreground", children: pluginLabel }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(ProChip, {})
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-muted-foreground", children: __("Pro updates come through the companion plugin.", "jkd-toolkit") })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "sm:w-44 sm:text-right", children: /* @__PURE__ */ jsxRuntimeExports.jsx(UpgradeButton, {}) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2 pt-2 opacity-60 sm:flex-row sm:items-center sm:justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-0.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 13, className: "shrink-0 text-muted-foreground", "aria-hidden": true }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { className: "text-sm font-medium", children: __("Automatic checks", "jkd-toolkit") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(ProChip, {})
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-muted-foreground", children: __("Choosing how often to check is a Pro feature. For now, WordPress checks on its own schedule.", "jkd-toolkit") })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { type: "number", value: "12", disabled: true, className: "w-20", "aria-label": __("Check interval in hours", "jkd-toolkit") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-muted-foreground", children: __("hours", "jkd-toolkit") })
        ] })
      ] })
    ] })
  ] });
}
function RequirementsAlert(_props) {
  return null;
}
function useLicenseStatus() {
  return {
    data: null,
    loading: false,
    error: null,
    refetch: () => {
    }
  };
}
function useEnvatoLimit() {
  const { data } = useLicenseStatus();
  const links = useAppStore((s) => s.links);
  const kb = useAppStore((s) => s.knowledgeBase);
  const tier = "";
  const active = (data == null ? void 0 : data.status) === "grace_period";
  return {
    restricted: active,
    tier,
    updatesIncluded: true,
    upgradeUrl: links.upgrade ?? null,
    kbUrl: kb.envato_limits ?? null
  };
}
const envatoLogo = "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='-1%20-1.5%2026%2026'%20fill='%2387e64b'%20aria-hidden='true'%3e%3cpath%20d='M12.87%2021.37a1.1%201.1%200%201%201-2.2%200%201.1%201.1%200%200%201%202.2%200zm5.23-7.5-6.2.66c-.12.01-.17-.13-.08-.2l6.07-4.72c.39-.32.65-.82.54-1.36-.1-.82-.79-1.36-1.65-1.25l-6.6.96c-.12.02-.18-.13-.09-.2l6.54-4.99c1.29-1%201.4-2.97.22-4.12-1.08-1.07-2.8-1.04-3.87.04L2.4%209.39c-.39.43-.57%201-.47%201.61.18.97%201.15%201.61%202.12%201.43l5.68-1.16c.12-.02.19.14.08.21l-6.3%204.03c-.79.5-1.15%201.4-.9%202.29.25%201.18%201.44%201.86%202.58%201.57l9.43-2.32c.1-.03.18.1.11.18l-1.47%201.81c-.39.5.25%201.18.79.79l4.84-3.97c.86-.72.29-2.12-.82-2z'%3e%3c/path%3e%3c/svg%3e";
function routesOut() {
  return __("You can buy a license from us, or upgrade the Envato license you already own.", "jkd-toolkit");
}
function EnvatoLimitNotice({
  title,
  children,
  className
}) {
  const { upgradeUrl, kbUrl } = useEnvatoLimit();
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { variant: "warning", className, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(AlertTitle, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("img", { src: envatoLogo, alt: "", "aria-hidden": true, className: "mr-1.5 inline-block size-4 align-[-3px]" }),
      title
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(AlertDescription, { className: "text-[var(--alert-warning-text)]", children: [
      children,
      " ",
      routesOut(),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-2.5 flex flex-wrap items-center gap-4", children: [
        upgradeUrl && /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, variant: "link", size: "sm", className: "h-auto p-0 font-medium text-current underline underline-offset-2 hover:opacity-75", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { href: upgradeUrl, target: "_blank", rel: "noopener noreferrer", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Crown, { "aria-hidden": true }),
          __("Upgrade your license", "jkd-toolkit")
        ] }) }),
        kbUrl && /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, variant: "link", size: "sm", className: "h-auto p-0 font-medium text-current underline underline-offset-2 hover:opacity-75", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { href: kbUrl, target: "_blank", rel: "noopener noreferrer", children: [
          __("What an Envato license covers", "jkd-toolkit"),
          /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { "aria-hidden": true })
        ] }) })
      ] })
    ] })
  ] });
}
function LicenseGate({
  feature,
  children
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(jsxRuntimeExports.Fragment, { children });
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
function RollbackCard(_props) {
  return null;
}
function UpdatesCard(_props) {
  return null;
}
const LOCKED_TAB = "opacity-60 data-[state=active]:text-gray-700 data-[state=active]:after:bg-gray-400";
const CHANGELOG_META = {
  new: { variant: "brand", icon: Sparkles },
  improvement: { variant: "success", icon: TrendingUp },
  ux: { variant: "info", icon: WandSparkles },
  performance: { variant: "warning", icon: Zap },
  a11y: { variant: "info", icon: Accessibility },
  compatibility: { variant: "info", icon: Plug },
  fix: { variant: "success", icon: Wrench },
  tweak: { variant: "brand", icon: SlidersHorizontal },
  refactor: { variant: "brand", icon: Hammer },
  deprecated: { variant: "warning", icon: Archive },
  breaking: { variant: "breaking", icon: OctagonAlert },
  security: { variant: "error", icon: ShieldAlert },
  removed: { variant: "error", icon: Trash2 }
};
function changelogLabel(type) {
  switch (type) {
    case "new":
      return __("New", "jkd-toolkit");
    case "improvement":
      return __("Improved", "jkd-toolkit");
    case "ux":
      return __("UX", "jkd-toolkit");
    case "performance":
      return __("Performance", "jkd-toolkit");
    case "a11y":
      return __("A11y", "jkd-toolkit");
    case "compatibility":
      return __("Compatibility", "jkd-toolkit");
    case "fix":
      return __("Fix", "jkd-toolkit");
    case "tweak":
      return __("Tweak", "jkd-toolkit");
    case "refactor":
      return __("Refactor", "jkd-toolkit");
    case "deprecated":
      return __("Deprecated", "jkd-toolkit");
    case "breaking":
      return __("Breaking", "jkd-toolkit");
    case "security":
      return __("Security", "jkd-toolkit");
    case "removed":
      return __("Removed", "jkd-toolkit");
    default:
      return type;
  }
}
function ChangelogTypeBadge({ type }) {
  const meta = CHANGELOG_META[type] ?? { variant: "brand", icon: Tag };
  const Icon = meta.icon;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Badge, { variant: meta.variant, size: "sm", className: "flex-shrink-0 gap-1", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { size: 12, "aria-hidden": true }),
    changelogLabel(type)
  ] });
}
function groupEntries(entries) {
  const order = Object.keys(CHANGELOG_META);
  const groups = /* @__PURE__ */ new Map();
  for (const entry of entries) {
    const list = groups.get(entry.type) ?? [];
    list.push(entry.description);
    groups.set(entry.type, list);
  }
  return [...groups.entries()].sort((a, b) => {
    const ia = order.indexOf(a[0]);
    const ib = order.indexOf(b[0]);
    return (ia === -1 ? order.length : ia) - (ib === -1 ? order.length : ib);
  });
}
function ChangelogPagination({
  page,
  totalPages,
  onChange,
  className
}) {
  if (totalPages <= 1) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: cn("flex items-center gap-2", className), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      Button,
      {
        variant: "dark",
        size: "sm",
        className: "px-2",
        onClick: () => onChange(Math.max(1, page - 1)),
        disabled: page === 1,
        "aria-label": __("Previous page", "jkd-toolkit"),
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronLeft, { size: 16 })
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm tabular-nums text-muted-foreground", children: sprintf(__("Page %1$d / %2$d", "jkd-toolkit"), page, totalPages) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      Button,
      {
        variant: "dark",
        size: "sm",
        className: "px-2",
        onClick: () => onChange(Math.min(totalPages, page + 1)),
        disabled: page === totalPages,
        "aria-label": __("Next page", "jkd-toolkit"),
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { size: 16 })
      }
    )
  ] });
}
const VERSIONS_PER_PAGE = 10;
const versionId = (v) => v.kind ? `${v.kind}:${v.version}` : v.version;
function VersionControlPage() {
  const baseName = useAppStore((s) => s.themeBaseName);
  const kbUrl = useAppStore((s) => s.knowledgeBase).version_control;
  const themeLabel = baseName ? sprintf(__("%s Theme", "jkd-toolkit"), baseName) : __("Theme", "jkd-toolkit");
  const pluginLabel = baseName ? sprintf(__("%s Pro", "jkd-toolkit"), baseName) : __("Companion plugin", "jkd-toolkit");
  const [tab, setTab] = useTabParam("changelog");
  const { restricted: envatoLimited } = useEnvatoLimit();
  const rateLimit = useHubRateLimit();
  const hasVersionControl = useAppStore((s) => s.availableModules["version-control"] === true);
  const gated = !hasVersionControl || false;
  const liteActive = useAppStore((s) => s.availableModules["lite_bridge"] === true);
  const [source, setSource] = reactExports.useState("theme");
  const {
    data: changelogData,
    loading: changelogLoading,
    error: changelogError,
    refetch: refetchChangelog,
    refresh: refreshChangelog,
    refreshing: changelogRefreshing
  } = useChangelog();
  const {
    data: liteData,
    loading: liteLoading,
    error: liteError,
    refetch: refetchLite
  } = useLiteChangelog(liteActive && source === "lite");
  const proLocked = source === "pro" && gated;
  const [expandedVersions, setExpandedVersions] = reactExports.useState(
    /* @__PURE__ */ new Set()
  );
  const [page, setPage] = reactExports.useState(1);
  const toggleVersion = (version) => {
    setExpandedVersions((prev) => {
      const next = new Set(prev);
      if (next.has(version)) next.delete(version);
      else next.add(version);
      return next;
    });
  };
  const isExpanded = (version) => expandedVersions.has(version);
  const hubVersions = (changelogData == null ? void 0 : changelogData.versions) ?? [];
  const sourceVersions = reactExports.useMemo(() => {
    if (source === "lite") return (liteData == null ? void 0 : liteData.versions) ?? [];
    if (source === "pro") return hubVersions.filter((v) => v.kind === "plugin");
    return hubVersions.filter((v) => v.kind === "theme" || v.kind === "");
  }, [source, hubVersions, liteData]);
  const listLoading = source === "lite" ? liteLoading : changelogLoading;
  const listError = source === "lite" ? liteError : changelogError;
  const retryList = source === "lite" ? refetchLite : refetchChangelog;
  const totalPages = Math.max(1, Math.ceil(sourceVersions.length / VERSIONS_PER_PAGE));
  const dataPage = Math.min(page, totalPages);
  const visibleVersions = sourceVersions.slice(
    (dataPage - 1) * VERSIONS_PER_PAGE,
    dataPage * VERSIONS_PER_PAGE
  );
  const seededRef = reactExports.useRef(false);
  reactExports.useEffect(() => {
    seededRef.current = false;
    setPage(1);
    setExpandedVersions(/* @__PURE__ */ new Set());
  }, [source]);
  reactExports.useEffect(() => {
    if (seededRef.current || sourceVersions.length === 0) return;
    seededRef.current = true;
    setExpandedVersions(/* @__PURE__ */ new Set([versionId(sourceVersions[0])]));
  }, [sourceVersions]);
  const formattedRefreshedAt = (changelogData == null ? void 0 : changelogData.refreshed_at) ? new Date(changelogData.refreshed_at * 1e3).toLocaleString() : null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      PageHeader,
      {
        title: __("Version Control", "jkd-toolkit"),
        description: __("See what changed in each version and go back to an earlier one. Updates install through WordPress.", "jkd-toolkit"),
        hint: kbUrl ? { url: kbUrl } : void 0
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Tabs, { value: tab, onValueChange: setTab, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(TabsList, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(TabsTrigger, { value: "changelog", children: __("Changelog", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(TabsTrigger, { value: "updates", className: cn("gap-1.5", envatoLimited), children: [
          envatoLimited,
          __("Updates", "jkd-toolkit")
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(TabsTrigger, { value: "rollback", className: cn("gap-1.5", (gated || envatoLimited) && LOCKED_TAB), children: [
          (gated || envatoLimited) && /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 12, "aria-hidden": true }),
          __("Rollback", "jkd-toolkit")
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(TabsContent, { value: "updates", children: hasVersionControl ? /* @__PURE__ */ jsxRuntimeExports.jsx(LicenseGate, { feature: "updates", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(RequirementsAlert, { feature: "updates", className: "max-w-card-action" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          UpdatesCard,
          {
            themeLabel,
            pluginLabel
          }
        )
      ] }) }) : (
        // JKD Theme Companion: native wordpress.org updates for the theme + Lite, with
        // the Pro companion as a gated upsell.
        /* @__PURE__ */ jsxRuntimeExports.jsx(NativeUpdatesTab, { themeLabel, pluginLabel })
      ) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(TabsContent, { value: "changelog", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-w-card-action space-y-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          ToggleGroup,
          {
            type: "single",
            value: source,
            onValueChange: (v) => v && setSource(v),
            className: "justify-start",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(ToggleGroupItem, { value: "theme", children: themeLabel }),
              liteActive && /* @__PURE__ */ jsxRuntimeExports.jsx(ToggleGroupItem, { value: "lite", children: __("JKD Theme Companion", "jkd-toolkit") }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(ToggleGroupItem, { value: "pro", className: "gap-1.5", children: [
                gated && /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 12, "aria-hidden": true }),
                pluginLabel
              ] })
            ]
          }
        ),
        proLocked ? (
          /* Pro changelog locked: upgrade screen (freemium / wp.org theme) or
             activate-license screen (bundled, unlicensed), via the unified gate. */
          /* @__PURE__ */ jsxRuntimeExports.jsx(FeatureGate, { feature: "version-control" })
        ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: source === "lite" ? __("From the JKD Theme Companion plugin.", "jkd-toolkit") : formattedRefreshedAt ? sprintf(__("Last updated: %s", "jkd-toolkit"), formattedRefreshedAt) : __("Recent release notes", "jkd-toolkit") }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
              !listLoading && !listError && sourceVersions.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
                ChangelogPagination,
                {
                  page,
                  totalPages,
                  onChange: setPage
                }
              ),
              source !== "lite" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                Button,
                {
                  size: "sm",
                  onClick: () => {
                    if (rateLimit("changelog-refresh")) refreshChangelog();
                  },
                  disabled: changelogRefreshing || listLoading,
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      RefreshCw,
                      {
                        size: 14,
                        className: changelogRefreshing ? "animate-spin" : ""
                      }
                    ),
                    changelogRefreshing ? __("Refreshing...", "jkd-toolkit") : __("Refresh", "jkd-toolkit")
                  ]
                }
              )
            ] })
          ] }),
          listLoading && /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "py-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "divide-y divide-border", children: [1, 2, 3].map((i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 px-4 py-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "size-4 rounded" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-4 w-16" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-4 w-6 rounded-full" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "ml-auto h-3 w-24" })
          ] }, i)) }) }),
          !listLoading && listError && /* @__PURE__ */ jsxRuntimeExports.jsx(ErrorState, { message: listError, onRetry: retryList }),
          !listLoading && !listError && sourceVersions.length === 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
            EmptyState,
            {
              description: source === "lite" ? __("No release notes for JKD Theme Companion yet.", "jkd-toolkit") : __("No release notes yet. Refresh to load them.", "jkd-toolkit")
            }
          ),
          !listLoading && !listError && sourceVersions.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "py-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "divide-y divide-border", children: visibleVersions.map((version, index) => {
              const vid = versionId(version);
              const expanded = isExpanded(vid);
              const count = version.entries.length;
              return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: () => toggleVersion(vid),
                    "aria-expanded": expanded,
                    className: cn(
                      "group flex w-full items-center gap-2.5 px-4 py-3 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                      // Active state persists while open (no hover needed).
                      expanded && "bg-muted/50"
                    ),
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        ChevronRight,
                        {
                          size: 16,
                          className: cn(
                            "shrink-0 text-muted-foreground transition-transform duration-200",
                            expanded && "rotate-90"
                          ),
                          "aria-hidden": true
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-base font-semibold tabular-nums text-foreground", children: [
                        "v",
                        version.version
                      ] }),
                      page === 1 && index === 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "brand", size: "sm", children: __("Latest", "jkd-toolkit") }),
                      count > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs tabular-nums text-muted-foreground", children: sprintf(_n("%d change", "%d changes", count, "jkd-toolkit"), count) }),
                      version.date && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ml-auto shrink-0 text-xs text-muted-foreground", children: version.date })
                    ]
                  }
                ),
                expanded && // One row per change type, ruled apart, so a release
                // reads as sections rather than one grey run of text.
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "divide-y divide-border/70 border-t border-border", children: groupEntries(version.entries).map(([type, items]) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "grid grid-cols-1 gap-2 px-4 py-3.5 @md/page:grid-cols-[8.5rem_1fr] @md/page:gap-4",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { children: /* @__PURE__ */ jsxRuntimeExports.jsx(ChangelogTypeBadge, { type }) }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "m-0 min-w-0 list-none space-y-2 p-0", children: items.map((desc, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex gap-2.5 text-sm leading-snug text-foreground", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": true, className: "mt-[0.45rem] size-1.5 shrink-0 rounded-full bg-muted-foreground/40" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: desc })
                      ] }, idx)) })
                    ]
                  },
                  type
                )) })
              ] }, vid);
            }) }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              ChangelogPagination,
              {
                page,
                totalPages,
                onChange: setPage,
                className: "justify-center"
              }
            )
          ] })
        ] })
      ] }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(TabsContent, { value: "rollback", children: hasVersionControl ? /* @__PURE__ */ jsxRuntimeExports.jsx(LicenseGate, { feature: "rollback", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        RollbackCard,
        {
          themeLabel,
          pluginLabel
        }
      ) }) : /* @__PURE__ */ jsxRuntimeExports.jsx(FeatureGate, { feature: "rollback" }) })
    ] })
  ] });
}
const VersionControlPage$1 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: VersionControlPage
}, Symbol.toStringTag, { value: "Module" }));
export {
  ErrorState as E,
  Input as I,
  Label as L,
  RequirementsAlert as R,
  ToggleGroup as T,
  UpgradeButton as U,
  VersionControlPage$1 as V,
  EnvatoLimitNotice as a,
  ToggleGroupItem as b,
  useTabParam as c,
  Tabs as d,
  TabsList as e,
  TabsTrigger as f,
  TabsContent as g,
  LicenseGate as h,
  inputBaseClass as i,
  useEnvatoLimit as u
};
