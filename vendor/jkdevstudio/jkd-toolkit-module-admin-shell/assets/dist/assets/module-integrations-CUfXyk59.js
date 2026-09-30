import { j as jsxRuntimeExports, r as reactExports } from "./vendor-react-CBbdtnf2.js";
import { _ as __, s as sprintf } from "./host-runtime-BroS_2SK.js";
import { A as Alert, a as AlertTitle, b as AlertDescription } from "./module-dashboard-BXgWrf74.js";
import { u as useAppStore, j as jkdToast, a as apiFetch, b as apiFetchData, C as Card, c as CardContent, d as cn, B as Button, h as resolveUpgradeUrl, P as PageHeader, E as EmptyState, S as Skeleton } from "./module-upgrade-DYH5-6RU.js";
import { aW as WifiOff, u as ShieldAlert, aV as CircleAlert, I as Info, C as Crown, aF as KeyRound, L as LoaderCircle, aX as CircleArrowUp, ax as ExternalLink, V as RefreshCw } from "./vendor-icons-DuB5vqh7.js";
import { S as Switch, E as ErrorState } from "./module-preferences-Dqp0z2Pw.js";
import { b as useQueryClient, a as useQuery, u as useMutation } from "./vendor-query-CSqY8G1x.js";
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
function useIntegrations() {
  var _a;
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["integrations"],
    queryFn: async () => (await apiFetchData("integrations", void 0, __("Failed to load integrations.", "jkd-toolkit"))).integrations
  });
  const toggleMutation = useMutation({
    mutationFn: ({ slug, enabled }) => apiFetch(`integrations/${slug}/toggle`, {
      method: "POST",
      body: JSON.stringify({ enabled })
    }),
    // Optimistic UI: flip the switch in the cache the instant it is clicked, so
    // the toggle responds immediately; the server processes in the background and
    // onSettled reconciles the full state (activation, dependencies, ...).
    onMutate: async ({ slug, enabled }) => {
      await queryClient.cancelQueries({ queryKey: ["integrations"] });
      const previous = queryClient.getQueryData(["integrations"]);
      queryClient.setQueryData(
        ["integrations"],
        (old) => old == null ? void 0 : old.map((i) => i.slug === slug ? { ...i, enabled } : i)
      );
      return { previous };
    },
    onError: (_error, _vars, context) => {
      const previous = context == null ? void 0 : context.previous;
      if (previous) {
        queryClient.setQueryData(["integrations"], previous);
      }
      jkdToast({ type: "error", message: __("Could not update the integration.", "jkd-toolkit") });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["integrations"] });
      queryClient.invalidateQueries({ queryKey: ["onboarding"] });
    }
  });
  const installMutation = useMutation({
    mutationFn: (slug) => apiFetch(
      `integrations/${slug}/install`,
      { method: "POST" }
    ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["integrations"] });
    }
  });
  const activateMutation = useMutation({
    mutationFn: ({ slug, pluginFile }) => apiFetch(`integrations/${slug}/activate`, {
      method: "POST",
      body: JSON.stringify(pluginFile ? { plugin_file: pluginFile } : {})
    })
  });
  const updateMutation = useMutation({
    mutationFn: (slug) => apiFetch(`integrations/${slug}/update`, {
      method: "POST"
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["integrations"] });
      jkdToast({ type: "success", message: __("Integration updated.", "jkd-toolkit") });
    },
    onError: (e) => jkdToast({
      type: "error",
      message: e instanceof Error ? e.message : __("Could not update the integration.", "jkd-toolkit")
    })
  });
  const removeMutation = useMutation({
    mutationFn: (slug) => apiFetch(`integrations/${slug}/remove`, { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["integrations"] });
      jkdToast({ type: "success", message: __("Integration removed.", "jkd-toolkit") });
    },
    onError: (e) => jkdToast({
      type: "error",
      message: e instanceof Error ? e.message : __("Could not remove the integration.", "jkd-toolkit")
    })
  });
  const refreshMutation = useMutation({
    mutationFn: () => apiFetch("integrations/refresh", { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["integrations"] });
      jkdToast({ type: "success", message: __("Integrations refreshed.", "jkd-toolkit") });
    },
    onError: (e) => jkdToast({
      type: "error",
      message: e instanceof Error ? e.message : __("Could not refresh integrations.", "jkd-toolkit")
    })
  });
  return {
    integrations: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    toggle: toggleMutation.mutate,
    isToggling: toggleMutation.isPending,
    togglingSlug: toggleMutation.isPending ? ((_a = toggleMutation.variables) == null ? void 0 : _a.slug) ?? null : null,
    install: installMutation.mutateAsync,
    isInstalling: installMutation.isPending,
    installError: installMutation.error,
    activate: activateMutation.mutateAsync,
    isActivating: activateMutation.isPending,
    activateError: activateMutation.error,
    update: updateMutation.mutate,
    isUpdating: updateMutation.isPending,
    updatingSlug: updateMutation.isPending ? updateMutation.variables : null,
    remove: removeMutation.mutate,
    isRemoving: removeMutation.isPending,
    removingSlug: removeMutation.isPending ? removeMutation.variables : null,
    refresh: refreshMutation.mutate,
    isRefreshing: refreshMutation.isPending
  };
}
function useInstallProgress(slug, enabled) {
  return useQuery({
    queryKey: ["integrations", "install-progress", slug],
    queryFn: async () => (await apiFetchData(
      `integrations/${slug}/install/progress`,
      void 0,
      __("Failed to read install progress.", "jkd-toolkit")
    )).progress,
    enabled,
    refetchInterval: enabled ? 1e3 : false
  });
}
const colorMap = {
  red: "bg-red-500",
  blue: "bg-blue-500",
  orange: "bg-orange-500",
  amber: "bg-amber-500",
  emerald: "bg-emerald-500",
  gray: "bg-gray-500",
  brand: "bg-brand",
  pink: "bg-red-500",
  purple: "bg-blue-500",
  green: "bg-emerald-500",
  yellow: "bg-amber-500",
  teal: "bg-brand"
};
const phaseLabel = {
  pending: "Preparing...",
  downloading: "Downloading...",
  extracting: "Extracting...",
  installing: "Installing...",
  done: "Installed",
  failed: "Failed"
};
function IntegrationCard({
  integration,
  onToggle,
  isToggling,
  togglingSlug,
  onInstall,
  isInstalling,
  installingSlug,
  onActivate,
  isActivating,
  activatingSlug,
  onRemove,
  isRemoving,
  removingSlug,
  onUpdate,
  isUpdating,
  updatingSlug
}) {
  var _a, _b, _c;
  const bgClass = colorMap[integration.color] ?? "bg-gray-500";
  const isExternal = integration.type === "external";
  const isThisInstalling = isInstalling && installingSlug === integration.slug;
  const isThisActivating = isActivating && activatingSlug === integration.slug;
  const isThisRemoving = Boolean(isRemoving) && removingSlug === integration.slug;
  const isThisUpdating = Boolean(isUpdating) && updatingSlug === integration.slug;
  const marketing = !!((_a = window.__JKD_TOOLKIT__) == null ? void 0 : _a.upgradeCta);
  const removable = isExternal && !!integration.plugin_file;
  useEnvatoLimit();
  const proPluginActive = ((_c = (_b = window.__JKD_TOOLKIT__) == null ? void 0 : _b.pro_plugin) == null ? void 0 : _c.state) === "active";
  const { data: progress } = useInstallProgress(integration.slug, isThisInstalling);
  const unmetDeps = integration.dependencies.filter((dep) => dep.status !== "active");
  const needsTheme = unmetDeps.some((dep) => dep.type === "theme");
  const needsPlugin = unmetDeps.some((dep) => dep.type === "plugin");
  const dependencyMessage = needsTheme ? needsPlugin ? __("Activate the required theme and install the required plugins to enable this integration.", "jkd-toolkit") : __("This integration requires a different active theme.", "jkd-toolkit") : null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    Card,
    {
      className: cn(
        // h-full = stretch to the tallest card in the grid row (equal-height
        // neighbours); min-h is just the floor when a whole row is short.
        "relative flex h-full min-h-[168px] flex-col p-4",
        // Offline = managed locally (not in the Hub catalog): a dashed border
        // instead of the solid ring, plus the corner marker below.
        integration.offline && "border border-dashed border-muted-foreground/30 ring-0",
        integration.invalid && "ring-destructive/50"
      ),
      children: [
        integration.offline && /* @__PURE__ */ jsxRuntimeExports.jsx(
          "span",
          {
            className: "absolute right-3 top-3 text-muted-foreground/60",
            title: __("Managed locally - not part of the Hub catalog.", "jkd-toolkit"),
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(WifiOff, { className: "size-4", "aria-hidden": true })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "p-0 flex flex-1 flex-col gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-3", children: [
            integration.thumbnail ? /* @__PURE__ */ jsxRuntimeExports.jsx(
              "img",
              {
                src: integration.thumbnail,
                alt: "",
                "aria-hidden": "true",
                className: "w-10 h-10 rounded-full object-cover flex-shrink-0 bg-muted"
              }
            ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
              "div",
              {
                className: `w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-base flex-shrink-0 ${bgClass}`,
                "aria-hidden": "true",
                children: integration.name.charAt(0).toUpperCase()
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-medium text-foreground truncate", children: integration.name }),
                integration.version && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex-shrink-0 text-xs text-muted-foreground/60", children: [
                  "v",
                  integration.version
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-sm text-muted-foreground", children: integration.description })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-auto flex flex-col gap-3", children: [
            integration.dependencies.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-normal text-muted-foreground", children: __("Requires:", "jkd-toolkit") }),
              integration.dependencies.map((dep, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "span",
                {
                  className: cn(
                    "font-medium",
                    // An unmet dependency is marked right here rather than
                    // restated in a notice under the row.
                    dep.status === "active" ? "text-foreground" : "text-[var(--alert-warning-text)]"
                  ),
                  children: [
                    dep.name,
                    idx < integration.dependencies.length - 1 ? "," : ""
                  ]
                },
                `${dep.type}-${dep.slug}`
              ))
            ] }),
            integration.invalid && /* @__PURE__ */ jsxRuntimeExports.jsx(Alert, { variant: "error", icon: ShieldAlert, children: __("This plugin is not a verified integration.", "jkd-toolkit") }),
            dependencyMessage && (integration.state === "dependency_missing" || integration.state === "dependency_inactive") && /* @__PURE__ */ jsxRuntimeExports.jsx(Alert, { variant: "warning", icon: CircleAlert, children: dependencyMessage }),
            integration.state === "unavailable" && !isExternal && /* @__PURE__ */ jsxRuntimeExports.jsx(Alert, { variant: "info", icon: Info, children: __("Install the required plugins to enable this integration.", "jkd-toolkit") }),
            integration.state === "unavailable" && isExternal && integration.offline && /* @__PURE__ */ jsxRuntimeExports.jsx(Alert, { variant: "info", icon: Info, children: __("This integration is registered locally and not available on the Hub. Install and activate its plugin to enable it.", "jkd-toolkit") }),
            integration.state === "toolkit_outdated" && /* @__PURE__ */ jsxRuntimeExports.jsx(Alert, { variant: "warning", icon: CircleAlert, children: sprintf(
              /* translators: %s: version number. */
              __("Needs version %s or newer of the toolkit. Update the theme to turn this on.", "jkd-toolkit"),
              integration.requires_toolkit ?? ""
            ) }),
            integration.state === "gated" && (marketing ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, variant: "primary", size: "sm", className: "self-start", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { href: resolveUpgradeUrl() || "#/upgrade", target: "_blank", rel: "noopener noreferrer", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Crown, { size: 14, "aria-hidden": true }),
              __("Upgrade to Pro", "jkd-toolkit")
            ] }) }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "flex items-center gap-1.5 text-sm text-muted-foreground", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(KeyRound, { size: 14, "aria-hidden": true }),
              !proPluginActive ? __("Pro plugin required", "jkd-toolkit") : __("Required license", "jkd-toolkit")
            ] })),
            isExternal && integration.state === "available" && /* @__PURE__ */ jsxRuntimeExports.jsx(
              Button,
              {
                type: "button",
                variant: "primary",
                size: "sm",
                className: "self-start",
                disabled: isThisInstalling,
                onClick: () => onInstall(integration.slug),
                children: isThisInstalling ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 14, className: "animate-spin" }),
                  progress ? phaseLabel[progress.phase] : phaseLabel.pending
                ] }) : __("Install", "jkd-toolkit")
              }
            ),
            isExternal && integration.state === "installed" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Switch,
                {
                  checked: false,
                  disabled: isThisActivating,
                  "aria-label": integration.name,
                  onCheckedChange: () => onActivate(integration.slug, integration.companion_file ?? void 0).then(
                    () => window.location.reload()
                  )
                }
              ),
              isThisActivating && /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 14, className: "animate-spin text-muted-foreground", "aria-hidden": true })
            ] }),
            (integration.state === "active" || integration.state === "inactive") && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Switch,
                {
                  checked: integration.enabled,
                  onCheckedChange: (checked) => onToggle(integration.slug, Boolean(checked)),
                  disabled: Boolean(isToggling) && togglingSlug === integration.slug
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
                isExternal && integration.update_available && /* @__PURE__ */ jsxRuntimeExports.jsx(
                  Button,
                  {
                    type: "button",
                    variant: "secondary",
                    size: "sm",
                    disabled: isThisUpdating,
                    onClick: () => onUpdate == null ? void 0 : onUpdate(integration.slug),
                    children: isThisUpdating ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 14, className: "animate-spin" }),
                      __("Updating...", "jkd-toolkit")
                    ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleArrowUp, { size: 14 }),
                      integration.latest_version ? sprintf(
                        /* translators: %s: version */
                        __("Update to %s", "jkd-toolkit"),
                        integration.latest_version
                      ) : __("Update", "jkd-toolkit")
                    ] })
                  }
                ),
                isExternal && integration.update_withheld && // An update EXISTS but is held back: the user is entitled to know
                // that, and to know the fix is updating the theme rather than
                // touching this plugin.
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: sprintf(
                  /* translators: %s: version number. */
                  __("Update held back - needs toolkit %s", "jkd-toolkit"),
                  integration.requires_toolkit ?? ""
                ) }),
                removable && onRemove && // Remove is enabled only while the integration is OFF (inactive).
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  Button,
                  {
                    type: "button",
                    variant: "link",
                    size: "sm",
                    className: "h-auto p-0 text-destructive underline",
                    disabled: integration.state === "active" || isThisRemoving,
                    onClick: () => onRemove(integration.slug),
                    children: isThisRemoving ? __("Removing...", "jkd-toolkit") : __("Remove", "jkd-toolkit")
                  }
                )
              ] })
            ] })
          ] })
        ] })
      ]
    }
  );
}
function RequirementsAlert(_props) {
  return null;
}
const envatoLogo = "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2024%2024'%20fill='%2387e64b'%20aria-hidden='true'%3e%3cpath%20d='M12.87%2021.37a1.1%201.1%200%201%201-2.2%200%201.1%201.1%200%200%201%202.2%200zm5.23-7.5-6.2.66c-.12.01-.17-.13-.08-.2l6.07-4.72c.39-.32.65-.82.54-1.36-.1-.82-.79-1.36-1.65-1.25l-6.6.96c-.12.02-.18-.13-.09-.2l6.54-4.99c1.29-1%201.4-2.97.22-4.12-1.08-1.07-2.8-1.04-3.87.04L2.4%209.39c-.39.43-.57%201-.47%201.61.18.97%201.15%201.61%202.12%201.43l5.68-1.16c.12-.02.19.14.08.21l-6.3%204.03c-.79.5-1.15%201.4-.9%202.29.25%201.18%201.44%201.86%202.58%201.57l9.43-2.32c.1-.03.18.1.11.18l-1.47%201.81c-.39.5.25%201.18.79.79l4.84-3.97c.86-.72.29-2.12-.82-2z'%3e%3c/path%3e%3c/svg%3e";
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
        upgradeUrl && /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, variant: "link", size: "sm", className: "h-auto p-0 font-medium text-current underline underline-offset-2 hover:decoration-2", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { href: upgradeUrl, target: "_blank", rel: "noopener noreferrer", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Crown, { "data-icon": "inline-start", "aria-hidden": true }),
          __("Upgrade your license", "jkd-toolkit")
        ] }) }),
        kbUrl && /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, variant: "link", size: "sm", className: "h-auto p-0 font-medium text-current underline underline-offset-2 hover:decoration-2", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { href: kbUrl, target: "_blank", rel: "noopener noreferrer", children: [
          __("What an Envato license covers", "jkd-toolkit"),
          /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { "data-icon": "inline-end", "aria-hidden": true })
        ] }) })
      ] })
    ] })
  ] });
}
function IntegrationCardSkeleton() {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "min-h-[168px] rounded-lg" });
}
function IntegrationsPage() {
  const {
    integrations,
    isLoading,
    isError,
    error,
    toggle,
    isToggling,
    togglingSlug,
    install,
    isInstalling,
    activate,
    isActivating,
    update,
    isUpdating,
    updatingSlug,
    remove,
    isRemoving,
    removingSlug,
    refresh,
    isRefreshing
  } = useIntegrations();
  const kbUrl = useAppStore((s) => s.knowledgeBase).integrations;
  const hint = kbUrl ? { url: kbUrl } : void 0;
  useEnvatoLimit();
  const hasHubLayer = useAppStore((s) => s.availableModules.integrations_hub === true);
  const [installingSlug, setInstallingSlug] = reactExports.useState(null);
  const [activatingSlug, setActivatingSlug] = reactExports.useState(null);
  if (isLoading) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "@container/page space-y-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(PageHeader, { title: __("Integrations", "jkd-toolkit"), description: __("Connect other plugins to your theme.", "jkd-toolkit"), hint }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 @md/page:grid-cols-2 @2xl/page:grid-cols-3 @4xl/page:grid-cols-4 gap-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(IntegrationCardSkeleton, {}),
        /* @__PURE__ */ jsxRuntimeExports.jsx(IntegrationCardSkeleton, {}),
        /* @__PURE__ */ jsxRuntimeExports.jsx(IntegrationCardSkeleton, {}),
        /* @__PURE__ */ jsxRuntimeExports.jsx(IntegrationCardSkeleton, {})
      ] })
    ] });
  }
  if (isError) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(PageHeader, { title: __("Integrations", "jkd-toolkit"), description: __("Connect other plugins to your theme.", "jkd-toolkit"), hint }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(ErrorState, { message: (error == null ? void 0 : error.message) ?? __("Failed to load integrations.", "jkd-toolkit") })
    ] });
  }
  const list = integrations ?? [];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "@container/page space-y-6", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      PageHeader,
      {
        title: __("Integrations", "jkd-toolkit"),
        description: __("Plugins your theme works with. Turn on the ones you want.", "jkd-toolkit"),
        hint,
        actions: hasHubLayer ? /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { variant: "primary", size: "sm", onClick: () => refresh(), disabled: isRefreshing, children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { size: 15, "aria-hidden": true, className: cn(isRefreshing && "animate-spin") }),
          __("Refresh", "jkd-toolkit")
        ] }) : void 0
      }
    ),
    list.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(RequirementsAlert, { feature: "integrations" }),
    list.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(EmptyState, { description: __("Your theme has not added any integrations yet.", "jkd-toolkit") }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-1 @md/page:grid-cols-2 @2xl/page:grid-cols-3 @4xl/page:grid-cols-4 gap-4", children: list.map((integration) => /* @__PURE__ */ jsxRuntimeExports.jsx(
      IntegrationCard,
      {
        integration,
        onToggle: (slug, enabled) => toggle({ slug, enabled }),
        isToggling,
        togglingSlug,
        onInstall: async (slug) => {
          setInstallingSlug(slug);
          try {
            await install(slug);
          } finally {
            setInstallingSlug(null);
          }
        },
        isInstalling,
        installingSlug,
        onActivate: async (slug, pluginFile) => {
          setActivatingSlug(slug);
          try {
            await activate({ slug, pluginFile });
          } finally {
            setActivatingSlug(null);
          }
        },
        isActivating,
        activatingSlug,
        onUpdate: (slug) => update(slug),
        isUpdating,
        updatingSlug,
        onRemove: (slug) => remove(slug),
        isRemoving,
        removingSlug
      },
      integration.slug
    )) })
  ] });
}
const IntegrationsPage$1 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: IntegrationsPage
}, Symbol.toStringTag, { value: "Module" }));
export {
  EnvatoLimitNotice as E,
  IntegrationsPage$1 as I,
  RequirementsAlert as R,
  useEnvatoLimit as u
};
