import { r as reactExports, a as reactDomExports, j as jsxRuntimeExports } from "./vendor-react-B05Tu29I.js";
import { _ as __ } from "./host-runtime-Cz65F_L8.js";
import { d as cn, E as EmptyState, B as Button, b as apiFetchData, u as useAppStore } from "./module-upgrade-Bw0Che5E.js";
import { B as Badge } from "./module-dashboard-CmCKk8Ox.js";
import { ah as Megaphone, a5 as RefreshCw, X, q as ChevronDown, aG as ExternalLink } from "./vendor-icons-Dx3hJlRj.js";
import { b as useQueryClient, a as useQuery, u as useMutation } from "./vendor-query-BbOu8xYd.js";
const ADMIN_BAR_OFFSET = "var(--wp-admin--admin-bar--height, 32px)";
function portalTarget() {
  return document.getElementById("jkd-toolkit-app") ?? document.body;
}
function OverlayModal({
  open,
  onOpenChange,
  ariaLabel,
  align = "center",
  panelClassName,
  children
}) {
  const panelRef = reactExports.useRef(null);
  reactExports.useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);
  reactExports.useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement;
    const id = requestAnimationFrame(() => {
      var _a;
      const panel = panelRef.current;
      if (panel && !panel.contains(document.activeElement)) {
        (_a = panel.querySelector(
          'a[href],button:not([disabled]),input,[tabindex]:not([tabindex="-1"])'
        )) == null ? void 0 : _a.focus();
      }
    });
    return () => {
      cancelAnimationFrame(id);
      prevFocus == null ? void 0 : prevFocus.focus();
    };
  }, [open]);
  const handlePanelKeyDown = (e) => {
    if (e.key !== "Tab") return;
    const panel = panelRef.current;
    if (!panel) return;
    const focusable = Array.from(
      panel.querySelectorAll(
        'a[href],button:not([disabled]),input,[tabindex]:not([tabindex="-1"])'
      )
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first) {
        e.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };
  if (!open) return null;
  return reactDomExports.createPortal(
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        role: "dialog",
        "aria-modal": "true",
        "aria-label": ariaLabel,
        style: { top: ADMIN_BAR_OFFSET },
        className: cn(
          "fixed inset-x-0 bottom-0 z-[99990] flex justify-center bg-black/40 px-4 backdrop-blur-sm animate-in fade-in-0 duration-200",
          align === "top" ? "items-start pt-[10vh]" : "items-center"
        ),
        onClick: () => onOpenChange(false),
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            ref: panelRef,
            className: cn(
              "relative z-[99991] w-full overflow-hidden rounded-lg bg-white jkd-slab [--slab-depth:3px] animate-in fade-in-0 zoom-in-95 duration-200",
              panelClassName
            ),
            onClick: (e) => e.stopPropagation(),
            onKeyDown: handlePanelKeyDown,
            children
          }
        )
      }
    ),
    portalTarget()
  );
}
const WINDOW_MS = 6e4;
const MAX_HITS = 3;
const hits = /* @__PURE__ */ new Map();
function useHubRateLimit() {
  return reactExports.useCallback((key) => {
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
    if (recent.length >= MAX_HITS) {
      hits.set(key, recent);
      window.alert(
        __(
          "Please wait a moment before trying again. Syncing this often will not make it any faster.",
          "jkd-toolkit"
        )
      );
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    return true;
  }, []);
}
function tagLabel(tag) {
  switch (tag) {
    case "release":
      return __("Release", "jkd-toolkit");
    case "announcement":
      return __("Announcement", "jkd-toolkit");
    case "news":
      return __("News", "jkd-toolkit");
    case "tip":
      return __("Tip", "jkd-toolkit");
    case "breaking_news":
      return __("Breaking", "jkd-toolkit");
  }
}
const TAG_VARIANT = {
  release: "brand",
  announcement: "info",
  // News and an announcement are the same kind of message: one tone, not a warning.
  news: "info",
  tip: "success",
  breaking_news: "breaking"
};
const LONG_BODY = 1e3;
const LINK_ACTION = "h-auto gap-1 px-0 py-0 font-medium";
function FullPostLink({ url }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, variant: "link", size: "sm", className: LINK_ACTION, children: /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { href: url, target: "_blank", rel: "noopener noreferrer", children: [
    __("Read the full post", "jkd-toolkit"),
    /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { size: 14, "aria-hidden": true })
  ] }) });
}
function AnnouncementBody({ html, url }) {
  const [expanded, setExpanded] = reactExports.useState(false);
  const long = reactExports.useMemo(
    () => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().length > LONG_BODY,
    [html]
  );
  const collapsed = long && !expanded;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: cn(
          "jkd-prose mt-2",
          collapsed && "relative max-h-64 overflow-hidden after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-12 after:bg-gradient-to-t after:from-white after:to-transparent"
        ),
        dangerouslySetInnerHTML: { __html: html }
      }
    ),
    (long || url) && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-3 flex flex-wrap items-center gap-3", children: [
      long && /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { variant: "primary", size: "sm", onClick: () => setExpanded((v) => !v), children: [
        expanded ? __("Show less", "jkd-toolkit") : __("Read more", "jkd-toolkit"),
        /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { size: 14, "aria-hidden": true, className: expanded ? "rotate-180" : void 0 })
      ] }),
      url && /* @__PURE__ */ jsxRuntimeExports.jsx(FullPostLink, { url })
    ] })
  ] });
}
function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(void 0, { year: "numeric", month: "short", day: "numeric" });
}
function WhatsNewPanel({
  open,
  onOpenChange,
  items = [],
  onRefresh,
  refreshing = false
}) {
  const rateLimit = useHubRateLimit();
  const guardedRefresh = () => {
    if (onRefresh && rateLimit("announcements-refresh")) onRefresh();
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    OverlayModal,
    {
      open,
      onOpenChange,
      ariaLabel: __("What's New", "jkd-toolkit"),
      align: "center",
      panelClassName: "flex max-h-[80vh] max-w-lg flex-col",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-shrink-0 items-center gap-2.5 border-b border-border px-5 py-3.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Megaphone, { size: 18, "aria-hidden": true }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-base font-semibold leading-none text-foreground", children: __("What's New", "jkd-toolkit") }),
          onRefresh && /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              "aria-label": __("Refresh", "jkd-toolkit"),
              title: __("Check for updates", "jkd-toolkit"),
              onClick: guardedRefresh,
              disabled: refreshing,
              className: "ml-auto flex size-7 cursor-pointer appearance-none items-center justify-center border-0 bg-transparent p-0 text-muted-foreground shadow-none outline-none transition-colors hover:text-foreground disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { size: 15, className: refreshing ? "animate-spin" : "", "aria-hidden": true })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              "aria-label": __("Close", "jkd-toolkit"),
              onClick: () => onOpenChange(false),
              className: `${onRefresh ? "" : "ml-auto"} -mr-1.5 flex size-7 cursor-pointer appearance-none items-center justify-center border-0 bg-transparent p-0 text-muted-foreground shadow-none outline-none transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40`,
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 18, "aria-hidden": true })
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "min-h-0 flex-1 overflow-y-auto", children: items.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-4 p-5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            EmptyState,
            {
              description: __("No announcements yet. Release notes will show up here.", "jkd-toolkit")
            }
          ),
          onRefresh && /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { variant: "primary", size: "sm", onClick: guardedRefresh, loading: refreshing, loadingText: __("Checking", "jkd-toolkit"), children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { size: 14, "aria-hidden": true }),
            __("Check for updates", "jkd-toolkit")
          ] })
        ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "m-0 list-none divide-y divide-border p-0", children: items.map((item) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "px-5 py-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 text-sm text-muted-foreground", children: [
            item.tag && /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: TAG_VARIANT[item.tag], size: "lg", children: tagLabel(item.tag) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("time", { dateTime: item.date, children: formatDate(item.date) })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "mt-2 text-base font-semibold leading-snug text-foreground", children: item.title }),
          item.body ? /* @__PURE__ */ jsxRuntimeExports.jsx(AnnouncementBody, { html: item.body, url: item.url }) : item.url && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-3", children: /* @__PURE__ */ jsxRuntimeExports.jsx(FullPostLink, { url: item.url }) })
        ] }, item.id)) }) })
      ]
    }
  );
}
function useAnnouncements(enabled = true) {
  var _a;
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["announcements"],
    enabled,
    staleTime: 5 * 60 * 1e3,
    queryFn: () => apiFetchData("announcements", void 0, "Failed to load announcements.").then(
      (r) => r.items ?? []
    )
  });
  const refresh = useMutation({
    mutationFn: () => apiFetchData(
      "announcements/refresh",
      { method: "POST" },
      "Failed to refresh announcements."
    ).then((r) => r.items ?? []),
    onSuccess: (items2) => qc.setQueryData(["announcements"], items2)
  });
  const items = query.data ?? [];
  return {
    items,
    loading: enabled && query.isPending,
    error: query.error ? String(query.error) : null,
    newestDate: ((_a = items[0]) == null ? void 0 : _a.date) ?? null,
    refresh: () => refresh.mutate(),
    refreshing: refresh.isPending
  };
}
const LAST_SEEN_KEY = "jkd_toolkit_news_lastseen";
function WhatsNewLauncher() {
  const available = useAppStore((s) => s.availableModules.announcements === true);
  const [open, setOpen] = reactExports.useState(false);
  const { items, newestDate, refresh, refreshing } = useAnnouncements(available);
  const [lastSeen, setLastSeen] = reactExports.useState(() => {
    try {
      return localStorage.getItem(LAST_SEEN_KEY) ?? "";
    } catch {
      return "";
    }
  });
  const hasUnread = items.length > 0 && !!newestDate && newestDate > lastSeen;
  reactExports.useEffect(() => {
    if (open && newestDate) {
      try {
        localStorage.setItem(LAST_SEEN_KEY, newestDate);
      } catch {
      }
      setLastSeen(newestDate);
    }
  }, [open, newestDate]);
  if (!available) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      Button,
      {
        type: "button",
        variant: "brand",
        size: "icon",
        onClick: () => setOpen(true),
        "aria-label": hasUnread ? __("What's new (unread updates)", "jkd-toolkit") : __("What's new", "jkd-toolkit"),
        title: __("What's New", "jkd-toolkit"),
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Megaphone, { size: 16, "aria-hidden": true }),
          hasUnread && /* @__PURE__ */ jsxRuntimeExports.jsx(
            "span",
            {
              "aria-hidden": true,
              className: "absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-destructive ring-2 ring-background"
            }
          )
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(WhatsNewPanel, { open, onOpenChange: setOpen, items, onRefresh: refresh, refreshing })
  ] });
}
const WhatsNewLauncher$1 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: WhatsNewLauncher
}, Symbol.toStringTag, { value: "Module" }));
export {
  OverlayModal as O,
  WhatsNewLauncher$1 as W,
  useHubRateLimit as u
};
