import { u as useAppStore, P as PageHeader, d as cn, S as Skeleton, F as FeatureGate, _ as __vitePreload } from "./module-upgrade-Bw0Che5E.js";
import { j as jsxRuntimeExports, r as reactExports } from "./vendor-react-B05Tu29I.js";
import { _ as __ } from "./host-runtime-Cz65F_L8.js";
import { c as useTabParam, d as Tabs, e as TabsList, f as TabsTrigger, g as TabsContent, h as LicenseGate } from "./module-changelog-3d85E5Qs.js";
import { aT as Lock } from "./vendor-icons-Dx3hJlRj.js";
import "./vendor-query-BbOu8xYd.js";
import "./module-dashboard-CmCKk8Ox.js";
import "./vendor-radix-WY0W6de4.js";
import "./vendor-style-utils-BlsH02dj.js";
import "./vendor-state-BfDyFebf.js";
import "./module-announcements-WqdNpcGm.js";
const AICard = reactExports.lazy(
  () => __vitePreload(() => import("./_jkd-toolkit-empty-module-Bo67f90Q.js"), true ? [] : void 0, import.meta.url).then((m) => ({ default: m.AICard }))
);
const McpCard = reactExports.lazy(
  () => __vitePreload(() => import("./_jkd-toolkit-empty-module-Bo67f90Q.js"), true ? [] : void 0, import.meta.url).then((m) => ({ default: m.McpCard }))
);
const AI_TABS = ["mcp", "assistant"];
const LOCKED_TAB = "opacity-60 data-[state=active]:text-gray-700 data-[state=active]:after:bg-gray-400";
function AIPage() {
  const kbUrl = useAppStore((s) => s.knowledgeBase).ai;
  const hasAssistant = useAppStore((s) => s.availableModules.ai_assistant === true);
  const hasMcp = useAppStore((s) => s.availableModules.mcp === true);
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
        /* @__PURE__ */ jsxRuntimeExports.jsxs(TabsTrigger, { value: "mcp", className: cn("gap-1.5", !hasMcp && LOCKED_TAB), children: [
          !hasMcp && /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 12, "aria-hidden": true }),
          __("MCP", "jkd-toolkit")
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(TabsTrigger, { value: "assistant", className: cn("gap-1.5", assistantGated && LOCKED_TAB), children: [
          assistantGated && /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 12, "aria-hidden": true }),
          __("Assistant", "jkd-toolkit")
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(TabsContent, { value: "mcp", className: "space-y-6", children: hasMcp ? /* @__PURE__ */ jsxRuntimeExports.jsx(reactExports.Suspense, { fallback: /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-64 w-full max-w-card-action" }), children: /* @__PURE__ */ jsxRuntimeExports.jsx(McpCard, {}) }) : /* @__PURE__ */ jsxRuntimeExports.jsx(FeatureGate, { feature: "mcp" }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(TabsContent, { value: "assistant", className: "space-y-6", children: hasAssistant ? /* @__PURE__ */ jsxRuntimeExports.jsx(LicenseGate, { feature: "ai-assistant", children: /* @__PURE__ */ jsxRuntimeExports.jsx(reactExports.Suspense, { fallback: /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-64 w-full max-w-card-action" }), children: /* @__PURE__ */ jsxRuntimeExports.jsx(AICard, {}) }) }) : /* @__PURE__ */ jsxRuntimeExports.jsx(FeatureGate, { feature: "ai-assistant" }) })
    ] })
  ] });
}
export {
  AIPage as default
};
