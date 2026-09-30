import { d as cn, b as apiFetchData, C as Card, c as CardContent, S as Skeleton, m as CardHeader, n as CardTitle, o as CardDescription, B as Button, A as Accordion, v as AccordionItem, w as AccordionTrigger, x as AccordionContent, j as jkdToast, u as useAppStore, P as PageHeader, F as FeatureGate, _ as __vitePreload } from "./module-upgrade-DYH5-6RU.js";
import { j as jsxRuntimeExports, f as useSearchParams, r as reactExports } from "./vendor-react-CBbdtnf2.js";
import { _ as __ } from "./host-runtime-BroS_2SK.js";
import { u as useTabParam, T as Tabs, a as TabsList, b as TabsTrigger, c as TabsContent } from "./module-demo-import-D6KpqMih.js";
import { L as LicenseGate } from "./module-tools-_vr-GGOA.js";
import { u as useProLock, A as Alert, c as ProChip, B as Badge } from "./module-dashboard-BXgWrf74.js";
import { L as Label, S as Switch, I as Input } from "./module-preferences-Dqp0z2Pw.js";
import { C as CopyButton } from "./module-info-98M0iGsD.js";
import { a as useQuery, b as useQueryClient, u as useMutation } from "./vendor-query-CSqY8G1x.js";
import { i as ChevronRight, L as LoaderCircle, f as Trash2, aI as Check, aF as KeyRound, b6 as ServerCog, o as TriangleAlert, aJ as Lock } from "./vendor-icons-DuB5vqh7.js";
import "./vendor-radix-kMlXHT5m.js";
import "./vendor-style-utils-BlsH02dj.js";
import "./vendor-state-BlEJknwa.js";
import "./module-integrations-CUfXyk59.js";
function Textarea({ className, invalid, "aria-invalid": ariaInvalid, ...props }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "textarea",
    {
      "data-slot": "textarea",
      "aria-invalid": ariaInvalid ?? (invalid || void 0),
      className: cn(
        // Border, bottom edge and focus state come from the native-control block
        // in resources/css/reset.css - see the note in input.tsx.
        "flex min-h-[88px] w-full rounded-lg bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:bg-muted/30 disabled:opacity-50 aria-invalid:[--slab-edge:var(--edge-danger)] resize-y",
        className
      ),
      ...props
    }
  );
}
const STATUS_KEY = ["mcp-status"];
function useMcpStatus() {
  return useQuery({
    queryKey: STATUS_KEY,
    queryFn: () => apiFetchData("ai/mcp/status", void 0, __("Failed to load MCP status.", "jkd-toolkit")),
    staleTime: 60 * 1e3
  });
}
function useSaveMcpSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input) => apiFetchData(
      "ai/mcp/settings",
      { method: "POST", body: JSON.stringify(input) },
      __("Failed to save MCP settings.", "jkd-toolkit")
    ),
    onSuccess: (status) => qc.setQueryData(STATUS_KEY, status)
  });
}
function useClearMcpAudit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetchData(
      "ai/mcp/audit/clear",
      { method: "POST" },
      __("Failed to clear the activity log.", "jkd-toolkit")
    ),
    onSuccess: (status) => qc.setQueryData(STATUS_KEY, status)
  });
}
function useTestMcp() {
  return useMutation({
    mutationFn: () => apiFetchData(
      "ai/mcp/test",
      { method: "POST" },
      __("MCP test failed.", "jkd-toolkit")
    )
  });
}
const PREVIEW_TOOLS = [
  { id: "jkd-toolkit/theme-options-get", label: "Get theme options", domain: "design", op: "read", warn: null, enabled: false, registered: false, pro: true, locked: true },
  { id: "jkd-toolkit/theme-options-save", label: "Save theme options", domain: "design", op: "write", warn: null, enabled: false, registered: false, pro: true, locked: true },
  { id: "jkd-toolkit/customizer-get", label: "Get customizer settings", domain: "design", op: "read", warn: null, enabled: true, registered: true, pro: false, locked: false },
  { id: "jkd-toolkit/customizer-save", label: "Save customizer settings", domain: "design", op: "write", warn: null, enabled: true, registered: true, pro: false, locked: false },
  { id: "jkd-toolkit/fonts-remove", label: "Remove a font", domain: "design", op: "action", warn: "deletes", enabled: false, registered: true, pro: false, locked: false },
  { id: "jkd-toolkit/integrations-list", label: "List integrations", domain: "setup", op: "read", warn: null, enabled: true, registered: true, pro: false, locked: false },
  { id: "jkd-toolkit/integrations-install", label: "Install an integration", domain: "setup", op: "action", warn: "installs", enabled: false, registered: true, pro: false, locked: false },
  { id: "jkd-toolkit/integrations-remove", label: "Remove an integration", domain: "setup", op: "action", warn: "deletes", enabled: false, registered: true, pro: false, locked: false },
  { id: "jkd-toolkit/backup-export", label: "Export settings", domain: "maintenance", op: "read", warn: null, enabled: true, registered: true, pro: false, locked: false },
  { id: "jkd-toolkit/get-status", label: "Get site status", domain: "info", op: "read", warn: null, enabled: true, registered: true, pro: false, locked: false },
  { id: "jkd-toolkit/license-status", label: "License status", domain: "info", op: "read", warn: null, enabled: false, registered: false, pro: true, locked: true }
];
const PREVIEW_AUDIT = [
  { tool: "jkd-toolkit/theme-options-save", status: "success", surface: "mcp", detail: null, user: "admin", time: 1781004900 },
  { tool: "jkd-toolkit/custom-field-groups-list", status: "success", surface: "mcp", detail: null, user: "admin", time: 1781004720 },
  { tool: "jkd-toolkit/backup-import", status: "blocked", surface: "rest", detail: "jkd_toolkit_tool_off", user: "admin", time: 1781004510 },
  { tool: "jkd-toolkit/fonts-add", status: "error", surface: "mcp", detail: "Could not reach the font provider after three attempts", user: "admin", time: 1781004300 },
  { tool: "jkd-toolkit/style-kits-apply", status: "success", surface: "mcp", detail: null, user: "admin", time: 1781003940 },
  { tool: "jkd-toolkit/customizer-save", status: "success", surface: "mcp", detail: null, user: "admin", time: 1781003700 },
  { tool: "jkd-toolkit/customizer-get", status: "success", surface: "mcp", detail: null, user: "admin", time: 1781003580 },
  { tool: "jkd-toolkit/fonts-remove", status: "blocked", surface: "mcp", detail: "jkd_toolkit_tool_off", user: "admin", time: 1781003100 },
  { tool: "jkd-toolkit/integrations-toggle", status: "success", surface: "mcp", detail: null, user: "editor-anna", time: 1781002500 },
  { tool: "jkd-toolkit/integrations-list", status: "success", surface: "rest", detail: null, user: "editor-anna", time: 1781002380 },
  { tool: "jkd-toolkit/diagnostics-run", status: "success", surface: "mcp", detail: null, user: "admin", time: 1781001600 },
  { tool: "jkd-toolkit/get-status", status: "success", surface: "rest", detail: null, user: "admin", time: 1781001e3 }
];
function previewStatus(enabled, supported = true) {
  return {
    mcp_supported: supported,
    mcp_enabled: enabled,
    server_url: "https://example.com/wp-json/jkd-toolkit/mcp",
    adapter_source: supported ? "bundled" : "none",
    app_password_url: "https://example.com/wp-admin/profile.php#application-passwords-section",
    tools: PREVIEW_TOOLS,
    ip_allowlist: enabled ? ["203.0.113.10", "10.0.0.0/8"] : [],
    user: {
      login: "admin",
      app_passwords: [{ name: "Claude Desktop", created: 1781e6 }]
    },
    audit: enabled ? PREVIEW_AUDIT : []
  };
}
function useMcpPreview() {
  const [params] = useSearchParams();
  const mode = params.get("ai_preview");
  if (!mode) return null;
  switch (mode) {
    case "mcp-no-adapter":
    case "no-client":
      return previewStatus(true, false);
    case "mcp-disabled":
    case "mcp-off":
      return previewStatus(false);
    default:
      return previewStatus(true);
  }
}
const DOMAIN_ORDER = ["design", "setup", "maintenance", "info"];
const DOMAIN_LABELS = {
  design: __("Design and content", "jkd-toolkit"),
  setup: __("Plugins and setup", "jkd-toolkit"),
  maintenance: __("Maintenance", "jkd-toolkit"),
  info: __("Site info", "jkd-toolkit")
};
const WARNING_LABELS = {
  deletes: __("deletes things", "jkd-toolkit"),
  installs: __("installs plugin code", "jkd-toolkit"),
  overwrites: __("overwrites your settings", "jkd-toolkit")
};
const DOMAIN_DESCRIPTIONS = {
  design: __("Theme options, customizer, fonts, style kits and block settings.", "jkd-toolkit"),
  setup: __("Integrations and child themes.", "jkd-toolkit"),
  maintenance: __("Updates, backups, diagnostics and caches.", "jkd-toolkit"),
  info: __("License, changelog, announcements and notifications.", "jkd-toolkit")
};
function groupToolsByDomain(tools) {
  return DOMAIN_ORDER.map((d) => [d, tools.filter((t) => t.domain === d)]).filter(([, list]) => list.length > 0).sort((a, b) => Number(a[1].every((t) => t.locked)) - Number(b[1].every((t) => t.locked)));
}
function RiskNotice({ tools }) {
  const risky = tools.filter((t) => t.warn && !t.locked);
  if (risky.length === 0) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Alert, { variant: "warning", icon: TriangleAlert, children: /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { children: [
    __("These stay off until you turn them on, even with Change enabled:", "jkd-toolkit"),
    " ",
    risky.map((t, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
      i > 0 && ", ",
      t.label,
      " (",
      WARNING_LABELS[t.warn],
      ")"
    ] }, t.id))
  ] }) });
}
const OP_BUCKETS = ["read", "write"];
const BUCKET_LABELS = {
  read: __("Read", "jkd-toolkit"),
  write: __("Change", "jkd-toolkit")
};
function bucketOf(tool) {
  return tool.op === "read" ? "read" : "write";
}
function BucketToggle({
  bucket,
  tools,
  values,
  onChange,
  disabled
}) {
  const usable = tools.filter((t) => !t.locked && t.registered);
  const on = usable.filter((t) => values[t.id] ?? t.enabled);
  const allOn = usable.length > 0 && on.length === usable.length;
  if (tools.length === 0) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex w-20 flex-col items-center gap-1.5", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-medium text-muted-foreground", children: BUCKET_LABELS[bucket] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      Switch,
      {
        checked: allOn,
        onCheckedChange: (c) => onChange(Object.fromEntries(usable.map((t) => [t.id, c]))),
        disabled: disabled || usable.length === 0,
        "aria-label": `${BUCKET_LABELS[bucket]} - ${tools.length}`
      }
    )
  ] });
}
const AUDIT_STATUS_LABELS = {
  success: __("Done", "jkd-toolkit"),
  blocked: __("Blocked", "jkd-toolkit"),
  error: __("Failed", "jkd-toolkit")
};
function formatTime(unix) {
  if (!unix) return "";
  return new Date(unix * 1e3).toLocaleString();
}
function parseIps(text) {
  return text.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
}
function StepNumber({ n }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground", children: n });
}
function McpCard() {
  var _a;
  const preview = useMcpPreview();
  const { data: realStatus, isLoading: realLoading } = useMcpStatus();
  const save = useSaveMcpSettings();
  const test = useTestMcp();
  const clearAudit = useClearMcpAudit();
  const { shouldLock: ipLocked } = useProLock();
  const status = preview ?? realStatus;
  const isLoading = preview ? false : realLoading;
  const [enabled, setEnabled] = reactExports.useState(false);
  const [tools, setTools] = reactExports.useState({});
  const [ipText, setIpText] = reactExports.useState("");
  const [toolsOpen, setToolsOpen] = reactExports.useState(!!preview);
  const [auditOpen, setAuditOpen] = reactExports.useState(!!preview);
  reactExports.useEffect(() => {
    if (!status) return;
    setEnabled(status.mcp_enabled);
    setTools(Object.fromEntries(status.tools.map((t) => [t.id, t.enabled])));
    setIpText(status.ip_allowlist.join("\n"));
  }, [status]);
  const dirty = reactExports.useMemo(() => {
    if (!status) return false;
    if (enabled !== status.mcp_enabled) return true;
    if (parseIps(ipText).join(",") !== status.ip_allowlist.join(",")) return true;
    return status.tools.some((t) => (tools[t.id] ?? t.enabled) !== t.enabled);
  }, [status, enabled, tools, ipText]);
  if (isLoading) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "max-w-card-action", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "space-y-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-4 w-40" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-4 w-full" })
    ] }) });
  }
  if (!status) return null;
  const onSave = () => save.mutate(
    { enabled, tools, ip_allowlist: parseIps(ipText) },
    {
      onSuccess: () => jkdToast({ type: "success", message: __("MCP settings saved.", "jkd-toolkit") }),
      onError: (e) => jkdToast({ type: "error", message: e.message })
    }
  );
  const onTest = () => test.mutate(void 0, {
    onSuccess: (r) => jkdToast({
      type: r.ok ? "success" : "warning",
      message: r.message || (r.ok ? __("MCP server is active.", "jkd-toolkit") : __("No tools are turned on.", "jkd-toolkit"))
    }),
    onError: (e) => jkdToast({ type: "error", message: e.message })
  });
  const mcpServerKey = (((_a = window.__JKD_TOOLKIT__) == null ? void 0 : _a.theme_base_name) || "jkd-toolkit").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-+|-+$)/g, "") || "jkd-toolkit";
  const mcpConfigJson = JSON.stringify(
    {
      mcpServers: {
        [mcpServerKey]: {
          command: "npx",
          args: ["-y", "@automattic/mcp-wordpress-remote@latest"],
          env: {
            WP_API_URL: status.server_url,
            WP_API_USERNAME: status.user.login || "your-username",
            WP_API_PASSWORD: "your-application-password"
          }
        }
      }
    },
    null,
    2
  );
  const clientPaths = [
    { name: __("Claude Code", "jkd-toolkit"), path: ".mcp.json" },
    { name: __("Claude Desktop", "jkd-toolkit"), path: "claude_desktop_config.json" },
    { name: __("Cursor", "jkd-toolkit"), path: ".cursor/mcp.json" },
    { name: __("VS Code", "jkd-toolkit"), path: ".vscode/mcp.json" }
  ];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "max-w-card-action", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(CardTitle, { children: __("MCP", "jkd-toolkit") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: __("Let AI assistants like Claude or ChatGPT work with your site. Works on its own, no AI provider needed.", "jkd-toolkit") })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "space-y-6", children: [
      !status.mcp_supported && /* @__PURE__ */ jsxRuntimeExports.jsx(Alert, { variant: "warning", children: /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm", children: __("This needs WordPress 6.9 or newer. Update WordPress and these settings will start working.", "jkd-toolkit") }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-0.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: "mcp-enabled", className: "text-sm font-medium", children: __("Enable MCP server", "jkd-toolkit") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-muted-foreground", children: __("When off, no AI assistant can reach your site.", "jkd-toolkit") })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Switch,
          {
            id: "mcp-enabled",
            checked: enabled,
            onCheckedChange: setEnabled,
            disabled: !status.mcp_supported || !!preview
          }
        )
      ] }),
      status.server_url && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Input,
          {
            readOnly: true,
            value: status.server_url,
            "aria-label": __("MCP server URL", "jkd-toolkit"),
            onFocus: (e) => e.currentTarget.select(),
            className: "flex-1 font-mono"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          CopyButton,
          {
            value: status.server_url,
            label: __("Copy server URL", "jkd-toolkit"),
            size: "icon"
          }
        )
      ] }),
      status.adapter_source === "plugin" && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "-mt-3 text-sm text-muted-foreground", children: __("Served by the active WP MCP Adapter plugin.", "jkd-toolkit") }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => setToolsOpen((o) => !o),
            "aria-expanded": toolsOpen,
            className: "flex w-full items-start gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                ChevronRight,
                {
                  size: 16,
                  className: cn("mt-0.5 shrink-0 text-muted-foreground transition-transform duration-200", toolsOpen && "rotate-90"),
                  "aria-hidden": true
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex min-w-0 flex-1 flex-col gap-0.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-sm font-medium text-foreground", children: [
                  __("What AI can do here", "jkd-toolkit"),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "ml-1.5 font-normal text-muted-foreground", children: [
                    "(",
                    status.tools.length,
                    ")"
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-muted-foreground", children: __("Reading is safe. Changing is not - keep it off where you want the last word.", "jkd-toolkit") })
              ] })
            ]
          }
        ),
        toolsOpen && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "overflow-hidden rounded-lg border border-border", children: groupToolsByDomain(status.tools).map(([domain, groupTools], gi) => /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: cn("px-3 py-3", gi > 0 && "border-t border-border"), children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-w-0 flex-col gap-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-medium text-foreground", children: DOMAIN_LABELS[domain] }),
              groupTools.every((t) => t.locked) && /* @__PURE__ */ jsxRuntimeExports.jsx(ProChip, {})
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: DOMAIN_DESCRIPTIONS[domain] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex shrink-0 items-start gap-5", children: OP_BUCKETS.map((bucket) => /* @__PURE__ */ jsxRuntimeExports.jsx(
            BucketToggle,
            {
              bucket,
              tools: groupTools.filter((t) => bucketOf(t) === bucket),
              values: tools,
              onChange: (next) => setTools((prev) => ({ ...prev, ...next })),
              disabled: !enabled || !!preview
            },
            bucket
          )) })
        ] }) }, domain)) }),
        toolsOpen && /* @__PURE__ */ jsxRuntimeExports.jsx(RiskNotice, { tools: status.tools })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => setAuditOpen((o) => !o),
            "aria-expanded": auditOpen,
            className: "flex w-full items-start gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                ChevronRight,
                {
                  size: 16,
                  className: cn("mt-0.5 shrink-0 text-muted-foreground transition-transform duration-200", auditOpen && "rotate-90"),
                  "aria-hidden": true
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex min-w-0 flex-1 flex-col gap-0.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-sm font-medium text-foreground", children: [
                  __("Recent activity", "jkd-toolkit"),
                  status.audit.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "ml-1.5 font-normal text-muted-foreground", children: [
                    "(",
                    status.audit.length,
                    ")"
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-muted-foreground", children: __("What assistants have done here, newest first.", "jkd-toolkit") })
              ] })
            ]
          }
        ),
        auditOpen && (status.audit.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "rounded-lg border border-border px-3 py-4 text-sm text-muted-foreground", children: __("Nothing so far. Anything an assistant does will show up here.", "jkd-toolkit") }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "overflow-hidden rounded-lg border border-border py-1", children: status.audit.map((e, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-3 px-3 py-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-w-0 flex-col gap-0.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "truncate text-xs text-foreground", children: e.tool }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "truncate text-sm text-muted-foreground", children: [
                e.user,
                e.detail ? ` - ${e.detail}` : ""
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex shrink-0 items-center gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-muted-foreground", children: formatTime(e.time) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Badge,
                {
                  variant: e.status === "success" ? "success" : "error",
                  size: "sm",
                  children: AUDIT_STATUS_LABELS[e.status]
                }
              )
            ] })
          ] }, `${e.time}-${e.tool}-${i}`)) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            Button,
            {
              variant: "secondary",
              size: "sm",
              onClick: () => clearAudit.mutate(),
              disabled: clearAudit.isPending || !!preview,
              children: [
                clearAudit.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-3.5 animate-spin", "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "size-3.5", "aria-hidden": true }),
                __("Clear", "jkd-toolkit")
              ]
            }
          )
        ] }))
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: "mcp-ips", children: __("IP allowlist", "jkd-toolkit") }),
          ipLocked && /* @__PURE__ */ jsxRuntimeExports.jsx(ProChip, {})
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Textarea,
          {
            id: "mcp-ips",
            value: ipText,
            onChange: (e) => setIpText(e.target.value),
            placeholder: __("One IP address or range per line. Leave empty to allow any address.", "jkd-toolkit"),
            rows: 3,
            disabled: !enabled || !!preview || ipLocked
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: ipLocked ? __("Limiting access to specific IP addresses is a Pro feature. Upgrade to Pro to turn it on.", "jkd-toolkit") : __("When set, only these addresses can connect, on top of the admin login requirement.", "jkd-toolkit") })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Accordion, { type: "single", collapsible: true, className: "border-t border-border", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(AccordionItem, { value: "connect", className: "border-0", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(AccordionTrigger, { children: __("Connect your AI assistant", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(AccordionContent, { className: "space-y-4 pt-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(StepNumber, { n: 1 }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1 space-y-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-foreground", children: __("Create an Application Password for your account.", "jkd-toolkit") }),
              status.user.app_passwords.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "space-y-1", children: status.user.app_passwords.map((p, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-center gap-2 text-sm text-muted-foreground", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "size-4 text-emerald-600", "aria-hidden": true }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-foreground", children: p.name || __("(unnamed)", "jkd-toolkit") })
              ] }, i)) }),
              status.app_password_url && /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "secondary", size: "sm", asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { href: status.app_password_url, target: "_blank", rel: "noopener noreferrer", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(KeyRound, { className: "size-3.5", "aria-hidden": true }),
                __("Open Application Passwords", "jkd-toolkit")
              ] }) })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(StepNumber, { n: 2 }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1 space-y-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-foreground", children: __("Add this to your AI assistant config file:", "jkd-toolkit") }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "flex flex-wrap gap-x-4 gap-y-1", children: clientPaths.map((c) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "text-sm text-muted-foreground", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-foreground", children: c.name }),
                " ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-xs", children: c.path })
              ] }, c.name)) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: __("This works with assistants that run on your own computer. Ones that live in a browser and only ask for a link cannot reach your site.", "jkd-toolkit") }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  CopyButton,
                  {
                    value: mcpConfigJson,
                    label: __("Copy config", "jkd-toolkit"),
                    className: "absolute right-2 top-2 z-10"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "overflow-x-auto rounded-lg border border-border bg-muted/50 p-3 pr-20 font-mono text-xs leading-relaxed text-foreground", children: mcpConfigJson })
              ] })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(StepNumber, { n: 3 }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "min-w-0 flex-1 text-sm text-foreground", children: __('Replace "your-application-password" with the password from step 1.', "jkd-toolkit") })
          ] })
        ] })
      ] }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 -mt-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { onClick: onSave, disabled: !dirty || save.isPending || !!preview, children: save.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin", "aria-hidden": true }),
          __("Saving...", "jkd-toolkit")
        ] }) : __("Save", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          Button,
          {
            variant: "secondary",
            onClick: onTest,
            disabled: !status.mcp_supported || !enabled || test.isPending || !!preview,
            children: [
              test.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin", "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ServerCog, { className: "size-4", "aria-hidden": true }),
              __("Test MCP", "jkd-toolkit")
            ]
          }
        )
      ] })
    ] })
  ] });
}
const AICard = reactExports.lazy(
  () => __vitePreload(() => import("./_jkd-toolkit-empty-module-Bo67f90Q.js"), true ? [] : void 0, import.meta.url).then((m) => ({ default: m.AICard }))
);
const AI_TABS = ["mcp", "assistant"];
const LOCKED_TAB = "opacity-60 data-[state=active]:text-gray-700 data-[state=active]:after:bg-gray-400";
function AIPage() {
  const kbUrl = useAppStore((s) => s.knowledgeBase).ai;
  const hasAssistant = useAppStore((s) => s.availableModules.ai_assistant === true);
  const assistantGated = !hasAssistant || false;
  const [tab, setTab] = useTabParam("mcp");
  const activeTab = AI_TABS.includes(tab) ? tab : "mcp";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "@container/page space-y-6", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      PageHeader,
      {
        title: __("AI Features", "jkd-toolkit"),
        description: __("Set up the AI provider your site features use, and let AI assistants connect to your site.", "jkd-toolkit"),
        hint: kbUrl ? { url: kbUrl } : void 0
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Tabs, { value: activeTab, onValueChange: setTab, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(TabsList, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(TabsTrigger, { value: "mcp", children: __("MCP", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(TabsTrigger, { value: "assistant", className: cn("gap-1.5", assistantGated && LOCKED_TAB), children: [
          assistantGated && /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 12, "aria-hidden": true }),
          __("Assistant", "jkd-toolkit")
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(TabsContent, { value: "mcp", className: "space-y-6", children: /* @__PURE__ */ jsxRuntimeExports.jsx(McpCard, {}) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(TabsContent, { value: "assistant", className: "space-y-6", children: hasAssistant ? /* @__PURE__ */ jsxRuntimeExports.jsx(LicenseGate, { feature: "ai-assistant", children: /* @__PURE__ */ jsxRuntimeExports.jsx(reactExports.Suspense, { fallback: /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-64 w-full max-w-card-action" }), children: /* @__PURE__ */ jsxRuntimeExports.jsx(AICard, {}) }) }) : /* @__PURE__ */ jsxRuntimeExports.jsx(FeatureGate, { feature: "ai-assistant", requiresLicense: true }) })
    ] })
  ] });
}
export {
  AIPage as default
};
