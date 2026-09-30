import { r as reactExports, j as jsxRuntimeExports, L as Link } from "./vendor-react-CBbdtnf2.js";
import { _ as __, s as sprintf } from "./host-runtime-BroS_2SK.js";
import { B as Button, d as cn, T as Tooltip, k as TooltipTrigger, l as TooltipContent, b as apiFetchData, s as apiFetchRaw, C as Card, m as CardHeader, n as CardTitle, c as CardContent, S as Skeleton, j as jkdToast, u as useAppStore, t as TooltipProvider, P as PageHeader } from "./module-upgrade-DPWVP9sQ.js";
import { B as Badge } from "./module-dashboard-CyZnQrGa.js";
import { E as ErrorState } from "./module-preferences-DNSD2Xz_.js";
import { aI as Check, e as Copy, aD as ScrollText, a9 as Eye, D as Download, au as Layers, b2 as Server, aA as Stethoscope, I as Info } from "./vendor-icons-BSdmf035.js";
import { a as useQuery } from "./vendor-query-CSqY8G1x.js";
import { D as Dialog, d as DialogTrigger, e as DialogContent, f as DialogHeader, g as DialogTitle, h as DialogDescription } from "./module-demo-import-YONZlcRB.js";
async function copyToClipboard(text) {
  var _a;
  try {
    if ((_a = navigator.clipboard) == null ? void 0 : _a.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
function CopyButton({
  value,
  label,
  onCopied,
  withLabel = false,
  variant = "secondary",
  size = withLabel ? "default" : "icon-sm",
  className,
  ...props
}) {
  const [copied, setCopied] = reactExports.useState(false);
  const timer = reactExports.useRef(void 0);
  reactExports.useEffect(() => () => window.clearTimeout(timer.current), []);
  const text = label ?? __("Copy", "jkd-toolkit");
  const copy = async () => {
    const ok = await copyToClipboard(typeof value === "function" ? value() : value);
    if (ok) {
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1500);
    }
    onCopied == null ? void 0 : onCopied(ok);
  };
  const button = /* @__PURE__ */ jsxRuntimeExports.jsxs(
    Button,
    {
      type: "button",
      variant,
      size,
      onClick: copy,
      "aria-label": text,
      className: cn("shrink-0", className),
      ...props,
      children: [
        copied ? /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "text-emerald-600", "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { "aria-hidden": true }),
        withLabel && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copied ? __("Copied", "jkd-toolkit") : text })
      ]
    }
  );
  if (withLabel) return button;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Tooltip, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(TooltipTrigger, { asChild: true, children: button }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(TooltipContent, { children: copied ? __("Copied", "jkd-toolkit") : text })
  ] });
}
function useInfo() {
  const { data, isFetching, error, refetch } = useQuery({
    queryKey: ["info"],
    queryFn: () => apiFetchData("info", void 0, __("Failed to load system info.", "jkd-toolkit")),
    staleTime: 5 * 60 * 1e3
  });
  return {
    data: data ?? null,
    loading: isFetching,
    error: (error == null ? void 0 : error.message) ?? null,
    refetch
  };
}
function useLogs() {
  const { data, isFetching, error, refetch } = useQuery({
    queryKey: ["logs"],
    queryFn: () => apiFetchData("logs", void 0, __("Failed to load logs.", "jkd-toolkit")),
    staleTime: 60 * 1e3
  });
  return {
    data: data ?? null,
    loading: isFetching,
    error: (error == null ? void 0 : error.message) ?? null,
    refetch
  };
}
async function fetchLogDownload() {
  const response = await apiFetchRaw("logs/download");
  if (!response.ok) {
    throw new Error(__("Failed to download the log.", "jkd-toolkit"));
  }
  return {
    filename: `jkd-toolkit-log-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace(/[-:T]/g, "")}.log`,
    blob: await response.blob()
  };
}
function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}
function formatModified(ts) {
  if (!ts) return "";
  return new Date(ts * 1e3).toLocaleString();
}
const LINE = /^\[([^\]]+)\]\s*\[([A-Z]+)\]\s*([\s\S]*)$/;
function parseLine(raw) {
  const match = LINE.exec(raw.trim());
  if (!match) {
    return { time: "", level: "OTHER", message: raw.trim(), context: "" };
  }
  const [, time, rawLevel, rest] = match;
  const level = rawLevel === "ERROR" || rawLevel === "WARNING" || rawLevel === "INFO" ? rawLevel : "OTHER";
  const cut = rest.lastIndexOf(" | ");
  const message = cut === -1 ? rest : rest.slice(0, cut);
  const context = cut === -1 ? "" : rest.slice(cut + 3);
  return { time, level, message: message.trim(), context: formatContext(context.trim()) };
}
const LEVEL_BADGE = {
  ERROR: "error",
  WARNING: "warning",
  INFO: "info",
  OTHER: "secondary"
};
function formatContext(context) {
  if (context === "") return "";
  try {
    return JSON.stringify(JSON.parse(context), null, 2);
  } catch {
    return context;
  }
}
function LogViewer({ lines }) {
  const [level, setLevel] = reactExports.useState("ALL");
  const records = reactExports.useMemo(
    // Newest first: the reason someone opens this is almost always "what just
    // happened".
    () => [...lines].reverse().map(parseLine),
    [lines]
  );
  const counts = reactExports.useMemo(() => {
    const out = { ERROR: 0, WARNING: 0, INFO: 0, OTHER: 0 };
    for (const record of records) out[record.level]++;
    return out;
  }, [records]);
  const shown = level === "ALL" ? records : records.filter((r) => r.level === level);
  if (lines.length === 0) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "jkd-slab rounded-lg bg-muted/30 py-10 text-center text-sm text-muted-foreground", children: __("No log entries yet.", "jkd-toolkit") });
  }
  const filters = [
    { id: "ALL", label: __("All", "jkd-toolkit"), count: records.length },
    { id: "ERROR", label: __("Errors", "jkd-toolkit"), count: counts.ERROR },
    { id: "WARNING", label: __("Warnings", "jkd-toolkit"), count: counts.WARNING },
    { id: "INFO", label: __("Info", "jkd-toolkit"), count: counts.INFO }
  ];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-3", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap items-center gap-1.5", children: filters.filter((f) => f.id === "ALL" || f.count > 0).map((f) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
      Button,
      {
        type: "button",
        size: "sm",
        variant: level === f.id ? "primary" : "secondary",
        onClick: () => setLevel(f.id),
        children: [
          f.label,
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "opacity-70", children: f.count })
        ]
      },
      f.id
    )) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "max-h-[60vh] overflow-auto rounded-lg", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-1.5", children: [
      shown.map((record, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          className: cn(
            "jkd-slab [--slab-depth:1px] rounded-lg bg-background px-3 py-2",
            record.level === "ERROR" && "[--slab-edge:var(--edge-badge-error)]",
            record.level === "WARNING" && "[--slab-edge:var(--edge-badge-warning)]"
          ),
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: LEVEL_BADGE[record.level], size: "sm", children: record.level === "OTHER" ? __("Other", "jkd-toolkit") : record.level }),
              record.time && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono text-2xs text-muted-foreground", children: record.time })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1.5 text-sm leading-relaxed text-foreground break-words", children: record.message }),
            record.context && /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "mt-1.5 overflow-x-auto rounded-md bg-muted/50 px-2 py-1.5 font-mono text-2xs leading-relaxed text-muted-foreground", children: record.context })
          ]
        },
        idx
      )),
      shown.length === 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "py-6 text-center text-sm text-muted-foreground", children: __("No records match this filter.", "jkd-toolkit") })
    ] }) })
  ] });
}
function LogsCard() {
  const { data, loading, error } = useLogs();
  const [downloading, setDownloading] = reactExports.useState(false);
  const handleDownload = async () => {
    setDownloading(true);
    try {
      const { filename, blob } = await fetchLogDownload();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      jkdToast({ type: "error", message: __("Could not download the log.", "jkd-toolkit") });
    } finally {
      setDownloading(false);
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(CardHeader, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(ScrollText, { size: 16, className: "text-muted-foreground", "aria-hidden": true }),
      __("Logs", "jkd-toolkit")
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "space-y-4", children: [
      loading && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-4 w-40" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-4 w-24" })
      ] }),
      !loading && error && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: error }),
      !loading && !error && data && /* @__PURE__ */ jsxRuntimeExports.jsx(LogsBody, { data, downloading, onDownload: handleDownload })
    ] })
  ] });
}
function LogsBody({
  data,
  downloading,
  onDownload
}) {
  const { summary, lines } = data;
  if (!summary.exists || summary.total === 0) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: __("No log entries yet.", "jkd-toolkit") });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "info", size: "sm", children: sprintf(
        /* translators: %s: number of log records */
        __("%s records", "jkd-toolkit"),
        String(summary.total)
      ) }),
      summary.errors > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "destructive", size: "sm", children: sprintf(
        /* translators: %s: number of errors */
        __("%s errors", "jkd-toolkit"),
        String(summary.errors)
      ) }),
      summary.warnings > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "warning", size: "sm", children: sprintf(
        /* translators: %s: number of warnings */
        __("%s warnings", "jkd-toolkit"),
        String(summary.warnings)
      ) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs text-muted-foreground", children: [
      formatBytes(summary.size),
      summary.modified ? ` - ${sprintf(
        /* translators: %s: date/time */
        __("updated %s", "jkd-toolkit"),
        formatModified(summary.modified)
      )}` : ""
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Dialog, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(DialogTrigger, { asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { variant: "primary", size: "sm", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Eye, {}),
          __("View details", "jkd-toolkit")
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(DialogContent, { className: "sm:max-w-3xl", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(DialogHeader, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(DialogTitle, { children: __("Log details", "jkd-toolkit") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(DialogDescription, { children: sprintf(
              /* translators: 1: shown record count, 2: total record count, 3: log file path */
              __("The newest %1$s of %2$s records. Saved in %3$s.", "jkd-toolkit"),
              String(lines.length),
              String(summary.total),
              summary.path
            ) })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(LogViewer, { lines })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { variant: "secondary", size: "sm", onClick: onDownload, disabled: downloading, children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Download, {}),
        __("Download", "jkd-toolkit")
      ] })
    ] })
  ] });
}
const STATUS_VARIANT = {
  ok: "success",
  warning: "warning",
  inactive: "secondary"
};
const PART_DOT = {
  active: "bg-emerald-500",
  installed: "bg-amber-500",
  missing: "bg-muted-foreground/30"
};
function StatusPill({ label, state }) {
  const text = state === "active" ? __("Active", "jkd-toolkit") : state === "installed" ? __("Inactive", "jkd-toolkit") : __("Not installed", "jkd-toolkit");
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "span",
    {
      className: cn(
        // A slab, like every other raised surface in the SPA - a bare
        // `border border-border` was the flat exception.
        "jkd-slab [--slab-depth:1px] inline-flex h-[30px] items-center gap-2 rounded-full bg-background px-3 text-sm",
        state === "missing" && "opacity-60"
      ),
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: cn("size-2 shrink-0 rounded-full", PART_DOT[state]), "aria-hidden": true }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium text-foreground", children: label }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: text })
      ]
    }
  );
}
function Row({ row }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-4 py-1", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1.5 text-sm font-medium text-foreground", children: [
      row.label,
      row.tooltip && /* @__PURE__ */ jsxRuntimeExports.jsxs(Tooltip, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "inline-flex text-muted-foreground/70 transition-colors hover:text-foreground", "aria-label": row.label, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Info, { size: 13, "aria-hidden": true }) }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(TooltipContent, { className: "max-w-[260px]", children: row.tooltip })
      ] })
    ] }),
    row.status ? /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: STATUS_VARIANT[row.status], size: "sm", children: row.value }) : /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-muted-foreground tabular-nums", children: row.value })
  ] });
}
function buildReport(blocks) {
  const lines = [__("Toolkit System Info", "jkd-toolkit"), ""];
  for (const block of blocks) {
    lines.push(block.label, "-".repeat(block.label.length));
    const width = block.rows.reduce((max, r) => Math.max(max, r.label.length), 0);
    for (const row of block.rows) {
      lines.push(`${row.label.padEnd(width)}  ${row.value}`);
    }
    lines.push("");
  }
  return lines.join("\n").trim();
}
function InfoPage() {
  var _a, _b, _c, _d;
  const { data, loading, error, refetch } = useInfo();
  const { availableModules } = useAppStore();
  const themeBaseName = useAppStore((s) => s.themeBaseName);
  const hasDiagnostics = availableModules.diagnostics === true;
  const hasLicenseModule = availableModules.license === true;
  const liteActive = availableModules.lite_bridge === true;
  const liteState = liteActive ? "active" : ((_b = (_a = window.__JKD_TOOLKIT__) == null ? void 0 : _a.lite) == null ? void 0 : _b.state) === "installed" ? "installed" : "missing";
  const proState = availableModules.pro_bridge === true ? "active" : ((_d = (_c = window.__JKD_TOOLKIT__) == null ? void 0 : _c.companion) == null ? void 0 : _d.state) === "installed" ? "installed" : "missing";
  const themeLabel = themeBaseName ? sprintf(
    /* translators: %s: theme name */
    __("%s Theme", "jkd-toolkit"),
    themeBaseName
  ) : __("Theme", "jkd-toolkit");
  const proLabel = themeBaseName ? sprintf(
    /* translators: %s: theme name */
    __("%s Pro", "jkd-toolkit"),
    themeBaseName
  ) : __("Pro Plugin", "jkd-toolkit");
  return /* @__PURE__ */ jsxRuntimeExports.jsx(TooltipProvider, { delayDuration: 100, children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "@container/page space-y-6", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      PageHeader,
      {
        title: __("System Info", "jkd-toolkit"),
        description: __("Your server details and limits. Copy them into a support message when you need help.", "jkd-toolkit")
      }
    ),
    loading && /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "max-w-card-action", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "space-y-3 py-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-4 w-32" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-4 w-full" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-4 w-3/4" })
    ] }) }),
    !loading && error && /* @__PURE__ */ jsxRuntimeExports.jsx(ErrorState, { message: error, onRetry: refetch }),
    !loading && !error && data && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid max-w-card-action grid-cols-1 gap-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardHeader, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Layers, { size: 16, className: "text-muted-foreground", "aria-hidden": true }),
          __("Installation", "jkd-toolkit")
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(StatusPill, { label: themeLabel, state: "active" }),
          (!hasLicenseModule || liteActive) && /* @__PURE__ */ jsxRuntimeExports.jsx(StatusPill, { label: __("JKD Theme Companion", "jkd-toolkit"), state: liteState }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(StatusPill, { label: proLabel, state: proState })
        ] }) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(LogsCard, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardHeader, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Server, { size: 16, className: "text-muted-foreground", "aria-hidden": true }),
          __("Environment", "jkd-toolkit")
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "space-y-5", children: [
          data.blocks.map((block) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            data.blocks.length > 1 && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground", children: block.label }),
            block.rows.map((row, idx) => /* @__PURE__ */ jsxRuntimeExports.jsx(Row, { row }, `${block.id}-${idx}`))
          ] }, block.id)),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
            hasDiagnostics && /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, variant: "brand", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Link, { to: "/tools?tab=diagnostics", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Stethoscope, {}),
              __("Run diagnostics", "jkd-toolkit")
            ] }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              CopyButton,
              {
                value: () => buildReport(data.blocks),
                label: __("Copy system info", "jkd-toolkit"),
                size: "icon",
                onCopied: (ok) => jkdToast({
                  type: ok ? "success" : "error",
                  message: ok ? __("System info copied.", "jkd-toolkit") : __("Could not copy to clipboard.", "jkd-toolkit")
                })
              }
            )
          ] })
        ] })
      ] })
    ] })
  ] }) });
}
const InfoPage$1 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: InfoPage
}, Symbol.toStringTag, { value: "Module" }));
export {
  CopyButton as C,
  InfoPage$1 as I
};
