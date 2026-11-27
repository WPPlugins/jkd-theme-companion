import { j as jsxRuntimeExports, r as reactExports } from "./vendor-react-B05Tu29I.js";
import { _ as __, s as sprintf } from "./host-runtime-Cz65F_L8.js";
import { T as Tooltip, o as TooltipTrigger, B as Button, q as TooltipContent, j as jkdToast, a as apiFetch, b as apiFetchData, C as Card, c as CardContent, d as cn, u as useAppStore, P as PageHeader, E as EmptyState, S as Skeleton } from "./module-upgrade-Bw0Che5E.js";
import { u as useEnvatoLimit, U as UpgradeButton, E as ErrorState, R as RequirementsAlert } from "./module-changelog-3d85E5Qs.js";
import { A as Alert } from "./module-dashboard-CmCKk8Ox.js";
import { S as Switch } from "./module-preferences-BYcf65yk.js";
import { aO as KeyRound, I as Info, bb as WifiOff, E as ShieldAlert, b3 as CircleAlert, C as Crown, L as LoaderCircle, b4 as CircleArrowUp, a5 as RefreshCw } from "./vendor-icons-Dx3hJlRj.js";
import { b as useQueryClient, a as useQuery, u as useMutation } from "./vendor-query-BbOu8xYd.js";
function NotInLicenseNotice({ reason }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Alert, { variant: "warning", icon: KeyRound, className: "py-2", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1.5", children: [
    __("Not in your license", "jkd-toolkit"),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Tooltip, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        Button,
        {
          type: "button",
          variant: "ghost",
          size: "icon-xs",
          className: "-my-1 text-current hover:bg-transparent hover:text-current hover:opacity-70 aria-expanded:bg-transparent",
          "aria-label": __("Why is this not in my license?", "jkd-toolkit"),
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(Info, { size: 14, "aria-hidden": true })
        }
      ) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(TooltipContent, { children: reason })
    ] })
  ] }) });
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
    },
    onError: (e, slug) => {
      const message = e instanceof Error && e.message ? e.message : __("Could not install the integration.", "jkd-toolkit");
      queryClient.setQueryData(["integrations", "install-progress", slug], {
        phase: "failed",
        error: message
      });
      jkdToast({ type: "error", message });
    }
  });
  const activateMutation = useMutation({
    mutationFn: (slug) => apiFetch(`integrations/${slug}/activate`, {
      method: "POST"
    }),
    onError: (e) => jkdToast({
      type: "error",
      message: e instanceof Error && e.message ? e.message : __("Could not activate the integration.", "jkd-toolkit")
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
  const removable = isExternal && integration.state === "installed";
  const { upgradeUrl: envatoUpgradeUrl } = useEnvatoLimit();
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
            integration.state === "unsupported" && /* @__PURE__ */ jsxRuntimeExports.jsx(Alert, { variant: "warning", icon: CircleAlert, children: __("This integration doesn't work with your theme.", "jkd-toolkit") }),
            integration.state === "gated" && (integration.withheld ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                NotInLicenseNotice,
                {
                  reason: __("Envato licenses include the integrations that ship with the theme. This one comes with a license bought from us.", "jkd-toolkit")
                }
              ),
              envatoUpgradeUrl && /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, variant: "primary", size: "sm", className: "w-full", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { href: envatoUpgradeUrl, target: "_blank", rel: "noopener noreferrer", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Crown, { size: 14, "aria-hidden": true }),
                __("Upgrade license", "jkd-toolkit")
              ] }) })
            ] }) : marketing ? /* @__PURE__ */ jsxRuntimeExports.jsx(UpgradeButton, { className: "self-start" }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "flex items-center gap-1.5 text-sm text-muted-foreground", children: [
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
            isExternal && integration.state === "available" && !isThisInstalling && (progress == null ? void 0 : progress.phase) === "failed" && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-destructive", children: progress.error || __("The install failed.", "jkd-toolkit") }),
            isExternal && integration.state === "installed" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Switch,
                {
                  checked: false,
                  disabled: isThisActivating,
                  "aria-label": integration.name,
                  onCheckedChange: () => onActivate(integration.slug).then((ok) => {
                    if (ok) {
                      window.location.reload();
                    }
                  })
                }
              ),
              isThisActivating && /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 14, className: "animate-spin text-muted-foreground", "aria-hidden": true }),
              removable && onRemove && /* @__PURE__ */ jsxRuntimeExports.jsx(
                Button,
                {
                  type: "button",
                  variant: "link",
                  size: "sm",
                  className: "h-auto p-0 text-destructive underline",
                  disabled: isThisRemoving || isThisActivating,
                  onClick: () => onRemove(integration.slug),
                  children: isThisRemoving ? __("Removing...", "jkd-toolkit") : __("Remove", "jkd-toolkit")
                }
              )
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
                    variant: "primary",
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
                ) })
              ] })
            ] })
          ] })
        ] })
      ]
    }
  );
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
  const siteAdmin = useAppStore((s) => s.siteAdmin);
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
        actions: hasHubLayer && siteAdmin ? /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { variant: "primary", size: "sm", onClick: () => refresh(), disabled: isRefreshing, children: [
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
          } catch {
          } finally {
            setInstallingSlug(null);
          }
        },
        isInstalling,
        installingSlug,
        onActivate: async (slug) => {
          setActivatingSlug(slug);
          try {
            await activate(slug);
            return true;
          } catch {
            return false;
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
  IntegrationsPage$1 as I,
  NotInLicenseNotice as N
};
