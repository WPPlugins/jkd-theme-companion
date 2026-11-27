const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./module-announcements-WqdNpcGm.js","./vendor-react-B05Tu29I.js","./host-runtime-Cz65F_L8.js","./module-upgrade-Bw0Che5E.js","./vendor-icons-Dx3hJlRj.js","./vendor-query-BbOu8xYd.js","./module-dashboard-CmCKk8Ox.js","./vendor-radix-WY0W6de4.js","./vendor-style-utils-BlsH02dj.js","./vendor-state-BfDyFebf.js","./module-changelog-3d85E5Qs.js","./module-preferences-BYcf65yk.js","./module-integrations-Hzo-pfYC.js","./module-demo-import-D-MYsvqU.js","./module-tools-BEvoYDTq.js","./module-info-BCLtgEaZ.js","./module-notifications-SapZHzje.js","./module-fonts-library-6BzMaP9_.js","./module-ai-FyiH9uDD.js"])))=>i.map(i=>d[i]);
import { j as jsxRuntimeExports, e as NavLink, r as reactExports, f as useNavigate, L as Link, d as useLocation, O as Outlet, h as useRouteError, i as isRouteErrorResponse, N as Navigate, k as createHashRouter, R as React, l as clientExports, m as RouterProvider } from "./vendor-react-B05Tu29I.js";
import { a as useQuery, b as useQueryClient, u as useMutation, Q as QueryClient, c as QueryClientProvider } from "./vendor-query-BbOu8xYd.js";
import { r as resolveIcon, d as cn, u as useAppStore, b as apiFetchData, w as getSubPageScopes, x as SCOPE_DASHBOARD, y as SCOPE_FONTS, z as SCOPE_DEMO_IMPORT, _ as __vitePreload, B as Button, G as useActiveSubPage, H as BrandHeader, a as apiFetch, j as jkdToast, S as Skeleton, C as Card, c as CardContent, F as FeatureGate, I as Toaster$1, v as TooltipProvider } from "./module-upgrade-Bw0Che5E.js";
import { s as sprintf, _ as __, g as getExtensions } from "./host-runtime-Cz65F_L8.js";
import { B as Badge, u as useProLock, A as Alert, a as AlertTitle, b as AlertDescription, C as CompanionAlert, e as ProActivateAlert, U as UtilityRail } from "./module-dashboard-CmCKk8Ox.js";
import { u as useNotifications } from "./module-notifications-SapZHzje.js";
import { aT as Lock, t as Search, b2 as ArrowUpRight, au as Sparkles, s as Menu, X, v as TriangleAlert, a5 as RefreshCw, aX as ArrowLeft, b3 as CircleAlert, L as LoaderCircle, I as Info, aR as Check } from "./vendor-icons-Dx3hJlRj.js";
import { O as OverlayModal } from "./module-announcements-WqdNpcGm.js";
import "./vendor-radix-WY0W6de4.js";
import "./vendor-style-utils-BlsH02dj.js";
import "./vendor-state-BfDyFebf.js";
import "./module-changelog-3d85E5Qs.js";
function outboundUrl(href, content) {
  var _a, _b;
  let url;
  try {
    url = new URL(href, window.location.href);
  } catch {
    return href;
  }
  if (!/^https?:$/.test(url.protocol) || url.origin === window.location.origin || url.searchParams.has("utm_source")) {
    return href;
  }
  const data = window.__JKD_TOOLKIT__;
  const area = window.location.hash.replace(/^#\/?/, "").split(/[/?]/)[0] || "dashboard";
  const upgrade = [(_a = data == null ? void 0 : data.upgradeCta) == null ? void 0 : _a.url, (_b = data == null ? void 0 : data.upgradeCta) == null ? void 0 : _b.direct_url].filter(Boolean).map((u) => String(u).split("?")[0]);
  url.searchParams.set("utm_source", "jkd-toolkit");
  url.searchParams.set("utm_medium", "wp-admin");
  url.searchParams.set("utm_content", content || area);
  if ((data == null ? void 0 : data.theme_base_name) || (data == null ? void 0 : data.theme_name)) {
    url.searchParams.set("utm_term", String(data.theme_base_name || data.theme_name).toLowerCase());
  }
  if (upgrade.includes(`${url.origin}${url.pathname}`)) {
    url.searchParams.set("utm_campaign", "upgrade");
  }
  return url.toString();
}
function installOutboundTracking() {
  const onClick = (e) => {
    var _a, _b, _c;
    const a = (_b = (_a = e.target) == null ? void 0 : _a.closest) == null ? void 0 : _b.call(_a, "a[href]");
    if (!a || a.hasAttribute("data-no-utm") || !a.closest("#jkd-toolkit-app, [data-jkd-outbound]")) return;
    const next = outboundUrl(a.href, (_c = a.closest("[data-utm-content]")) == null ? void 0 : _c.dataset.utmContent);
    if (next !== a.href) a.href = next;
  };
  document.addEventListener("click", onClick, true);
  document.addEventListener("auxclick", onClick, true);
}
function isNavItemListed(item, availableModules) {
  if (item.gated) return true;
  return !(item.requires && availableModules[item.requires] === false);
}
const ITEM_PADDING_X = "px-[10px]";
const ICON_SIZE = 18;
function isItemAccessible(item, ctx) {
  if (!item.gated) return true;
  const modulePresent = !item.requires || ctx.availableModules[item.requires] === true;
  return modulePresent && (!item.requiresLicense || !ctx.showLock);
}
function renderScopedNavItem(item, ctx) {
  const Icon = resolveIcon(item.iconName);
  const accessible = isItemAccessible(item, {
    showLock: ctx.showLock,
    availableModules: ctx.availableModules
  });
  if (!accessible) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
      NavLink,
      {
        to: item.to,
        end: item.end,
        className: ({ isActive }) => cn(
          ctx.itemBaseClasses,
          // Dimmed + gray resting register read as "locked"; brand hover/active
          // matches a normal item so entering the gate never shifts the palette.
          "opacity-60",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
          isActive ? "bg-brand/10 text-brand font-medium before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:w-[3px] before:h-5 before:bg-brand before:rounded-r-full" : "text-gray-400 hover:text-brand hover:bg-brand/5"
        ),
        "aria-label": sprintf(
          /* translators: %s: feature label */
          __("%s (locked)", "jkd-toolkit"),
          item.label
        ),
        title: sprintf(
          /* translators: %s: feature label */
          __("%s - locked", "jkd-toolkit"),
          item.label
        ),
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { size: ICON_SIZE, className: "flex-shrink-0" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(SidebarLabel, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "flex-1 truncate", children: item.label }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(LockPadlock, {})
          ] })
        ]
      },
      item.id
    );
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    NavLink,
    {
      to: item.to,
      end: item.end,
      className: ({ isActive }) => cn(
        ctx.itemBaseClasses,
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
        isActive ? "bg-brand/10 text-brand font-medium before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:w-[3px] before:h-5 before:bg-brand before:rounded-r-full" : "text-gray-500 hover:text-brand hover:bg-brand/5"
      ),
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { size: ICON_SIZE, className: "flex-shrink-0" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(SidebarLabel, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "flex-1 truncate", children: item.label }),
          item.badge && item.badge > 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(
            Badge,
            {
              variant: "default",
              size: "sm",
              className: "ml-auto flex-shrink-0 min-w-5 justify-center rounded-full border-transparent px-1.5 shadow-none tabular-nums",
              children: item.badge
            }
          ) : null,
          item.trailing ? /* @__PURE__ */ jsxRuntimeExports.jsx(item.trailing, {}) : null
        ] })
      ]
    },
    item.id
  );
}
function SidebarLabel({ children }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "flex items-center gap-2 flex-1 min-w-0 whitespace-nowrap", children });
}
function LockPadlock() {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "span",
    {
      className: "ml-auto inline-flex items-center flex-shrink-0",
      title: __("License required to use this feature", "jkd-toolkit"),
      "aria-hidden": "true",
      children: /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 14 })
    }
  );
}
function SidebarSection({
  title,
  children,
  showLabel = true,
  isFirst = false
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: cn(!isFirst && "pt-4 mt-3 border-t border-gray-100"), children: [
    showLabel && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "px-3 text-2xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5 block whitespace-nowrap", children: title }),
    children
  ] });
}
const themeOptionsGroup = () => __("Theme Options", "jkd-toolkit");
const customizerGroup = () => __("Customizer", "jkd-toolkit");
function buildThemeOptionsEntries(schema) {
  const out = [];
  for (const section of schema) {
    for (const page of section.pages) {
      const visibleTabs = (page.tabs ?? []).filter((t) => t.groups.length > 0);
      const hasTabs = visibleTabs.length > 0;
      const pageRoute = hasTabs ? `/theme-options/${page.id}/${visibleTabs[0].id}` : `/theme-options/${page.id}`;
      out.push({
        id: `to:page:${page.id}`,
        label: page.label,
        group: themeOptionsGroup(),
        to: pageRoute,
        icon: page.icon
      });
      const groupRefs = hasTabs ? visibleTabs.flatMap((t) => t.groups.map((g) => ({ g, tabId: t.id }))) : (page.groups ?? []).map((g) => ({ g, tabId: void 0 }));
      for (const { g, tabId } of groupRefs) {
        const route = tabId ? `/theme-options/${page.id}/${tabId}` : pageRoute;
        const groupRoute = `${route}?group=${encodeURIComponent(g.id)}`;
        out.push({
          id: `to:group:${page.id}:${g.id}`,
          label: g.label,
          group: themeOptionsGroup(),
          to: groupRoute,
          icon: page.icon,
          subtitle: page.label,
          deep: true
        });
        for (const control of g.controls) {
          if (!control.label) continue;
          out.push({
            id: `to:ctrl:${page.id}:${control.id}`,
            label: control.label,
            group: themeOptionsGroup(),
            to: `${groupRoute}&control=${encodeURIComponent(control.id)}`,
            icon: page.icon,
            subtitle: page.label,
            deep: true
          });
        }
      }
    }
  }
  return out;
}
function SearchOverlay({
  open,
  onOpenChange
}) {
  const [query, setQuery] = reactExports.useState("");
  const [activeIndex, setActiveIndex] = reactExports.useState(0);
  const listRef = reactExports.useRef(null);
  const navigate = useNavigate();
  const availableModules = useAppStore((s) => s.availableModules);
  const themeOptionsEmpty = useAppStore((s) => s.themeOptionsEmpty);
  const disabledModules = useAppStore((s) => s.disabledModules);
  const customizerPages = useAppStore((s) => s.customizerPages);
  const showLock = false;
  const { data: themeOptions } = useQuery({
    queryKey: ["themeOptions"],
    queryFn: () => apiFetchData("theme-options/schema", void 0, __("Failed to load theme options.", "jkd-toolkit")),
    enabled: open,
    staleTime: 5 * 60 * 1e3
  });
  reactExports.useEffect(() => {
    if (!open) setQuery("");
  }, [open]);
  const entries = reactExports.useMemo(() => {
    var _a, _b, _c, _d;
    const base = [];
    for (const scope of getSubPageScopes()) {
      const groupLabel = ((_a = scope.header) == null ? void 0 : _a.title) ?? scope.id.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
      for (const item of scope.items) {
        if (item.requires && disabledModules.includes(item.requires)) continue;
        if (!isNavItemListed(item, availableModules)) continue;
        const moduleAbsent = !!item.requires && availableModules[item.requires] !== true;
        base.push({
          id: `nav:${scope.id}:${item.id}`,
          label: item.label,
          group: groupLabel,
          to: item.to,
          icon: item.iconName,
          locked: !!item.gated && (moduleAbsent || !!item.requiresLicense && showLock)
        });
      }
    }
    if (availableModules.upgrade === true) {
      base.push({
        id: "upgrade",
        label: __("Upgrade", "jkd-toolkit"),
        group: ((_c = (_b = getSubPageScopes().find((sc) => sc.id === SCOPE_DASHBOARD)) == null ? void 0 : _b.header) == null ? void 0 : _c.title) ?? "Dashboard",
        to: "/upgrade",
        icon: "Crown",
        keywords: "pro compare free vs pro pricing"
      });
    }
    for (const page of customizerPages) {
      base.push({
        id: `customizer:${page.id}`,
        label: page.title,
        group: customizerGroup(),
        to: "",
        href: page.url,
        icon: page.icon || "Paintbrush",
        keywords: page.description
      });
    }
    const themeOptionsPresent = availableModules.theme_options === true && !themeOptionsEmpty;
    if (themeOptionsPresent) {
      base.push({
        id: "to:advanced",
        label: __("Advanced", "jkd-toolkit"),
        group: themeOptionsGroup(),
        to: "/theme-options/advanced",
        icon: "Settings",
        keywords: "reset import export danger zone advanced maintenance system",
        locked: showLock
      });
      if ((_d = themeOptions == null ? void 0 : themeOptions.schema) == null ? void 0 : _d.length) {
        base.push(
          ...buildThemeOptionsEntries(themeOptions.schema).map((e) => ({ ...e, locked: showLock }))
        );
      }
    }
    return base;
  }, [themeOptions, availableModules, themeOptionsEmpty, disabledModules, showLock, customizerPages]);
  const filtered = reactExports.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.filter((e) => !e.deep);
    return entries.filter(
      (e) => {
        var _a, _b;
        return e.label.toLowerCase().includes(q) || e.group.toLowerCase().includes(q) || ((_a = e.subtitle) == null ? void 0 : _a.toLowerCase().includes(q)) || ((_b = e.keywords) == null ? void 0 : _b.toLowerCase().includes(q));
      }
    );
  }, [entries, query]);
  const grouped = reactExports.useMemo(() => {
    const scopeLabel = (id) => {
      var _a;
      const scope = getSubPageScopes().find((s) => s.id === id);
      return ((_a = scope == null ? void 0 : scope.header) == null ? void 0 : _a.title) ?? id.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    };
    const order = [
      scopeLabel(SCOPE_DASHBOARD),
      themeOptionsGroup(),
      customizerGroup(),
      scopeLabel(SCOPE_FONTS),
      scopeLabel(SCOPE_DEMO_IMPORT)
    ];
    const rank = (group) => {
      const i = order.indexOf(group);
      return i === -1 ? order.length : i;
    };
    const map = /* @__PURE__ */ new Map();
    for (const e of filtered) {
      const list = map.get(e.group) ?? [];
      list.push(e);
      map.set(e.group, list);
    }
    return [...map.entries()].map(([group, list]) => [
      group,
      [...list].sort((a, b) => (a.locked ? 1 : 0) - (b.locked ? 1 : 0))
    ]).sort((a, b) => rank(a[0]) - rank(b[0]));
  }, [filtered]);
  const flat = reactExports.useMemo(() => grouped.flatMap(([, list]) => list), [grouped]);
  reactExports.useEffect(() => {
    setActiveIndex(0);
  }, [query, flat.length]);
  reactExports.useEffect(() => {
    var _a, _b;
    (_b = (_a = listRef.current) == null ? void 0 : _a.querySelector('[data-active="true"]')) == null ? void 0 : _b.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);
  const onInputKeyDown = (e) => {
    if (flat.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % flat.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + flat.length) % flat.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const entry = flat[activeIndex];
      if (!entry) return;
      onOpenChange(false);
      if (entry.href) window.location.assign(entry.href);
      else navigate(entry.to);
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    OverlayModal,
    {
      open,
      onOpenChange,
      ariaLabel: __("Search", "jkd-toolkit"),
      align: "top",
      panelClassName: "max-w-xl",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "group border-b border-border px-4 py-2", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative flex items-center", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Search,
            {
              size: 18,
              className: "pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-foreground",
              "aria-hidden": true
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "input",
            {
              autoFocus: true,
              value: query,
              onChange: (e) => setQuery(e.target.value),
              onKeyDown: onInputKeyDown,
              placeholder: __("Search pages, settings, actions...", "jkd-toolkit"),
              className: "w-full bg-transparent pl-7 pr-11 text-sm outline-none placeholder:text-muted-foreground"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("kbd", { className: "pointer-events-none absolute right-0 top-1/2 inline-flex h-5 -translate-y-1/2 select-none items-center rounded-md bg-muted px-1.5 text-xs font-medium leading-none text-muted-foreground", children: "esc" })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { ref: listRef, className: "max-h-[60vh] overflow-y-auto p-2", children: [
          grouped.length === 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "px-3 py-6 text-center text-sm text-muted-foreground", children: sprintf(
            /* translators: %s: search query entered by the user */
            __('No matches for "%s"', "jkd-toolkit"),
            query
          ) }),
          grouped.map(([group, list]) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-1 last:mb-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "px-2 pb-1 pt-2 text-sm font-normal text-muted-foreground", children: group }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "m-0 flex list-none flex-col gap-1 p-0", children: list.map((entry) => {
              const Icon = resolveIcon(entry.icon ?? "");
              const index = flat.indexOf(entry);
              const active = index === activeIndex;
              return /* @__PURE__ */ jsxRuntimeExports.jsx("li", { className: "m-0", children: (() => {
                const rowProps = {
                  onClick: () => onOpenChange(false),
                  onMouseEnter: () => setActiveIndex(index),
                  "data-active": active,
                  className: cn(
                    "flex items-center gap-2.5 rounded-lg px-2 py-1 text-sm text-foreground transition-colors",
                    active && "bg-accent text-accent-foreground"
                  )
                };
                const body = /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { size: 16, className: "shrink-0 text-muted-foreground", "aria-hidden": true }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "min-w-0 flex-1 truncate", children: entry.label }),
                  entry.subtitle && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "shrink-0 truncate text-xs text-muted-foreground", children: entry.subtitle }),
                  entry.locked && /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 14, className: "shrink-0 text-muted-foreground", "aria-hidden": true }),
                  entry.href && /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowUpRight, { size: 14, className: "shrink-0 text-muted-foreground", "aria-hidden": true })
                ] });
                return entry.href ? /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: entry.href, ...rowProps, children: body }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: entry.to, ...rowProps, children: body });
              })() }, entry.id);
            }) })
          ] }, group))
        ] })
      ]
    }
  );
}
const launchers = /* @__PURE__ */ Object.assign({
  "/packages/base/module-announcements/resources/js/sidebar-actions/WhatsNewLauncher.tsx": () => __vitePreload(() => import("./module-announcements-WqdNpcGm.js").then((n) => n.W), true ? __vite__mapDeps([0,1,2,3,4,5,6,7,8,9]) : void 0, import.meta.url)
});
const launcherComponents = Object.entries(launchers).sort(([a], [b]) => a.localeCompare(b)).map(([path, loader]) => ({
  path,
  Component: reactExports.lazy(loader)
}));
function ActionButtonsBlock() {
  const [searchOpen, setSearchOpen] = reactExports.useState(false);
  reactExports.useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "/") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-stretch gap-2 px-3 pb-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        Button,
        {
          type: "button",
          variant: "field",
          onClick: () => setSearchOpen(true),
          className: "group flex-1 justify-start gap-2 pl-2.5 pr-2 font-normal text-muted-foreground",
          "aria-label": __("Open search", "jkd-toolkit"),
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { size: 15, className: "shrink-0", "aria-hidden": true }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "flex-1 truncate", children: __("Search...", "jkd-toolkit") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("kbd", { className: "hidden h-5 shrink-0 select-none items-center border-0 bg-transparent p-0 text-[11px] font-medium leading-none tracking-tight text-muted-foreground shadow-none transition-colors group-hover:text-foreground sm:inline-flex", children: "⌘/" })
          ]
        }
      ),
      launcherComponents.map(({ path, Component }) => /* @__PURE__ */ jsxRuntimeExports.jsx(reactExports.Suspense, { fallback: null, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Component, {}) }, path))
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SearchOverlay, { open: searchOpen, onOpenChange: setSearchOpen })
  ] });
}
function Sidebar() {
  const { availableModules } = useAppStore();
  const scope = useActiveSubPage();
  const showLock = false;
  const { unread } = useNotifications();
  const itemBaseClasses = cn(
    "flex items-center gap-2.5 rounded-lg text-sm py-[7px] transition-colors duration-200 relative",
    ITEM_PADDING_X
  );
  const visibleScopeItems = scope.items.filter((item) => isNavItemListed(item, availableModules));
  const orderCtx = { showLock, availableModules };
  const orderedScopeItems = [
    ...visibleScopeItems.filter((item) => isItemAccessible(item, orderCtx)),
    ...visibleScopeItems.filter((item) => !isItemAccessible(item, orderCtx))
  ];
  const wantsThemeOptionsSchema = scope.dynamicSection === "theme-options-schema" && availableModules.theme_options === true;
  const ThemeOptionsSchemaNav = getExtensions().themeOptionsSchemaNav;
  const customizerPages = useAppStore((s) => s.customizerPages);
  const showCustomizerFallback = scope.dynamicSection === "theme-options-schema" && customizerPages.length > 0;
  const customizerFallback = showCustomizerFallback ? /* @__PURE__ */ jsxRuntimeExports.jsx(
    ThemeOptionsCustomizerFallback,
    {
      pages: customizerPages,
      itemBaseClasses
    }
  ) : null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("aside", { className: "flex flex-col min-h-0 flex-1 w-[260px] bg-white rounded-lg shadow-sm relative z-20 overflow-hidden", "aria-label": __("Theme navigation", "jkd-toolkit"), children: [
    scope.header ? /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarContextHeader, { header: scope.header }) : /* @__PURE__ */ jsxRuntimeExports.jsx(BrandHeader, { className: "px-3 py-2 border-b border-gray-100" }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("nav", { className: "flex-1 p-[10px] flex flex-col gap-px overflow-x-hidden", "aria-label": __("Theme pages", "jkd-toolkit"), children: [
      orderedScopeItems.map(
        (item) => renderScopedNavItem(
          item.id === "notifications" ? { ...item, badge: unread } : item,
          {
            itemBaseClasses,
            showLock,
            availableModules
          }
        )
      ),
      wantsThemeOptionsSchema && ThemeOptionsSchemaNav ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        ThemeOptionsSchemaNav,
        {
          showLock,
          itemBaseClasses,
          customizerSlot: customizerFallback
        }
      ) : customizerFallback
    ] }),
    (() => {
      const Dock = getExtensions().sidebarDock;
      return Dock ? /* @__PURE__ */ jsxRuntimeExports.jsx(Dock, {}) : null;
    })(),
    /* @__PURE__ */ jsxRuntimeExports.jsx(ActionButtonsBlock, {}),
    (() => {
      const Cta = getExtensions().sidebarCta;
      return Cta ? /* @__PURE__ */ jsxRuntimeExports.jsx(Cta, {}) : null;
    })()
  ] });
}
function ThemeOptionsCustomizerFallback({
  pages,
  itemBaseClasses
}) {
  const { reason, lockHref } = useProLock();
  const proPlugin = useAppStore((s) => s.proPlugin);
  const themeOptionsActive = useAppStore((s) => s.availableModules.theme_options === true);
  const proInstalled = (proPlugin == null ? void 0 : proPlugin.state) === "installed" && !!proPlugin.activate_url;
  let ctaLabel;
  let ctaHref;
  let ctaExternal = false;
  if (reason === "companion") {
    if (proInstalled) {
      ctaLabel = __("Activate the Pro plugin", "jkd-toolkit");
      ctaHref = proPlugin.activate_url;
      ctaExternal = true;
    } else {
      ctaLabel = __("Install the Pro plugin", "jkd-toolkit");
      ctaHref = lockHref;
    }
  } else if (reason === "license") {
    ctaLabel = __("Activate your license", "jkd-toolkit");
    ctaHref = lockHref;
  } else {
    ctaLabel = __("Upgrade to Pro", "jkd-toolkit");
    ctaHref = lockHref;
  }
  const ctaClass = "mt-1.5 flex w-fit items-center font-medium text-primary hover:underline";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    !themeOptionsActive && /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { variant: "brand", icon: Sparkles, className: "mt-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(AlertTitle, { children: __("Unlock the full editor", "jkd-toolkit") }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(AlertDescription, { children: [
        __("It's a Pro feature. Meanwhile, you can tweak the essentials in the Customizer below.", "jkd-toolkit"),
        ctaExternal ? /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: ctaHref, className: ctaClass, children: ctaLabel }) : /* @__PURE__ */ jsxRuntimeExports.jsx(NavLink, { to: ctaHref, className: ctaClass, children: ctaLabel })
      ] })
    ] }),
    pages.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(SidebarSection, { title: __("Customizer", "jkd-toolkit"), showLabel: true, isFirst: false, children: pages.map((p) => {
      const Icon = resolveIcon(p.icon || "Paintbrush");
      return /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "a",
        {
          href: p.url,
          className: cn(itemBaseClasses, "text-gray-500 hover:text-brand hover:bg-brand/5"),
          title: p.description || p.title,
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { size: ICON_SIZE, className: "flex-shrink-0" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(SidebarLabel, { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "flex-1 truncate", children: p.title }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowUpRight, { size: 14, className: "ml-auto flex-shrink-0 text-gray-400", "aria-hidden": "true" })
            ] })
          ]
        },
        p.id
      );
    }) })
  ] });
}
function SidebarContextHeader({
  header
}) {
  const Icon = resolveIcon(header.iconName);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 px-3 py-2 border-b border-gray-100 overflow-hidden", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex size-8 flex-shrink-0 items-center justify-center rounded-lg bg-gray-50 text-gray-500", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { size: 16, "aria-hidden": "true" }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-gray-900 text-[14px] font-semibold block leading-tight whitespace-nowrap truncate", children: header.title }),
      header.description && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-gray-400 text-xs block leading-tight whitespace-nowrap truncate mt-px", children: header.description })
    ] })
  ] });
}
function internalPath(url, current) {
  const hash = url.indexOf("#/");
  if (hash < 0) return null;
  const here = new URL(current);
  const target = new URL(url.slice(0, hash) || current, current);
  const same = target.origin === here.origin && target.pathname === here.pathname && target.searchParams.get("page") === here.searchParams.get("page");
  return same ? url.slice(hash + 1) : null;
}
function NoticeBar({ notices, onDismiss }) {
  const { pathname } = useLocation();
  const visible = notices.filter((notice) => {
    const path = notice.action_url ? internalPath(notice.action_url, window.location.href) : null;
    return !path || !(pathname === path || pathname.startsWith(path + "/"));
  });
  if (visible.length === 0) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2", children: visible.map((notice) => {
    const dismissable = notice.dismissable !== false;
    const Icon = notice.icon ? resolveIcon(notice.icon) : void 0;
    const linkClass = "ml-2 font-medium";
    const path = notice.action_url ? internalPath(notice.action_url, window.location.href) : null;
    const label = notice.action_label || __("View", "jkd-toolkit");
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      Alert,
      {
        variant: notice.type,
        icon: Icon,
        dismissable,
        onDismiss: dismissable ? () => onDismiss(notice.id) : void 0,
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-sm", children: [
          notice.message,
          path ? /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: path, className: linkClass, children: label }) : notice.action_url ? /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: notice.action_url, className: linkClass, children: label }) : null
        ] })
      },
      notice.id
    );
  }) });
}
function useNotices() {
  const queryClient2 = useQueryClient();
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["notices"],
    queryFn: async () => {
      const response = await apiFetch("notices");
      if (!response.success) {
        return [];
      }
      return response.data.notices;
    }
  });
  const dismissMutation = useMutation({
    mutationFn: (id) => apiFetch("notices/dismiss", {
      method: "POST",
      body: JSON.stringify({ notice_id: id })
    }),
    onMutate: async (id) => {
      const previous = queryClient2.getQueryData(["notices"]);
      queryClient2.setQueryData(
        ["notices"],
        (old) => (old == null ? void 0 : old.filter((n) => n.id !== id)) ?? []
      );
      return { previous };
    },
    onError: (_err, _id, context) => {
      if ((context == null ? void 0 : context.previous) !== void 0) {
        queryClient2.setQueryData(["notices"], context.previous);
      }
      jkdToast({ type: "error", message: __("Could not dismiss - please try again.", "jkd-toolkit") });
    },
    onSettled: () => queryClient2.invalidateQueries({ queryKey: ["notices"] })
  });
  return {
    notices: data ?? [],
    loading: isLoading,
    dismiss: dismissMutation.mutate,
    refetch
  };
}
function syncWpAdminMenuActive(scope) {
  const submenu = document.querySelector("#toplevel_page_jkd-toolkit .wp-submenu");
  if (!submenu) return;
  const targetSlug = scope.id === SCOPE_DASHBOARD ? "jkd-toolkit" : `jkd-toolkit-${scope.id}`;
  submenu.querySelectorAll("li.current").forEach((li) => li.classList.remove("current"));
  const exactSelector = targetSlug === "jkd-toolkit" ? 'a[href*="page=jkd-toolkit"]:not([href*="page=jkd-toolkit-"])' : `a[href*="page=${targetSlug}"]`;
  const anchor = submenu.querySelector(exactSelector);
  if (!anchor) return;
  const parentLi = anchor.closest("li");
  if (parentLi) parentLi.classList.add("current");
}
function AppLayout() {
  const { sidebarMobileOpen, setSidebarMobileOpen, railOpen, setRailOpen } = useAppStore();
  const { notices, loading: noticesLoading, dismiss } = useNotices();
  const { banner: notificationBanners, loading: notificationsLoading, dismissBanner } = useNotifications();
  const topNotices = [...notices, ...notificationBanners];
  const handleNoticeDismiss = (id) => {
    if (notificationBanners.some((b) => b.id === id)) {
      dismissBanner(id);
    } else {
      dismiss(id);
    }
  };
  const location = useLocation();
  reactExports.useEffect(() => {
    setSidebarMobileOpen(false);
    setRailOpen(false);
  }, [location.pathname, setSidebarMobileOpen, setRailOpen]);
  reactExports.useEffect(() => {
    if (!railOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setRailOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [railOpen, setRailOpen]);
  const scope = useActiveSubPage();
  reactExports.useEffect(() => {
    syncWpAdminMenuActive(scope);
  }, [scope]);
  const feedsLoading = noticesLoading || notificationsLoading;
  const hasTopMessages = topNotices.length > 0;
  const showRail = !scope.hideRail;
  const PromoBar = getExtensions().promoBar;
  const pageOutlet = /* @__PURE__ */ jsxRuntimeExports.jsx(
    reactExports.Suspense,
    {
      fallback: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-10 w-64" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-64 w-full" })
      ] }),
      children: /* @__PURE__ */ jsxRuntimeExports.jsx(Outlet, {})
    }
  );
  return (
    // The outer frame is transparent so the native WP admin page background
    // (grey #f0f0f1, painted on #wpbody-content in app.css) shows through the
    // padding gap - the sidebar and content render as two rounded panels
    // floating on standard WP chrome (no borders; the colour contrast +
    // shadow does the separation).
    //
    // PromoBar sits OUTSIDE the flex frame as the very first child of the
    // SPA mount, so it spans the full jkd-toolkit-App width above the sidebar
    // and content (also above WP native notices, which live above #jkd-toolkit-app).
    /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      PromoBar ? /* @__PURE__ */ jsxRuntimeExports.jsx(PromoBar, {}) : null,
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-stretch gap-2 p-2 sm:gap-4 sm:p-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            id: "jkd-toolkit-sidebar",
            className: "hidden lg:flex flex-col flex-shrink-0 self-start sticky top-[calc(var(--wp-admin--admin-bar--height,32px)_+_0.5rem)] min-h-[calc(100vh_-_var(--wp-admin--admin-bar--height,32px)_-_2rem_-_32px)]",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Sidebar, {})
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0 flex flex-col rounded-lg bg-white shadow-sm min-h-[calc(100vh_-_var(--wp-admin--admin-bar--height,32px)_-_2rem_-_32px)]", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "lg:hidden flex items-center gap-1.5 px-2 py-2 border-b border-gray-100 bg-white rounded-t-lg", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                onClick: () => setSidebarMobileOpen(true),
                className: "shrink-0 p-2 rounded-lg hover:bg-gray-100 text-gray-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                "aria-label": __("Open navigation", "jkd-toolkit"),
                "aria-expanded": sidebarMobileOpen,
                "aria-controls": "jkd-toolkit-mobile-sidebar",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Menu, { size: 20, "aria-hidden": "true" })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(BrandHeader, { className: "min-w-0 flex-1 pr-2" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("main", { className: "flex-1 flex flex-col", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-1 flex-col p-5 space-y-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(CompanionAlert, {}),
            /* @__PURE__ */ jsxRuntimeExports.jsx(ProActivateAlert, {}),
            feedsLoading || hasTopMessages ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2", children: feedsLoading ? /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-9 w-full rounded-lg" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(NoticeBar, { notices: topNotices, onDismiss: handleNoticeDismiss }) }) : null,
            pageOutlet
          ] }) })
        ] }),
        showRail && /* @__PURE__ */ jsxRuntimeExports.jsx(
          "aside",
          {
            className: "hidden xl:flex flex-col flex-shrink-0 self-start w-[300px] sticky top-[calc(var(--wp-admin--admin-bar--height,32px)_+_0.5rem)] min-h-[calc(100vh_-_var(--wp-admin--admin-bar--height,32px)_-_2rem_-_32px)]",
            "aria-label": __("Setup and resources", "jkd-toolkit"),
            children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 rounded-lg bg-white shadow-sm", children: /* @__PURE__ */ jsxRuntimeExports.jsx(UtilityRail, {}) })
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "lg:hidden", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            "aria-hidden": true,
            onClick: () => setSidebarMobileOpen(false),
            style: { top: "var(--wp-admin--admin-bar--height, 32px)" },
            className: cn(
              "fixed inset-x-0 bottom-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-200",
              sidebarMobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
            )
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "aside",
          {
            id: "jkd-toolkit-mobile-sidebar",
            role: "dialog",
            "aria-modal": "true",
            "aria-label": __("Theme navigation", "jkd-toolkit"),
            style: { top: "var(--wp-admin--admin-bar--height, 32px)" },
            className: cn(
              "fixed bottom-0 left-0 z-50 w-[260px] max-w-[85vw] overflow-y-auto transition-transform duration-200 ease-out",
              sidebarMobileOpen ? "translate-x-0" : "-translate-x-full"
            ),
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Sidebar, {})
          }
        )
      ] }),
      showRail && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "xl:hidden", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            "aria-hidden": true,
            onClick: () => setRailOpen(false),
            style: { top: "var(--wp-admin--admin-bar--height, 32px)" },
            className: cn(
              "fixed inset-x-0 bottom-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-200",
              railOpen ? "opacity-100" : "pointer-events-none opacity-0"
            )
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "aside",
          {
            role: "dialog",
            "aria-modal": "true",
            "aria-label": __("Setup and resources", "jkd-toolkit"),
            style: { top: "var(--wp-admin--admin-bar--height, 32px)" },
            className: cn(
              "fixed bottom-0 right-0 z-50 w-[300px] max-w-[85vw] overflow-y-auto bg-white shadow-2xl transition-transform duration-200 ease-out",
              railOpen ? "translate-x-0" : "translate-x-full"
            ),
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-border/60 px-4 py-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-medium text-muted-foreground", children: __("More", "jkd-toolkit") }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => setRailOpen(false),
                    "aria-label": __("Close", "jkd-toolkit"),
                    className: "rounded-lg p-1 text-muted-foreground opacity-70 transition-colors hover:bg-muted hover:text-foreground hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 16, "aria-hidden": "true" })
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(UtilityRail, {})
            ]
          }
        )
      ] })
    ] })
  );
}
function extractMessage(error) {
  if (isRouteErrorResponse(error)) {
    return `${error.status} ${error.statusText}${error.data ? ` - ${String(error.data)}` : ""}`;
  }
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  try {
    return JSON.stringify(error);
  } catch {
    return __("Unknown error", "jkd-toolkit");
  }
}
function extractStack(error) {
  if (error instanceof Error && error.stack) return error.stack;
  return null;
}
function RouteErrorBoundary() {
  const error = useRouteError();
  const navigate = useNavigate();
  const message = extractMessage(error);
  extractStack(error);
  const isDev = false;
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center justify-center min-h-[60vh] px-6 py-12", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "w-full max-w-2xl", children: /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { className: "p-8", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-4", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "shrink-0 w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { size: 22, className: "text-destructive" }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "text-lg font-semibold text-foreground", children: __("Something went wrong on this page", "jkd-toolkit") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1.5 text-sm text-muted-foreground", children: __("This page ran into an error. Try reloading, or go back.", "jkd-toolkit") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-4 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs font-mono text-foreground/80 break-words", children: message }),
      isDev,
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-6 flex flex-wrap gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { onClick: () => window.location.reload(), size: "sm", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { "aria-hidden": true }),
          __("Reload", "jkd-toolkit")
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { onClick: () => navigate(-1), size: "sm", variant: "dark", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowLeft, { "aria-hidden": true }),
          __("Go back", "jkd-toolkit")
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { onClick: () => navigate("/"), size: "sm", variant: "ghost", children: __("Dashboard", "jkd-toolkit") })
      ] })
    ] })
  ] }) }) }) });
}
function ModuleGate({
  module,
  feature,
  children
}) {
  const present = useAppStore((s) => s.availableModules[module] === true);
  const disabled = useAppStore((s) => s.disabledModules.includes(module));
  if (disabled) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(Navigate, { to: "/", replace: true });
  }
  if (!present) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(FeatureGate, { feature });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx(jsxRuntimeExports.Fragment, { children });
}
const DashboardPage = reactExports.lazy(() => __vitePreload(() => import("./module-dashboard-CmCKk8Ox.js").then((n) => n.D), true ? __vite__mapDeps([6,1,2,3,4,5,7,8,9]) : void 0, import.meta.url));
const LicensePage = reactExports.lazy(() => __vitePreload(() => import("./_jkd-toolkit-empty-module-Bo67f90Q.js"), true ? [] : void 0, import.meta.url));
const VersionControlPage = reactExports.lazy(() => __vitePreload(() => import("./module-changelog-3d85E5Qs.js").then((n) => n.V), true ? __vite__mapDeps([10,1,2,6,3,4,5,7,8,9,0]) : void 0, import.meta.url));
const PreferencesPage = reactExports.lazy(() => __vitePreload(() => import("./module-preferences-BYcf65yk.js").then((n) => n.P), true ? __vite__mapDeps([11,1,2,5,3,4,6,7,8,9,10,0]) : void 0, import.meta.url));
const IntegrationsPage = reactExports.lazy(() => __vitePreload(() => import("./module-integrations-Hzo-pfYC.js").then((n) => n.I), true ? __vite__mapDeps([12,1,2,3,4,5,6,7,8,9,10,0,11]) : void 0, import.meta.url));
const ThemeOptionsPage = reactExports.lazy(() => __vitePreload(() => import("./_jkd-toolkit-empty-module-Bo67f90Q.js"), true ? [] : void 0, import.meta.url));
const ThemeOptionsAdvancedPage = reactExports.lazy(() => __vitePreload(() => import("./_jkd-toolkit-empty-module-Bo67f90Q.js"), true ? [] : void 0, import.meta.url));
const DemoImportPage = reactExports.lazy(() => __vitePreload(() => import("./module-demo-import-D-MYsvqU.js").then((n) => n.j), true ? __vite__mapDeps([13,1,2,10,6,3,4,5,7,8,9,0,12,11]) : void 0, import.meta.url));
const ToolsPage = reactExports.lazy(() => __vitePreload(() => import("./module-tools-BEvoYDTq.js"), true ? __vite__mapDeps([14,3,1,2,4,5,6,7,8,9,10,0,13,12,11]) : void 0, import.meta.url));
const InfoPage = reactExports.lazy(() => __vitePreload(() => import("./module-info-BCLtgEaZ.js"), true ? __vite__mapDeps([15,1,2,3,4,5,6,7,8,9,10,0,13,12,11]) : void 0, import.meta.url));
const NotificationsPage = reactExports.lazy(() => __vitePreload(() => import("./module-notifications-SapZHzje.js").then((n) => n.N), true ? __vite__mapDeps([16,1,2,3,4,5,6,7,8,9,10,0]) : void 0, import.meta.url));
const FontsPage = reactExports.lazy(() => __vitePreload(() => import("./module-fonts-library-6BzMaP9_.js"), true ? __vite__mapDeps([17,1,2,3,4,5,6,7,8,9,10,0,11,13,12]) : void 0, import.meta.url));
const AIPage = reactExports.lazy(() => __vitePreload(() => import("./module-ai-FyiH9uDD.js"), true ? __vite__mapDeps([18,3,1,2,4,5,6,7,8,9,10,0]) : void 0, import.meta.url));
function PresentOrHome({ module, children }) {
  const present = useAppStore((s) => s.availableModules[module] === true);
  return present ? /* @__PURE__ */ jsxRuntimeExports.jsx(jsxRuntimeExports.Fragment, { children }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Navigate, { to: "/", replace: true });
}
function createRouter() {
  const ext = getExtensions();
  const children = [
    { index: true, Component: DashboardPage },
    { path: "license", element: /* @__PURE__ */ jsxRuntimeExports.jsx(PresentOrHome, { module: "license", children: /* @__PURE__ */ jsxRuntimeExports.jsx(LicensePage, {}) }) },
    // Version Control is a mixed-tier surface (Tools model): Changelog is a
    // base/Lite public tab; Rollback + Updates gate to Pro inside the page.
    // The page renders unwrapped so the Changelog tab works in Lite.
    { path: "version-control", element: /* @__PURE__ */ jsxRuntimeExports.jsx(ModuleGate, { module: "changelog", feature: "version-control", children: /* @__PURE__ */ jsxRuntimeExports.jsx(VersionControlPage, {}) }) },
    // Updates renamed to Version Control (Changelog + Rollback tabs); in-admin
    // "update now" was dropped - updates flow through native WordPress. Redirect
    // legacy URLs (/updates, /changelog) to the consolidated page.
    { path: "updates", element: /* @__PURE__ */ jsxRuntimeExports.jsx(Navigate, { to: "/version-control", replace: true }) },
    { path: "changelog", element: /* @__PURE__ */ jsxRuntimeExports.jsx(Navigate, { to: "/version-control", replace: true }) },
    // Integrations is now a BASE module (the registry + page + built-in
    // native integrations like WPML/Polylang ship in every build). The page
    // renders unwrapped - built-in integrations show without a license;
    // external Hub-served integrations only appear when the Pro Hub layer
    // confirms them against the Hub-cached catalogue (payload presence).
    { path: "integrations", element: /* @__PURE__ */ jsxRuntimeExports.jsx(ModuleGate, { module: "integrations", feature: "integrations", children: /* @__PURE__ */ jsxRuntimeExports.jsx(IntegrationsPage, {}) }) },
    // Demo Import ships in JKD Theme Companion (Demos engine + Pages add-on) with its
    // own scope + in-app rail (demos / pages / tools / settings). Once the module
    // is present every section is usable with no license.
    { path: "demo-import", element: /* @__PURE__ */ jsxRuntimeExports.jsx(Navigate, { to: "/demo-import/demos", replace: true }) },
    { path: "demo-import/:section", element: /* @__PURE__ */ jsxRuntimeExports.jsx(ModuleGate, { module: "demo_import", feature: "demo-import", children: /* @__PURE__ */ jsxRuntimeExports.jsx(DemoImportPage, {}) }) },
    // Theme Options is companion-delivered. ModuleGate shows the Upgrade
    // placeholder in a free theme (the WP submenu mirrors there) and the real
    // editor once the module is present. Inside the editor, per-control gating
    // still applies via <ProGate>/<FeatureGate> for individual gated controls,
    // groups, tabs, pages, or sections.
    //
    // The bare `theme-options` route lets the WP submenu deep-link land
    // without 404 - ThemeOptionsPage resolves the first available pageId
    // from the loaded schema and redirects with <Navigate replace>.
    { path: "theme-options", element: /* @__PURE__ */ jsxRuntimeExports.jsx(ModuleGate, { module: "theme_options", feature: "theme-options", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ThemeOptionsPage, {}) }) },
    // "Advanced" system sub-page - a static Theme Options sub-page (Reset
    // All, etc.). Declared before :pageId; React Router ranks the static
    // segment above the dynamic param so it never resolves as a schema page.
    { path: "theme-options/advanced", element: /* @__PURE__ */ jsxRuntimeExports.jsx(ModuleGate, { module: "theme_options", feature: "theme-options", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ThemeOptionsAdvancedPage, {}) }) },
    { path: "theme-options/:pageId", element: /* @__PURE__ */ jsxRuntimeExports.jsx(ModuleGate, { module: "theme_options", feature: "theme-options", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ThemeOptionsPage, {}) }) },
    { path: "theme-options/:pageId/:subPageId", element: /* @__PURE__ */ jsxRuntimeExports.jsx(ModuleGate, { module: "theme_options", feature: "theme-options", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ThemeOptionsPage, {}) }) },
    // Preferences ships in JKD Theme Companion (Advanced settings + caches + Reset
    // Data); Pro modules register extra settings via `jkd-toolkit/preferences/register`.
    // ModuleGate shows the activate-license / install-Companion placeholder in a
    // bundled install; once the module is present the page is fully usable with no
    // license. It lives as a nav item inside the Dashboard scope's left
    // sidebar, NOT as its own WP submenu. Legacy /preferences/:tab routes
    // collapse to the bare /preferences.
    { path: "preferences", element: /* @__PURE__ */ jsxRuntimeExports.jsx(ModuleGate, { module: "preferences", feature: "preferences", children: /* @__PURE__ */ jsxRuntimeExports.jsx(PreferencesPage, {}) }) },
    { path: "preferences/:tab", element: /* @__PURE__ */ jsxRuntimeExports.jsx(Navigate, { to: "/preferences", replace: true }) },
    // Tools is a mixed-tier surface: Diagnostics / Backup / Child Theme are
    // base, while Health-monitor checks are Pro. The page renders
    // unwrapped - individual Pro tabs/cards wrap themselves in <ProGate>.
    { path: "tools", element: /* @__PURE__ */ jsxRuntimeExports.jsx(ModuleGate, { module: "tools", feature: "tools", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ToolsPage, {}) }) },
    { path: "info", element: /* @__PURE__ */ jsxRuntimeExports.jsx(PresentOrHome, { module: "info", children: /* @__PURE__ */ jsxRuntimeExports.jsx(InfoPage, {}) }) },
    // Notifications - ships in JKD Theme Companion; ModuleGate shows install-Lite /
    // Upgrade / activate-license when the module is absent, real inbox when present.
    { path: "notifications", element: /* @__PURE__ */ jsxRuntimeExports.jsx(ModuleGate, { module: "notifications", feature: "notifications", children: /* @__PURE__ */ jsxRuntimeExports.jsx(NotificationsPage, {}) }) },
    // AI + MCP - ships in JKD Theme Companion; ModuleGate shows the placeholder when
    // the module is absent, the real page when present.
    { path: "ai", element: /* @__PURE__ */ jsxRuntimeExports.jsx(ModuleGate, { module: "ai", feature: "ai", children: /* @__PURE__ */ jsxRuntimeExports.jsx(AIPage, {}) }) },
    // Legacy paths folded into the consolidated Tools page (Import/Export,
    // Diagnostics, Child Theme now live as tabs under /tools).
    { path: "import-export", element: /* @__PURE__ */ jsxRuntimeExports.jsx(Navigate, { to: "/tools", replace: true }) },
    { path: "diagnostics", element: /* @__PURE__ */ jsxRuntimeExports.jsx(Navigate, { to: "/tools", replace: true }) },
    { path: "child-theme", element: /* @__PURE__ */ jsxRuntimeExports.jsx(Navigate, { to: "/tools", replace: true }) },
    // Fonts Library is base-tier - bundled with every theme, license-agnostic.
    // Tabs are framework-sidebar sub-pages (Library / Catalog / Uploads /
    // Providers); the bare /fonts route deep-links to the first tab.
    { path: "fonts", element: /* @__PURE__ */ jsxRuntimeExports.jsx(Navigate, { to: "/fonts/library", replace: true }) },
    { path: "fonts/:tab", element: /* @__PURE__ */ jsxRuntimeExports.jsx(ModuleGate, { module: "fonts_library", feature: "fonts-library", children: /* @__PURE__ */ jsxRuntimeExports.jsx(FontsPage, {}) }) },
    // Legacy /learn redirect - the Learn page was removed; Resources rail covers it.
    { path: "learn", element: /* @__PURE__ */ jsxRuntimeExports.jsx(Navigate, { to: "/", replace: true }) },
    // App-internal routes contributed by optional modules (e.g. the marketing
    // module's `free-vs-pro` + `upgrade/:feature` teaser screens). Absent
    // packages contribute nothing, so those routes simply 404.
    ...ext.routes
  ];
  const appLayoutRoute = {
    path: "/",
    Component: AppLayout,
    ErrorBoundary: RouteErrorBoundary,
    children
  };
  return createHashRouter([
    appLayoutRoute,
    // Standalone top-level routes contributed by optional modules - rendered
    // OUTSIDE AppLayout (no nav sidebar / rails), e.g. the marketing module's
    // full-bleed `/upgrade` page.
    ...ext.topLevelRoutes
  ]);
}
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.error("JkdToolkit SPA error:", error, info);
  }
  render() {
    var _a;
    if (this.state.hasError) {
      return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center justify-center min-h-[400px] p-6", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "max-w-md w-full", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "flex flex-col items-center text-center gap-4 py-8", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-12 h-12 rounded-full bg-red-50 flex items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { size: 24, className: "text-red-500" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-base font-semibold text-gray-900 mb-1", children: __("Something went wrong", "jkd-toolkit") }),
          ((_a = this.state.error) == null ? void 0 : _a.message) ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-gray-500", children: this.state.error.message }) : null
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Button,
          {
            variant: "primary",
            size: "sm",
            onClick: () => window.location.reload(),
            children: __("Reload page", "jkd-toolkit")
          }
        )
      ] }) }) });
    }
    return this.props.children;
  }
}
const TOAST_BASE = cn(
  "cn-toast group/toast flex items-center gap-3 rounded-lg px-4 py-3 text-sm shadow-lg",
  // A white ring separates stacked toasts from each other (and from any
  // same-colour toast directly beneath); it sits outside the solid status fill.
  "ring-1 ring-white/90"
);
const Toaster = ({ ...props }) => {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    Toaster$1,
    {
      theme: "light",
      className: "toaster group",
      style: { "--normal-border": "transparent" },
      icons: {
        success: /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "size-5 opacity-80" }),
        info: /* @__PURE__ */ jsxRuntimeExports.jsx(Info, { className: "size-5 opacity-80" }),
        warning: /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { className: "size-5 opacity-80" }),
        error: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "size-5 opacity-80" }),
        loading: /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-5 opacity-80 animate-spin" })
      },
      toastOptions: {
        classNames: {
          // Base owns layout only; the per-type class owns the colour so there
          // is never a background-utility conflict on the same element.
          toast: TOAST_BASE,
          title: "text-sm font-medium leading-tight",
          description: "text-xs leading-snug text-current opacity-80",
          actionButton: "text-xs font-medium",
          cancelButton: "text-xs opacity-80",
          success: "bg-primary text-primary-foreground",
          error: "bg-destructive text-destructive-foreground",
          warning: "bg-amber-500 text-white",
          info: "bg-sky-500 text-white",
          loading: "bg-popover text-popover-foreground",
          default: "bg-popover text-popover-foreground"
        }
      },
      ...props
    }
  );
};
const ReactQueryDevtools = null;
installOutboundTracking();
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1e3,
      gcTime: 10 * 60 * 1e3,
      refetchOnWindowFocus: false,
      retry: 1
    }
  }
});
window.addEventListener("vite:preloadError", () => {
  const KEY = "jkd_toolkit_chunk_reloaded";
  if (sessionStorage.getItem(KEY)) return;
  sessionStorage.setItem(KEY, "1");
  window.location.reload();
});
window.addEventListener("load", () => {
  window.setTimeout(() => sessionStorage.removeItem("jkd_toolkit_chunk_reloaded"), 0);
});
const bootstrap = window.__JKD_TOOLKIT__;
if (bootstrap == null ? void 0 : bootstrap.itemInfo) {
  queryClient.setQueryData(["itemInfo"], bootstrap.itemInfo);
}
useAppStore.getState().init();
const container = document.getElementById("jkd-toolkit-app");
function applyStartupRoute() {
  if (!container) return;
  const startupRoute = container.dataset.startupRoute;
  if (!startupRoute || startupRoute === "/") return;
  const desired = "#" + startupRoute;
  if (window.location.hash === desired) return;
  if (!window.location.hash) {
    window.location.hash = startupRoute;
  }
}
applyStartupRoute();
window.addEventListener("pageshow", applyStartupRoute);
const router = createRouter();
if (container) {
  clientExports.createRoot(container).render(
    /* @__PURE__ */ jsxRuntimeExports.jsxs(QueryClientProvider, { client: queryClient, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(ErrorBoundary, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(TooltipProvider, { delayDuration: 150, children: /* @__PURE__ */ jsxRuntimeExports.jsx(RouterProvider, { router }) }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Toaster, { position: "bottom-center" }),
      ReactQueryDevtools
    ] })
  );
}
