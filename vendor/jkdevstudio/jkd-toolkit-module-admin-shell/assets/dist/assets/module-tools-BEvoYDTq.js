import { b as apiFetchData, u as useAppStore, C as Card, l as CardHeader, m as CardTitle, n as CardDescription, c as CardContent, p as proName, B as Button, j as jkdToast, s as CardFooter, P as PageHeader, d as cn, S as Skeleton, F as FeatureGate, _ as __vitePreload } from "./module-upgrade-Bw0Che5E.js";
import { r as reactExports, j as jsxRuntimeExports } from "./vendor-react-B05Tu29I.js";
import { _ as __, s as sprintf, a as _x, b as _n } from "./host-runtime-Cz65F_L8.js";
import { U as UpgradeButton, c as useTabParam, d as Tabs, e as TabsList, f as TabsTrigger, g as TabsContent, h as LicenseGate } from "./module-changelog-3d85E5Qs.js";
import { u as useMutation } from "./vendor-query-BbOu8xYd.js";
import { u as useProLock, P as ProChip, A as Alert } from "./module-dashboard-CmCKk8Ox.js";
import { C as Checkbox, U as UploadZone } from "./module-demo-import-D-MYsvqU.js";
import { D as Download, aT as Lock, L as LoaderCircle, aR as Check, b3 as CircleAlert, U as Upload, bh as CloudUpload } from "./vendor-icons-Dx3hJlRj.js";
import "./vendor-radix-WY0W6de4.js";
import "./vendor-style-utils-BlsH02dj.js";
import "./vendor-state-BfDyFebf.js";
import "./module-announcements-WqdNpcGm.js";
import "./module-integrations-Hzo-pfYC.js";
import "./module-preferences-BYcf65yk.js";
function parseBackupFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      var _a;
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed._meta || typeof parsed._meta !== "object" || Array.isArray(parsed._meta)) {
          reject(new Error(__("The backup file is not in a recognized format. Export a new backup and try again.", "jkd-toolkit")));
          return;
        }
        const currentSlug = (_a = window.__JKD_TOOLKIT__) == null ? void 0 : _a.theme_slug;
        if (currentSlug && parsed._meta.theme_slug && parsed._meta.theme_slug !== currentSlug) {
          reject(new Error(__("This backup was created for a different theme and cannot be imported.", "jkd-toolkit")));
          return;
        }
        resolve(parsed);
      } catch {
        reject(new Error(__("Invalid file. Please select a valid .json backup file.", "jkd-toolkit")));
      }
    };
    reader.onerror = () => {
      reject(new Error(__("Invalid file. Please select a valid .json backup file.", "jkd-toolkit")));
    };
    reader.readAsText(file);
  });
}
function useBackup() {
  const exportMutation = useMutation({
    mutationFn: (sections) => apiFetchData(
      `backup/export?sections=${sections.join(",")}`,
      void 0,
      __("Export failed.", "jkd-toolkit")
    ),
    onSuccess: (data) => {
      const slug = data._meta.theme_slug;
      const date = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
      const filename = `${slug}-backup-${date}.json`;
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
    }
  });
  const importMutation = useMutation({
    mutationFn: ({ payload, sections }) => apiFetchData(
      `backup/import?sections=${sections.join(",")}`,
      {
        method: "POST",
        body: JSON.stringify(payload)
      },
      __("Import failed.", "jkd-toolkit")
    )
  });
  return { exportMutation, importMutation };
}
function getSections() {
  return [
    // Theme Options is a Pro-only module; its server section registers only when
    // the module ships, so gate the row on presence (absent in Lite).
    { key: "theme_options", label: __("Theme Options", "jkd-toolkit"), requires: "theme_options" },
    // Present whenever the Customizer module ships.
    { key: "customizer", label: __("Customizer", "jkd-toolkit"), requires: "customizer" },
    { key: "settings", label: __("Preferences", "jkd-toolkit"), requires: "pro_bridge", pro: true },
    { key: "integrations", label: __("Integrations", "jkd-toolkit"), requires: "integrations", pro: true },
    { key: "fonts_library", label: __("Fonts Library", "jkd-toolkit"), pro: true }
  ];
}
function ExportCard() {
  const { exportMutation } = useBackup();
  const { availableModules, disabledModules } = useAppStore();
  const { shouldLock, reason } = useProLock();
  const isAvailable = (s) => {
    if (s.requires && availableModules[s.requires] !== true) return false;
    if (!s.pro) return true;
    return !shouldLock;
  };
  const [checkedSections, setCheckedSections] = reactExports.useState({
    theme_options: true,
    customizer: true,
    settings: true,
    integrations: true,
    fonts_library: true
  });
  const toggle = (key) => {
    setCheckedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };
  const sections = getSections().filter((s) => !disabledModules.includes(s.requires ?? s.key));
  const getSelectedSections = () => sections.filter((s) => isAvailable(s) && checkedSections[s.key]).map((s) => s.key);
  const noneChecked = getSelectedSections().length === 0;
  const handleExport = () => {
    jkdToast({ type: "success", message: __("Download started", "jkd-toolkit") });
    exportMutation.mutate(getSelectedSections(), {
      onError: () => jkdToast({ type: "error", message: __("Export failed. Please try again.", "jkd-toolkit") })
    });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx(jsxRuntimeExports.Fragment, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { size: 20 }),
        __("Export Data", "jkd-toolkit")
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: __("Download your theme settings as a file you can import later.", "jkd-toolkit") })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
        sections.map((section) => {
          const { key, label, pro } = section;
          const available = isAvailable(section);
          if (!available && pro) {
            const isMarketing = reason === "marketing";
            const lockLabel = reason === "companion" ? sprintf(
              /* translators: %s: Pro plugin name */
              __("%s required", "jkd-toolkit"),
              proName()
            ) : reason === "license" ? __("License required", "jkd-toolkit") : _x("Pro", "edition badge", "jkd-toolkit");
            return /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "flex items-center gap-2 text-sm text-muted-foreground",
                title: lockLabel,
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 16, className: "shrink-0 text-muted-foreground", "aria-label": `${label} (${lockLabel})` }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: label }),
                  isMarketing && /* @__PURE__ */ jsxRuntimeExports.jsx(ProChip, { className: "ml-1" })
                ]
              },
              key
            );
          }
          if (!available) return null;
          return /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-2 text-sm cursor-pointer", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              Checkbox,
              {
                checked: checkedSections[key],
                onCheckedChange: () => toggle(key)
              }
            ),
            label
          ] }, key);
        }),
        reason === "marketing" && sections.some((s) => s.pro && !isAvailable(s)) && /* @__PURE__ */ jsxRuntimeExports.jsx(UpgradeButton, {})
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        Button,
        {
          className: "mt-5",
          variant: "primary",
          disabled: noneChecked || exportMutation.isPending,
          onClick: handleExport,
          "aria-label": exportMutation.isPending ? __("Downloading data, please wait", "jkd-toolkit") : void 0,
          children: exportMutation.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 16, className: "animate-spin" }),
            __("Downloading...", "jkd-toolkit")
          ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { size: 16 }),
            __("Download Data", "jkd-toolkit")
          ] })
        }
      )
    ] })
  ] }) });
}
function getSectionDefs() {
  return [
    { key: "theme_options", label: __("Theme Options", "jkd-toolkit"), unit: __("values", "jkd-toolkit") },
    { key: "customizer", label: __("Customizer", "jkd-toolkit"), unit: __("values", "jkd-toolkit") },
    { key: "settings", label: __("Preferences", "jkd-toolkit"), unit: __("values", "jkd-toolkit") },
    { key: "integrations", label: __("Integrations", "jkd-toolkit"), unit: __("states", "jkd-toolkit") },
    { key: "fonts_library", label: __("Fonts Library", "jkd-toolkit"), unit: __("fonts", "jkd-toolkit") }
  ];
}
function getSectionCount(payload, key) {
  const section = payload[key];
  if (!section || typeof section !== "object") return 0;
  if (key === "fonts_library") {
    const library = section.library;
    return library && typeof library === "object" ? Object.keys(library).length : 0;
  }
  return Object.keys(section).length;
}
function ImportPreview({ payload, warnings, onApply, onDiscard, isApplying }) {
  const disabledModules = useAppStore((s) => s.disabledModules);
  const visibleDefs = getSectionDefs().filter((s) => !disabledModules.includes(s.key));
  const [checkedSections, setCheckedSections] = reactExports.useState(() => {
    const initial = { theme_options: false, customizer: false, settings: false, integrations: false, fonts_library: false };
    for (const { key } of visibleDefs) {
      initial[key] = getSectionCount(payload, key) > 0;
    }
    return initial;
  });
  const toggle = (key) => {
    setCheckedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };
  const getSelectedSections = () => visibleDefs.filter((s) => checkedSections[s.key] && getSectionCount(payload, s.key) > 0).map((s) => s.key);
  const noneChecked = getSelectedSections().length === 0;
  const availableSections = visibleDefs.filter((s) => getSectionCount(payload, s.key) > 0);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(CardTitle, { className: "flex items-center gap-2", children: __("Review Import", "jkd-toolkit") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: __("The following sections will replace your current settings.", "jkd-toolkit") })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { children: [
      warnings.some((w) => w.type === "version_mismatch") && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-4", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Alert, { variant: "warning", role: "alert", children: __("This data file was created with a different version. Some values may not apply.", "jkd-toolkit") }) }),
      warnings.filter((w) => w.type === "unknown_keys").map((w, i) => /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-4", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Alert, { variant: "warning", role: "alert", children: sprintf(
        _n("%1$d unrecognized key was found and will be skipped: %2$s.", "%1$d unrecognized keys were found and will be skipped: %2$s.", w.keys.length, "jkd-toolkit"),
        w.keys.length,
        w.keys.join(", ")
      ) }) }, `unknown-${i}`)),
      warnings.filter((w) => w.type === "missing_plugins").map((w, i) => /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-4", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Alert, { variant: "warning", role: "alert", children: sprintf(
        __("These integrations are in the data file but their plugins are not installed: %s. Toggle states will be imported as-is.", "jkd-toolkit"),
        w.slugs.join(", ")
      ) }) }, `plugins-${i}`)),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-gray-600 mb-4", children: __("Select which sections to apply:", "jkd-toolkit") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-3", children: availableSections.map(({ key, label, unit }) => {
        const count = getSectionCount(payload, key);
        return /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-2 text-sm cursor-pointer", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Checkbox,
            {
              checked: checkedSections[key],
              onCheckedChange: () => toggle(key),
              disabled: isApplying
            }
          ),
          sprintf(__("%1$s (%2$d %3$s)", "jkd-toolkit"), label, count, unit)
        ] }, key);
      }) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardFooter, { className: "justify-start gap-4 border-t-0 bg-transparent px-4 pt-0 pb-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        Button,
        {
          variant: "primary",
          onClick: () => onApply(getSelectedSections()),
          disabled: noneChecked || isApplying,
          "aria-label": isApplying ? __("Applying data, please wait", "jkd-toolkit") : void 0,
          children: isApplying ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 16, className: "animate-spin" }),
            __("Applying...", "jkd-toolkit")
          ] }) : __("Apply Data", "jkd-toolkit")
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        Button,
        {
          variant: "link",
          className: "h-auto p-0 text-muted-foreground underline hover:text-destructive",
          onClick: onDiscard,
          disabled: isApplying,
          children: __("Discard Import", "jkd-toolkit")
        }
      )
    ] })
  ] });
}
function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function ImportCard() {
  const { importMutation } = useBackup();
  const [cardState, setCardState] = reactExports.useState("idle");
  const [parsedPayload, setParsedPayload] = reactExports.useState(null);
  const [parseError, setParseError] = reactExports.useState(null);
  const [importResult, setImportResult] = reactExports.useState(null);
  const [clientWarnings, setClientWarnings] = reactExports.useState([]);
  const handleFile = async (file) => {
    var _a;
    if (!file) return;
    try {
      const payload = await parseBackupFile(file);
      const warnings = [];
      const currentVersion = (_a = window.__JKD_TOOLKIT__) == null ? void 0 : _a.version;
      if (currentVersion && payload._meta.JkdToolkit_version && payload._meta.JkdToolkit_version !== currentVersion) {
        warnings.push({ type: "version_mismatch" });
      }
      setClientWarnings(warnings);
      setParsedPayload(payload);
      setParseError(null);
      setCardState("preview");
    } catch (err) {
      setParseError(err instanceof Error ? err.message : __("Failed to read file.", "jkd-toolkit"));
      setParsedPayload(null);
      setCardState("idle");
    }
  };
  const handleApply = (sections) => {
    if (!parsedPayload) return;
    importMutation.mutate(
      { payload: parsedPayload, sections },
      {
        onSuccess: (data) => {
          const allWarnings = [...clientWarnings, ...data.warnings ?? []];
          setClientWarnings(allWarnings);
          setImportResult(data);
          setCardState("success");
        },
        onError: (err) => {
          setParseError(err instanceof Error ? err.message : __("Import failed.", "jkd-toolkit"));
        }
      }
    );
  };
  const handleDiscard = () => {
    setParsedPayload(null);
    setParseError(null);
    setClientWarnings([]);
    setCardState("idle");
  };
  if (cardState === "success" && importResult) {
    const sectionCount = importResult.sections_applied.length;
    return /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "flex flex-col items-center justify-center py-10 gap-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 24, className: "text-emerald-600" }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[15px] font-bold text-gray-900", children: __("Data applied", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-gray-500 mt-1", children: sprintf(
          _n("%1$s was restored successfully.", "%1$s were restored successfully.", sectionCount, "jkd-toolkit"),
          importResult.sections_applied.map(capitalize).join(", ")
        ) })
      ] })
    ] }) });
  }
  if (cardState === "preview" && parsedPayload) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        ImportPreview,
        {
          payload: parsedPayload,
          warnings: clientWarnings,
          onApply: handleApply,
          onDiscard: handleDiscard,
          isApplying: importMutation.isPending
        }
      ),
      parseError && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "px-6 pb-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-sm text-red-600 flex items-center gap-2", role: "alert", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { size: 14 }),
        parseError
      ] }) })
    ] });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Upload, { size: 20 }),
        __("Import Data", "jkd-toolkit")
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: __("Restore settings from a file you exported earlier.", "jkd-toolkit") })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "flex flex-1 flex-col", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        UploadZone,
        {
          icon: CloudUpload,
          accept: ".json",
          ariaLabel: __("Upload a configuration file - drop a JSON file here or press Enter to browse.", "jkd-toolkit"),
          onFiles: (files) => handleFile((files == null ? void 0 : files[0]) ?? void 0),
          className: "flex-1",
          children: [
            __("Drop a .json data file here,", "jkd-toolkit"),
            /* @__PURE__ */ jsxRuntimeExports.jsx("br", {}),
            __("or", "jkd-toolkit"),
            " ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-foreground underline underline-offset-2", children: __("click to browse", "jkd-toolkit") })
          ]
        }
      ),
      parseError && /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-sm text-red-600 flex items-center gap-2 mt-3", role: "alert", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { size: 14 }),
        parseError
      ] })
    ] })
  ] });
}
function ImportExportTab() {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 @4xl/page:grid-cols-2 gap-6", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(ExportCard, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(ImportCard, {})
  ] });
}
const DiagnosticsTab = reactExports.lazy(
  () => __vitePreload(() => import("./_jkd-toolkit-empty-module-Bo67f90Q.js"), true ? [] : void 0, import.meta.url)
);
const WhiteLabelTab = reactExports.lazy(
  () => __vitePreload(() => import("./_jkd-toolkit-empty-module-Bo67f90Q.js"), true ? [] : void 0, import.meta.url)
);
const TOOLS_TABS = ["import-export", "diagnostics", "white-label"];
const LOCKED_TAB = "opacity-60 data-[state=active]:text-gray-700 data-[state=active]:after:bg-gray-400";
function ToolsPage() {
  const { availableModules, knowledgeBase } = useAppStore();
  const hasDiagnostics = availableModules.diagnostics === true;
  const hasWhiteLabel = availableModules.white_label === true;
  const gated = (present) => !present || false;
  const [tab, setTab] = useTabParam("import-export");
  const activeTab = TOOLS_TABS.includes(tab) ? tab : "import-export";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "@container/page space-y-6", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      PageHeader,
      {
        title: __("Tools", "jkd-toolkit"),
        description: __("Back up your settings, run health checks, or rebrand the theme as your own.", "jkd-toolkit"),
        hint: knowledgeBase.tools ? { url: knowledgeBase.tools } : void 0
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Tabs, { value: activeTab, onValueChange: setTab, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(TabsList, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(TabsTrigger, { value: "import-export", children: __("Import / Export", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(TabsTrigger, { value: "diagnostics", className: cn("gap-1.5", gated(hasDiagnostics) && LOCKED_TAB), children: [
          gated(hasDiagnostics) && /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 12, "aria-hidden": true }),
          __("Diagnostics", "jkd-toolkit")
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(TabsTrigger, { value: "white-label", className: cn("gap-1.5", gated(hasWhiteLabel) && LOCKED_TAB), children: [
          gated(hasWhiteLabel) && /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 12, "aria-hidden": true }),
          __("White-Label", "jkd-toolkit")
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(TabsContent, { value: "import-export", className: "space-y-6", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ImportExportTab, {}) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(TabsContent, { value: "diagnostics", className: "space-y-6", children: hasDiagnostics ? (
        // Module present: LicenseGate shows the real tab when licensed,
        // an "activate license" screen otherwise.
        /* @__PURE__ */ jsxRuntimeExports.jsx(LicenseGate, { feature: "diagnostics", children: /* @__PURE__ */ jsxRuntimeExports.jsx(reactExports.Suspense, { fallback: /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-64 w-full" }), children: /* @__PURE__ */ jsxRuntimeExports.jsx(DiagnosticsTab, {}) }) })
      ) : /* @__PURE__ */ jsxRuntimeExports.jsx(FeatureGate, { feature: "diagnostics" }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(TabsContent, { value: "white-label", className: "space-y-6", children: hasWhiteLabel ? /* @__PURE__ */ jsxRuntimeExports.jsx(LicenseGate, { feature: "white-label", children: /* @__PURE__ */ jsxRuntimeExports.jsx(reactExports.Suspense, { fallback: /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-64 w-full" }), children: /* @__PURE__ */ jsxRuntimeExports.jsx(WhiteLabelTab, {}) }) }) : /* @__PURE__ */ jsxRuntimeExports.jsx(FeatureGate, { feature: "white-label" }) })
    ] })
  ] });
}
export {
  ToolsPage as default
};
