import { r as reactExports, j as jsxRuntimeExports, L as Link, u as useParams, N as Navigate } from "./vendor-react-CBbdtnf2.js";
import { s as sprintf, _ as __, b as _n, a as _x } from "./host-runtime-BroS_2SK.js";
import { a as apiFetch, E as EmptyState, t as TooltipProvider, C as Card, c as CardContent, d as cn, T as Tooltip, k as TooltipTrigger, B as Button, l as TooltipContent, j as jkdToast, S as Skeleton, u as useAppStore, e as cva, P as PageHeader, F as FeatureGate } from "./module-upgrade-DYH5-6RU.js";
import { L as LicenseGate } from "./module-tools-_vr-GGOA.js";
import { a as useQuery, b as useQueryClient, u as useMutation } from "./vendor-query-CSqY8G1x.js";
import { B as Badge, c as ProChip, u as useProLock } from "./module-dashboard-BXgWrf74.js";
import { E as ErrorState, L as Label, S as Switch, I as Input, i as inputBaseClass } from "./module-preferences-Dqp0z2Pw.js";
import { O as OverlayModal } from "./module-announcements-CqNiIKBp.js";
import { g as SquarePen, f as Trash2, ak as Type, X, m as Search, aJ as Lock, V as RefreshCw, aI as Check, b3 as FileType, Z as Upload, b4 as Monitor, C as Crown, D as Download, a as PackagePlus, b5 as EyeOff, a9 as Eye, ax as ExternalLink } from "./vendor-icons-DuB5vqh7.js";
import { S as Select, i as SelectTrigger, j as SelectValue, k as SelectContent, l as SelectItem, U as UploadZone } from "./module-demo-import-D6KpqMih.js";
import { R as RequirementsAlert } from "./module-integrations-CUfXyk59.js";
import "./vendor-radix-kMlXHT5m.js";
import "./vendor-style-utils-BlsH02dj.js";
import "./vendor-state-BlEJknwa.js";
function useFontsLibrary() {
  return useQuery({
    queryKey: ["fonts", "library"],
    // `items` = the editable curated library; `native` = the live WordPress fonts
    // (Appearance > Fonts), which only the font pickers merge in (the Library page
    // ignores `native`).
    queryFn: () => apiFetch("fonts/library")
  });
}
function useFontsCatalog(params = {}) {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", String(params.page));
  if (params.per_page) searchParams.set("per_page", String(params.per_page));
  if (params.search) searchParams.set("search", params.search);
  if (params.source) searchParams.set("source", params.source);
  const qs = searchParams.toString();
  return useQuery({
    queryKey: ["fonts", "catalog", params],
    queryFn: () => apiFetch(
      `fonts/catalog${qs ? `?${qs}` : ""}`
    )
  });
}
function useFontsProviders() {
  return useQuery({
    queryKey: ["fonts", "providers"],
    queryFn: () => apiFetch("fonts/providers")
  });
}
function useAddToLibrary() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => apiFetch("fonts/library", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["fonts", "library"] });
      qc.invalidateQueries({ queryKey: ["onboarding"] });
    }
  });
}
function useRemoveFromLibrary() {
  return useMutation({
    mutationFn: (slug) => apiFetch(`fonts/library/${slug}`, { method: "DELETE" })
  });
}
function useUpdateLibraryEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => apiFetch(`fonts/library/${payload.slug}`, {
      method: "PATCH",
      body: JSON.stringify({
        variants: payload.variants,
        subsets: payload.subsets,
        variable: payload.variable
      })
    }),
    onSuccess: (_data, variables) => {
      qc.setQueryData(
        ["fonts", "library"],
        (old) => old ? {
          ...old,
          items: old.items.map(
            (it) => it.slug === variables.slug ? {
              ...it,
              selected_variants: variables.variants,
              selected_subsets: variables.subsets,
              variable: variables.variable
            } : it
          )
        } : old
      );
      qc.invalidateQueries({ queryKey: ["fonts", "library"] });
    }
  });
}
function useUploadFont() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (formData) => {
      var _a, _b;
      const response = await fetch(
        `${((_a = window.__JKD_TOOLKIT__) == null ? void 0 : _a.rest_url) ?? "/wp-json/jkd-toolkit/v1/"}fonts/upload`,
        {
          method: "POST",
          headers: { "X-WP-Nonce": ((_b = window.__JKD_TOOLKIT__) == null ? void 0 : _b.nonce) ?? "" },
          credentials: "same-origin",
          body: formData
        }
      );
      let payload = null;
      try {
        payload = await response.json();
      } catch {
      }
      if (!response.ok) {
        const message = payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string" ? payload.error : sprintf(__("Upload failed (HTTP %d).", "jkd-toolkit"), response.status);
        throw new Error(message);
      }
      return payload;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["fonts", "library"] });
      qc.invalidateQueries({ queryKey: ["fonts", "catalog"] });
      qc.invalidateQueries({ queryKey: ["onboarding"] });
    }
  });
}
function useConfigureProvider() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ slug, credentials }) => apiFetch(`fonts/providers/${slug}/configure`, {
      method: "POST",
      body: JSON.stringify(credentials)
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["fonts", "providers"] });
    }
  });
}
function useTestProvider() {
  return useMutation({
    mutationFn: (slug) => apiFetch(`fonts/providers/${slug}/test`, {
      method: "POST"
    })
  });
}
function useRefreshCatalog() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (provider) => apiFetch("fonts/catalog/refresh", {
      method: "POST",
      body: JSON.stringify(provider ? { provider } : {})
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["fonts", "catalog"] });
    }
  });
}
const requested = /* @__PURE__ */ new Set();
function useFontPreview(fonts) {
  const key = fonts.map((f) => `${f.source}:${f.family}`).join("|");
  reactExports.useEffect(() => {
    const fresh = fonts.filter((f) => f.family !== "" && !requested.has(`${f.source}:${f.family}`));
    fresh.forEach((f) => requested.add(`${f.source}:${f.family}`));
    const google = fresh.filter((f) => f.source === "google").map((f) => f.family);
    if (google.length > 0) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "https://fonts.googleapis.com/css2?" + google.map((f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}`).join("&") + "&display=swap";
      document.head.appendChild(link);
    }
    const faces = fresh.filter((f) => f.source === "custom").flatMap(
      (f) => (f.variants ?? []).filter((v) => v.file_url).map(
        (v) => `@font-face{font-family:'${f.family}';src:url('${v.file_url}');font-weight:${v.weight};font-style:${v.style};font-display:swap;}`
      )
    );
    if (faces.length > 0) {
      const style = document.createElement("style");
      style.textContent = faces.join("\n");
      document.head.appendChild(style);
    }
  }, [key]);
}
function sourceBadgeClass(source) {
  switch (source) {
    case "google":
      return "bg-sky-100 text-sky-600 [--slab-edge:var(--edge-badge-google)]";
    case "typekit":
    case "adobe":
      return "bg-red-100 text-red-700 [--slab-edge:var(--edge-badge-error)]";
    case "custom":
      return "bg-purple-100 text-purple-700 [--slab-edge:var(--edge-badge-custom)]";
    default:
      return "bg-secondary text-secondary-foreground [--slab-edge:var(--edge)]";
  }
}
const AXIS_LABELS = {
  wght: "weight",
  wdth: "width",
  opsz: "optical size",
  slnt: "slant"
};
function axisSummary(axes) {
  return Object.entries(axes).map(([tag, [min, max]]) => `${AXIS_LABELS[tag] ?? tag} ${min}-${max}`).join(", ");
}
function variantLabel(v) {
  return v.style === "italic" ? `${v.weight} Italic` : String(v.weight);
}
function variantKey(v) {
  return v.style === "italic" ? `${v.weight}italic` : String(v.weight);
}
function Chip({
  active,
  onClick,
  children
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "button",
    {
      type: "button",
      onClick,
      "aria-pressed": active,
      className: cn(
        "inline-flex h-5 items-center rounded-full px-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
        active ? "bg-foreground text-background" : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
      ),
      children
    }
  );
}
function EditModal({ item, saving, onClose, onSave }) {
  const allVariantKeys = item.variants.map(variantKey);
  const [selectedVariants, setSelectedVariants] = reactExports.useState(
    item.selected_variants.length ? item.selected_variants : allVariantKeys
  );
  const [selectedSubsets, setSelectedSubsets] = reactExports.useState(
    item.selected_subsets.length ? item.selected_subsets : item.subsets
  );
  const [variable, setVariable] = reactExports.useState(item.variable);
  const axes = axisSummary(item.axes ?? {});
  const toggleIn = (list, v) => list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
  const noneSelected = selectedVariants.length === 0;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    OverlayModal,
    {
      open: true,
      onOpenChange: (next) => {
        if (!next && !saving) onClose();
      },
      ariaLabel: sprintf(__("Edit %s", "jkd-toolkit"), item.family),
      align: "center",
      panelClassName: "flex max-h-[80vh] max-w-lg flex-col",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-shrink-0 items-center gap-2.5 border-b border-border px-5 py-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Type, { size: 18, "aria-hidden": true }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("h2", { className: "text-base font-medium leading-none text-foreground", children: [
            __("Edit", "jkd-toolkit"),
            " ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { fontFamily: `'${item.family}', sans-serif` }, children: item.family })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              "aria-label": __("Close", "jkd-toolkit"),
              onClick: onClose,
              disabled: saving,
              className: "ml-auto -mr-1.5 flex size-7 cursor-pointer appearance-none items-center justify-center border-0 bg-transparent p-0 text-muted-foreground shadow-none outline-none transition-colors hover:text-foreground disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 18, "aria-hidden": true })
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground", children: __("Choose which variants and subsets load on your site for this family.", "jkd-toolkit") }),
          axes !== "" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-4 rounded-lg border border-border bg-muted/40 px-3.5 py-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: "jkd-font-variable", className: "block leading-snug", children: __("Variable font", "jkd-toolkit") }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-xs leading-relaxed text-muted-foreground", children: __("Loads one file that covers the ranges below, instead of a separate file per weight.", "jkd-toolkit") }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-xs leading-relaxed text-muted-foreground", children: sprintf(__("Ranges: %s.", "jkd-toolkit"), axes) })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              Switch,
              {
                id: "jkd-font-variable",
                checked: variable,
                onCheckedChange: setVariable
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mb-2 text-sm font-medium text-foreground", children: sprintf(__("Variants (%1$d/%2$d)", "jkd-toolkit"), selectedVariants.length, item.variants.length) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-1.5", children: item.variants.map((v) => {
              const key = variantKey(v);
              return /* @__PURE__ */ jsxRuntimeExports.jsx(
                Chip,
                {
                  active: selectedVariants.includes(key),
                  onClick: () => setSelectedVariants((prev) => toggleIn(prev, key)),
                  children: variantLabel(v)
                },
                key
              );
            }) }),
            noneSelected && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 text-xs text-amber-600", children: __("Select at least one variant.", "jkd-toolkit") })
          ] }),
          item.subsets.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mb-2 text-sm font-medium text-foreground", children: sprintf(__("Subsets (%1$d/%2$d)", "jkd-toolkit"), selectedSubsets.length, item.subsets.length) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-1.5", children: item.subsets.map((s) => /* @__PURE__ */ jsxRuntimeExports.jsx(
              Chip,
              {
                active: selectedSubsets.includes(s),
                onClick: () => setSelectedSubsets((prev) => toggleIn(prev, s)),
                children: s
              },
              s
            )) })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-shrink-0 justify-end gap-2 border-t border-border px-5 py-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "secondary", size: "sm", onClick: onClose, disabled: saving, children: __("Cancel", "jkd-toolkit") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Button,
            {
              variant: "primary",
              size: "sm",
              onClick: () => onSave(selectedVariants, selectedSubsets, variable),
              loading: saving,
              loadingText: __("Saving", "jkd-toolkit"),
              disabled: noneSelected,
              children: __("Save changes", "jkd-toolkit")
            }
          )
        ] })
      ]
    }
  );
}
function LibraryRowSkeleton() {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { size: "sm", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "flex items-center gap-4", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-4 w-40" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-3 w-64" })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "size-8 rounded-lg" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "size-8 rounded-lg" })
  ] }) });
}
const REMOVE_ANIM_MS = 300;
function FontsLibraryPage() {
  const qc = useQueryClient();
  const { data, isLoading, isError, error, refetch } = useFontsLibrary();
  const remove = useRemoveFromLibrary();
  const update = useUpdateLibraryEntry();
  const [editItem, setEditItem] = reactExports.useState(null);
  const [exitingSlugs, setExitingSlugs] = reactExports.useState(() => /* @__PURE__ */ new Set());
  useFontPreview((data == null ? void 0 : data.items) ?? []);
  if (isLoading) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(LibraryRowSkeleton, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx(LibraryRowSkeleton, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx(LibraryRowSkeleton, {})
    ] });
  }
  if (isError) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      ErrorState,
      {
        message: error instanceof Error ? error.message : __("Failed to load font library.", "jkd-toolkit"),
        onRetry: () => refetch()
      }
    );
  }
  const items = (data == null ? void 0 : data.items) ?? [];
  if (items.length === 0) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      EmptyState,
      {
        description: __("Your library is empty - add fonts from the Catalog or upload custom files.", "jkd-toolkit")
      }
    );
  }
  const handleRemove = (item) => {
    const ok = window.confirm(
      sprintf(
        __('Remove "%s" from your library? Anywhere it is used will switch back to the default font.', "jkd-toolkit"),
        item.family
      )
    );
    if (!ok) return;
    const slug = item.slug;
    setExitingSlugs((prev) => new Set(prev).add(slug));
    remove.mutate(slug, {
      onSuccess: () => {
        window.setTimeout(() => {
          qc.setQueryData(
            ["fonts", "library"],
            (old) => old ? { ...old, items: old.items.filter((i) => i.slug !== slug) } : old
          );
        }, REMOVE_ANIM_MS);
        qc.invalidateQueries({ queryKey: ["onboarding"] });
        jkdToast({ type: "success", message: sprintf(__("%s removed.", "jkd-toolkit"), item.family) });
      },
      onError: (e) => {
        setExitingSlugs((prev) => {
          const next = new Set(prev);
          next.delete(slug);
          return next;
        });
        jkdToast({
          type: "error",
          message: e instanceof Error ? e.message : sprintf(__("Could not remove %s.", "jkd-toolkit"), item.family)
        });
      }
    });
  };
  const handleSave = (variants, subsets, variable) => {
    if (!editItem) return;
    update.mutate(
      { slug: editItem.slug, variants, subsets, variable },
      {
        onSuccess: () => {
          jkdToast({ type: "success", message: sprintf(__("Changes saved for %s.", "jkd-toolkit"), editItem.family) });
          setEditItem(null);
        },
        onError: (e) => jkdToast({ type: "error", message: e instanceof Error ? e.message : __("Could not save changes.", "jkd-toolkit") })
      }
    );
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(TooltipProvider, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { children: items.map((item) => {
      const isRemoving = exitingSlugs.has(item.slug);
      const activeVariants = item.selected_variants.length || item.variants.length;
      const activeSubsets = item.selected_subsets.length || item.subsets.length;
      return /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          className: cn(
            // overflow-hidden only while collapsing - otherwise it clips the
            // Card's slab edge (a box-shadow), flattening the row.
            "transition-all duration-300 ease-out",
            isRemoving ? "mb-0 max-h-0 scale-95 overflow-hidden opacity-0" : "mb-3 max-h-40 last:mb-0"
          ),
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { size: "sm", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "flex items-center gap-4", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "p",
                {
                  className: "truncate text-base font-semibold leading-tight text-foreground",
                  style: { fontFamily: `'${item.family}', sans-serif` },
                  children: item.family
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-1 flex items-center gap-2 flex-wrap", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { size: "sm", className: cn("capitalize", sourceBadgeClass(item.source)), children: item.source }),
                item.available ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: sprintf(
                    _n("%d variant", "%d variants", activeVariants, "jkd-toolkit"),
                    activeVariants
                  ) }),
                  item.subsets.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs text-muted-foreground", children: [
                    "- ",
                    sprintf(
                      _n("%d subset", "%d subsets", activeSubsets, "jkd-toolkit"),
                      activeSubsets
                    )
                  ] })
                ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { size: "sm", variant: "warning", children: __("Unavailable", "jkd-toolkit") }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: item.source === "typekit" ? __("Requires an active Typekit kit on this site.", "jkd-toolkit") : __("Not available in the current catalog.", "jkd-toolkit") })
                ] })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex shrink-0 items-center gap-0.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(Tooltip, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                  Button,
                  {
                    variant: "ghost",
                    size: "icon-sm",
                    className: "text-muted-foreground hover:bg-secondary hover:text-foreground",
                    onClick: () => setEditItem(item),
                    disabled: isRemoving || !item.available,
                    "aria-label": __("Edit", "jkd-toolkit"),
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(SquarePen, { size: 15 })
                  }
                ) }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(TooltipContent, { children: __("Edit", "jkd-toolkit") })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(Tooltip, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                  Button,
                  {
                    variant: "ghost",
                    size: "icon-sm",
                    className: "text-muted-foreground hover:bg-destructive/10 hover:text-destructive",
                    onClick: () => handleRemove(item),
                    loading: isRemoving,
                    "aria-label": __("Remove", "jkd-toolkit"),
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 15 })
                  }
                ) }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(TooltipContent, { children: __("Remove", "jkd-toolkit") })
              ] })
            ] })
          ] }) })
        },
        item.slug
      );
    }) }),
    editItem && /* @__PURE__ */ jsxRuntimeExports.jsx(
      EditModal,
      {
        item: editItem,
        saving: update.isPending,
        onClose: () => {
          if (!update.isPending) setEditItem(null);
        },
        onSave: handleSave
      }
    )
  ] });
}
function useDebouncedValue(value, delay = 250) {
  const [debounced, setDebounced] = reactExports.useState(value);
  reactExports.useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
const PER_PAGE = 25;
function CatalogCardSkeleton() {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "flex flex-col gap-2", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-5 w-32" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-4 w-full" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-4 w-2/3" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-5 w-16 rounded-full mt-1" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-8 w-full rounded-lg mt-2" })
  ] }) });
}
function Pagination({
  page,
  totalPages,
  isFetching,
  onChange,
  className
}) {
  if (totalPages <= 1) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: cn("flex items-center justify-between gap-2", className), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      Button,
      {
        variant: "secondary",
        size: "sm",
        onClick: () => onChange(Math.max(1, page - 1)),
        disabled: page === 1 || isFetching,
        children: __("Previous", "jkd-toolkit")
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-muted-foreground", children: sprintf(__("Page %1$d / %2$d", "jkd-toolkit"), page, totalPages) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      Button,
      {
        variant: "secondary",
        size: "sm",
        onClick: () => onChange(Math.min(totalPages, page + 1)),
        disabled: page === totalPages || isFetching,
        children: __("Next", "jkd-toolkit")
      }
    )
  ] });
}
function ResultsBar({
  total,
  isFetching,
  page,
  totalPages,
  onChange,
  className
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: cn("flex items-center justify-between gap-2", className), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-sm text-muted-foreground", "aria-live": "polite", children: [
      sprintf(_n("%d font found", "%d fonts found", total, "jkd-toolkit"), total),
      isFetching && ` - ${__("updating...", "jkd-toolkit")}`
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      Pagination,
      {
        page,
        totalPages,
        isFetching,
        onChange
      }
    )
  ] });
}
function FontsCatalogPage() {
  const [searchInput, setSearchInput] = reactExports.useState("");
  const [source, setSource] = reactExports.useState("");
  const [page, setPage] = reactExports.useState(1);
  const search = useDebouncedValue(searchInput, 250);
  reactExports.useEffect(() => {
    setPage(1);
  }, [search, source]);
  const { data, isLoading, isFetching, isError, error, refetch } = useFontsCatalog({
    page,
    per_page: PER_PAGE,
    search,
    source
  });
  const { data: library } = useFontsLibrary();
  const { data: providersData } = useFontsProviders();
  const add = useAddToLibrary();
  const refresh = useRefreshCatalog();
  const isProEdition = useAppStore((s) => s.availableModules.license === true);
  const providerSlugs = reactExports.useMemo(
    () => new Set(((providersData == null ? void 0 : providersData.providers) ?? []).map((p) => p.slug)),
    [providersData]
  );
  const sourceOptions = [
    { value: "all", label: __("All sources", "jkd-toolkit"), locked: false },
    { value: "system", label: __("System", "jkd-toolkit"), locked: false },
    // Google is a single source. While unlicensed it reads as the self-hosted
    // catalog plus a locked teaser for the full live library; once licensed the
    // two collapse into one plain "Google Fonts".
    { value: "google", label: __("Google Fonts", "jkd-toolkit"), locked: false },
    ...[],
    { value: "typekit", label: __("Typekit", "jkd-toolkit"), locked: !providerSlugs.has("typekit") }
    // Custom uploads are intentionally absent: uploaded fonts live only in the
    // Library (they would always read as "in Library" here), so the Catalog
    // neither lists them nor offers them as a source filter.
  ];
  const [pendingSlug, setPendingSlug] = reactExports.useState(null);
  const [justAdded, setJustAdded] = reactExports.useState(/* @__PURE__ */ new Set());
  const librarySlugs = reactExports.useMemo(
    () => new Set(((library == null ? void 0 : library.items) ?? []).map((it) => it.slug)),
    [library]
  );
  const items = (data == null ? void 0 : data.items) ?? [];
  const total = (data == null ? void 0 : data.total) ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  useFontPreview(items);
  const handleAdd = (item) => {
    setPendingSlug(item.slug);
    add.mutate(
      { slug: item.slug },
      {
        onSuccess: () => {
          setJustAdded((s) => new Set(s).add(item.slug));
          jkdToast({ type: "success", message: sprintf(__("%s added to your library.", "jkd-toolkit"), item.family) });
        },
        onError: (e) => jkdToast({ type: "error", message: e instanceof Error ? e.message : __("Could not add font to library.", "jkd-toolkit") }),
        onSettled: () => setPendingSlug(null)
      }
    );
  };
  const handleRefresh = () => {
    refresh.mutate(void 0, {
      onSuccess: () => jkdToast({ type: "success", message: __("Catalog refreshed.", "jkd-toolkit") }),
      onError: () => jkdToast({ type: "error", message: __("Could not refresh the catalog.", "jkd-toolkit") })
    });
  };
  const controlBg = "bg-white";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "@container/page space-y-5", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-3 flex-wrap", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 flex-1 min-w-0", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative flex-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Search,
            {
              size: 14,
              className: "absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none",
              "aria-hidden": "true"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Input,
            {
              type: "search",
              placeholder: __("Search fonts...", "jkd-toolkit"),
              value: searchInput,
              onChange: (e) => setSearchInput(e.target.value),
              className: cn("pl-9", controlBg),
              "aria-label": __("Search fonts", "jkd-toolkit")
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          Select,
          {
            value: source || "all",
            onValueChange: (v) => setSource(v === "all" ? "" : v),
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(SelectTrigger, { className: cn("w-32 sm:w-40", controlBg), "aria-label": __("Filter by source", "jkd-toolkit"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(SelectValue, {}) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(SelectContent, { children: sourceOptions.map((opt) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                SelectItem,
                {
                  value: opt.value,
                  disabled: opt.locked,
                  className: opt.locked ? "data-[disabled]:opacity-100" : void 0,
                  children: /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: cn("flex items-center gap-1.5", opt.locked && "text-muted-foreground"), children: [
                    opt.locked && /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 12, "aria-hidden": true, className: "text-muted-foreground" }),
                    opt.label,
                    opt.locked && !isProEdition && /* @__PURE__ */ jsxRuntimeExports.jsx(ProChip, { className: "ml-1" })
                  ] })
                },
                opt.value
              )) })
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        Button,
        {
          variant: "primary",
          size: "control",
          iconLeft: RefreshCw,
          onClick: handleRefresh,
          loading: refresh.isPending,
          loadingText: __("Refreshing", "jkd-toolkit"),
          children: __("Refresh catalog", "jkd-toolkit")
        }
      )
    ] }),
    isLoading && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-2 @sm/page:grid-cols-3 @2xl/page:grid-cols-4 @4xl/page:grid-cols-5 gap-4", children: Array.from({ length: 8 }).map((_, i) => /* @__PURE__ */ jsxRuntimeExports.jsx(CatalogCardSkeleton, {}, i)) }),
    isError && !isLoading && /* @__PURE__ */ jsxRuntimeExports.jsx(
      ErrorState,
      {
        message: error instanceof Error ? error.message : __("Failed to load catalog.", "jkd-toolkit"),
        onRetry: () => refetch()
      }
    ),
    !isLoading && !isError && items.length === 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
      EmptyState,
      {
        description: search ? sprintf(__('No fonts found for "%s". Try a different search or refresh the catalog.', "jkd-toolkit"), search) : __("No fonts match your filters - try a different filter or refresh the catalog.", "jkd-toolkit")
      }
    ),
    !isLoading && !isError && items.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        ResultsBar,
        {
          total,
          isFetching,
          page,
          totalPages,
          onChange: setPage
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-2 @sm/page:grid-cols-3 @2xl/page:grid-cols-4 @4xl/page:grid-cols-5 gap-4", children: items.map((item) => {
        const inLibrary = librarySlugs.has(item.slug) || justAdded.has(item.slug);
        const isAdding = pendingSlug === item.slug;
        return /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "flex aspect-[12/10] flex-col", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "flex min-h-0 flex-1 flex-col gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "p",
            {
              className: "truncate text-lg font-semibold text-foreground",
              style: { fontFamily: `'${item.family}', ${item.category || "sans-serif"}` },
              title: item.family,
              children: item.family
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "p",
            {
              className: "text-sm text-muted-foreground flex-1 line-clamp-2",
              style: { fontFamily: `'${item.family}', ${item.category || "sans-serif"}` },
              children: __("The quick brown fox jumps over the lazy dog", "jkd-toolkit")
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 flex-wrap", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { size: "sm", className: cn("capitalize", sourceBadgeClass(item.source)), children: item.source }),
            item.variants.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] text-muted-foreground/80", children: sprintf(
              _n("%d variant", "%d variants", item.variants.length, "jkd-toolkit"),
              item.variants.length
            ) })
          ] }),
          inLibrary ? /* @__PURE__ */ jsxRuntimeExports.jsx(
            Button,
            {
              variant: "secondary",
              size: "sm",
              iconLeft: Check,
              disabled: true,
              className: "mt-1 w-full",
              children: __("In library", "jkd-toolkit")
            }
          ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
            Button,
            {
              variant: "primary",
              size: "sm",
              onClick: () => handleAdd(item),
              loading: isAdding,
              loadingText: __("Adding", "jkd-toolkit"),
              className: "mt-1 w-full",
              children: __("Add to library", "jkd-toolkit")
            }
          )
        ] }) }, item.slug);
      }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        ResultsBar,
        {
          total,
          isFetching,
          page,
          totalPages,
          onChange: setPage,
          className: "pt-2"
        }
      )
    ] })
  ] });
}
const fieldVariants = cva(
  "group/field flex w-full gap-2 data-[invalid=true]:text-destructive",
  {
    variants: {
      orientation: {
        vertical: "flex-col *:w-full [&>.sr-only]:w-auto",
        horizontal: "flex-row items-center has-[>[data-slot=field-content]]:items-start *:data-[slot=field-label]:flex-auto has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px",
        responsive: "flex-col *:w-full @md/field-group:flex-row @md/field-group:items-center @md/field-group:*:w-auto @md/field-group:has-[>[data-slot=field-content]]:items-start @md/field-group:*:data-[slot=field-label]:flex-auto [&>.sr-only]:w-auto @md/field-group:has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px"
      }
    },
    defaultVariants: {
      orientation: "vertical"
    }
  }
);
function Field({
  className,
  orientation = "vertical",
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      role: "group",
      "data-slot": "field",
      "data-orientation": orientation,
      className: cn(fieldVariants({ orientation }), className),
      ...props
    }
  );
}
function FieldDescription({ className, ...props }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "p",
    {
      "data-slot": "field-description",
      className: cn(
        "text-left text-sm leading-normal font-normal text-muted-foreground group-has-[[data-orientation=horizontal]]/field:text-balance [[data-variant=legend]+&]:-mt-1.5",
        "last:mt-0 nth-last-2:-mt-1",
        "[&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary",
        className
      ),
      ...props
    }
  );
}
function FieldError({
  className,
  children,
  errors,
  ...props
}) {
  const content = reactExports.useMemo(() => {
    var _a;
    if (children) {
      return children;
    }
    if (!(errors == null ? void 0 : errors.length)) {
      return null;
    }
    const uniqueErrors = [
      ...new Map(errors.map((error) => [error == null ? void 0 : error.message, error])).values()
    ];
    if ((uniqueErrors == null ? void 0 : uniqueErrors.length) == 1) {
      return (_a = uniqueErrors[0]) == null ? void 0 : _a.message;
    }
    return /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "ml-4 flex list-disc flex-col gap-1", children: uniqueErrors.map(
      (error, index) => (error == null ? void 0 : error.message) && /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: error.message }, index)
    ) });
  }, [children, errors]);
  if (!content) {
    return null;
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      role: "alert",
      "data-slot": "field-error",
      className: cn("text-sm font-normal text-destructive", className),
      ...props,
      children: content
    }
  );
}
const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTS = ["woff2", "woff", "ttf", "otf"];
const ACCEPT_ATTR = ALLOWED_EXTS.map((e) => `.${e}`).join(",");
const MAX_FILES = 16;
const WEIGHTS = [100, 200, 300, 400, 500, 600, 700, 800, 900];
const WEIGHT_TOKENS = [
  ["extrablack", 950],
  ["ultrablack", 950],
  ["extralight", 200],
  ["ultralight", 200],
  ["semibold", 600],
  ["demibold", 600],
  ["extrabold", 800],
  ["ultrabold", 800],
  ["black", 900],
  ["heavy", 900],
  ["bold", 700],
  ["medium", 500],
  ["regular", 400],
  ["normal", 400],
  ["light", 300],
  ["thin", 100],
  ["hairline", 100]
];
function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}
function getExtension(name) {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot + 1).toLowerCase();
}
function validateFile(file) {
  const ext = getExtension(file.name);
  if (!ALLOWED_EXTS.includes(ext)) {
    return sprintf(__("Unsupported file type .%s", "jkd-toolkit"), ext || "?");
  }
  if (file.size > MAX_SIZE_BYTES) {
    return sprintf(__("Exceeds %s", "jkd-toolkit"), formatBytes(MAX_SIZE_BYTES));
  }
  if (file.size === 0) return __("Empty file", "jkd-toolkit");
  return null;
}
function guessFromFilename(name) {
  const stem = name.replace(/\.[^.]+$/, "").toLowerCase();
  const style = /italic|oblique/.test(stem) ? "italic" : "normal";
  const numericMatch = stem.match(/(?:^|[^0-9])(\d{3})(?:[^0-9]|$)/);
  if (numericMatch) {
    const num = parseInt(numericMatch[1], 10);
    if (num >= 100 && num <= 900 && num % 100 === 0) {
      return { weight: num, style };
    }
  }
  for (const [token, weight] of WEIGHT_TOKENS) {
    if (stem.includes(token)) {
      return { weight, style };
    }
  }
  return { weight: 400, style };
}
function uniqueId() {
  return Math.random().toString(36).slice(2, 11);
}
function FontsUploadsPage() {
  const uploadFont = useUploadFont();
  const [family, setFamily] = reactExports.useState("");
  const [queue, setQueue] = reactExports.useState([]);
  const [familyError, setFamilyError] = reactExports.useState(null);
  const [batchRunning, setBatchRunning] = reactExports.useState(false);
  const addFiles = (incoming) => {
    if (!incoming) return;
    const files = Array.from(incoming);
    if (files.length === 0) return;
    const remainingSlots = MAX_FILES - queue.length;
    if (remainingSlots <= 0) {
      jkdToast({ type: "error", message: sprintf(__("Maximum %d files per upload.", "jkd-toolkit"), MAX_FILES) });
      return;
    }
    const next = [];
    for (const file of files.slice(0, remainingSlots)) {
      const error = validateFile(file);
      const guess = error ? { weight: 400, style: "normal" } : guessFromFilename(file.name);
      next.push({
        id: uniqueId(),
        file,
        weight: guess.weight,
        style: guess.style,
        error,
        status: error ? "failed" : "pending"
      });
    }
    setQueue((prev) => [...prev, ...next]);
  };
  const removeFromQueue = (id) => {
    setQueue((prev) => prev.filter((q) => q.id !== id));
  };
  const updateRow = (id, patch) => {
    setQueue((prev) => prev.map((q) => q.id === id ? { ...q, ...patch } : q));
  };
  const clearQueue = () => setQueue([]);
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFamilyError(null);
    const trimmedFamily = family.trim();
    if (!trimmedFamily) {
      setFamilyError(__("Family name is required.", "jkd-toolkit"));
      return;
    }
    const eligible = queue.filter((q) => q.status === "pending");
    if (eligible.length === 0) {
      jkdToast({ type: "error", message: __("Add at least one valid font file.", "jkd-toolkit") });
      return;
    }
    setBatchRunning(true);
    let successCount = 0;
    let failureCount = 0;
    for (const item of eligible) {
      setQueue(
        (prev) => prev.map((q) => q.id === item.id ? { ...q, status: "uploading" } : q)
      );
      const fd = new FormData();
      fd.append("font_file", item.file);
      fd.append("family", trimmedFamily);
      fd.append("weight", String(item.weight));
      fd.append("style", item.style);
      try {
        await uploadFont.mutateAsync(fd);
        setQueue(
          (prev) => prev.map((q) => q.id === item.id ? { ...q, status: "done", error: null } : q)
        );
        successCount++;
      } catch (err) {
        const message = err instanceof Error ? err.message : __("Upload failed", "jkd-toolkit");
        setQueue(
          (prev) => prev.map(
            (q) => q.id === item.id ? { ...q, status: "failed", error: message } : q
          )
        );
        failureCount++;
      }
    }
    setBatchRunning(false);
    if (failureCount === 0) {
      jkdToast({ type: "success", message: sprintf(
        __('%s uploaded to "%s".', "jkd-toolkit"),
        sprintf(_n("%d variant", "%d variants", successCount, "jkd-toolkit"), successCount),
        trimmedFamily
      ) });
      setQueue((prev) => prev.filter((q) => q.status !== "done"));
      if (queue.length === eligible.length) {
        setFamily("");
      }
    } else if (successCount > 0) {
      jkdToast({ type: "warning", message: sprintf(
        __("%1$d variants uploaded, %2$d failed. Review the queue.", "jkd-toolkit"),
        successCount,
        failureCount
      ) });
    } else {
      jkdToast({ type: "error", message: sprintf(
        _n("All %d variant failed to upload.", "All %d variants failed to upload.", failureCount, "jkd-toolkit"),
        failureCount
      ) });
    }
  };
  const pendingCount = queue.filter((q) => q.status === "pending").length;
  const failedCount = queue.filter((q) => q.status === "failed").length;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(RequirementsAlert, { feature: "fonts", className: "max-w-card-action" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "max-w-card-action", children: /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("form", { onSubmit: handleSubmit, className: "space-y-5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Field, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: "font-family-name", children: __("Family name", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Input,
          {
            id: "font-family-name",
            type: "text",
            value: family,
            onChange: (e) => {
              setFamily(e.target.value);
              if (familyError) setFamilyError(null);
            },
            placeholder: __("e.g. My Brand Font", "jkd-toolkit"),
            invalid: !!familyError
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(FieldError, { children: familyError }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(FieldDescription, { children: __("One family name applies to every file you upload below. Each file gets its own weight and style.", "jkd-toolkit") })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { className: "mb-2", children: __("Font files", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          UploadZone,
          {
            icon: FileType,
            accept: ACCEPT_ATTR,
            multiple: true,
            ariaLabel: __("Drop font files here, or press Enter to browse", "jkd-toolkit"),
            onFiles: addFiles,
            children: [
              __("Drop font files here, or click to browse", "jkd-toolkit"),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mt-1 block text-muted-foreground/70", children: sprintf(
                __("%1$s - up to %2$d files - max %3$s each", "jkd-toolkit"),
                ALLOWED_EXTS.join(", "),
                MAX_FILES,
                formatBytes(MAX_SIZE_BYTES)
              ) })
            ]
          }
        )
      ] }),
      queue.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-sm font-medium text-foreground", children: [
          __("Queue", "jkd-toolkit"),
          " ",
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "opacity-50", children: [
            "(",
            queue.length,
            ")"
          ] }),
          failedCount > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "ml-2 text-sm font-normal text-destructive", children: [
            "(",
            sprintf(_n("%d failed", "%d failed", failedCount, "jkd-toolkit"), failedCount),
            ")"
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "jkd-slab divide-y divide-border rounded-lg bg-white", children: queue.map((item) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "li",
          {
            className: cn(
              "flex flex-wrap items-center gap-2 px-3 py-2.5 sm:flex-nowrap sm:gap-3",
              item.status === "done" && "bg-emerald-50/40",
              item.status === "failed" && "bg-destructive/5"
            ),
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                FileType,
                {
                  size: 16,
                  className: cn(
                    "shrink-0",
                    item.status === "done" ? "text-emerald-500" : item.status === "failed" ? "text-destructive" : "text-muted-foreground"
                  ),
                  "aria-hidden": true
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-sm text-foreground", children: item.file.name }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs text-muted-foreground", children: [
                  formatBytes(item.file.size),
                  item.error && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                    " - ",
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-destructive", children: item.error })
                  ] }),
                  item.status === "uploading" && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ml-1 text-muted-foreground", children: `- ${__("uploading...", "jkd-toolkit")}` }),
                  item.status === "done" && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ml-1 text-emerald-600", children: `- ${__("uploaded", "jkd-toolkit")}` })
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                Select,
                {
                  value: String(item.weight),
                  onValueChange: (v) => updateRow(item.id, { weight: Number(v) }),
                  disabled: item.status !== "pending" || batchRunning,
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      SelectTrigger,
                      {
                        className: "w-[88px] h-9",
                        "aria-label": sprintf(__("Weight for %s", "jkd-toolkit"), item.file.name),
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(SelectValue, {})
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(SelectContent, { children: WEIGHTS.map((w) => /* @__PURE__ */ jsxRuntimeExports.jsx(SelectItem, { value: String(w), children: w }, w)) })
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                Select,
                {
                  value: item.style,
                  onValueChange: (v) => updateRow(item.id, { style: v }),
                  disabled: item.status !== "pending" || batchRunning,
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      SelectTrigger,
                      {
                        className: "w-[100px] h-9",
                        "aria-label": sprintf(__("Style for %s", "jkd-toolkit"), item.file.name),
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(SelectValue, {})
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(SelectContent, { children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(SelectItem, { value: "normal", children: __("Normal", "jkd-toolkit") }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(SelectItem, { value: "italic", children: __("Italic", "jkd-toolkit") })
                    ] })
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: () => removeFromQueue(item.id),
                  disabled: batchRunning && item.status === "uploading",
                  "aria-label": sprintf(__("Remove %s from queue", "jkd-toolkit"), item.file.name),
                  className: "text-muted-foreground hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 16 })
                }
              )
            ]
          },
          item.id
        )) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Button,
          {
            type: "submit",
            variant: "primary",
            size: "default",
            iconLeft: Upload,
            loading: batchRunning,
            disabled: !family.trim() || pendingCount === 0 || batchRunning,
            children: pendingCount > 1 ? sprintf(__("Upload %d files", "jkd-toolkit"), pendingCount) : __("Upload font", "jkd-toolkit")
          }
        ),
        queue.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
          Button,
          {
            type: "button",
            variant: "secondary",
            size: "default",
            iconLeft: Trash2,
            onClick: clearQueue,
            disabled: batchRunning,
            children: __("Clear queue", "jkd-toolkit")
          }
        )
      ] })
    ] }) }) })
  ] });
}
function ProviderIcon({ slug, className }) {
  const cls = className ?? "size-[18px] shrink-0";
  switch (slug) {
    case "google":
      return /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { viewBox: "0 0 24 24", className: cls, "aria-hidden": "true", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("path", { fill: "#4285F4", d: "M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("path", { fill: "#34A853", d: "M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("path", { fill: "#FBBC05", d: "M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("path", { fill: "#EA4335", d: "M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38Z" })
      ] });
    case "typekit":
    case "adobe":
      return /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { viewBox: "0 0 24 24", className: cls, "aria-hidden": "true", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { width: "24", height: "24", rx: "4", fill: "#FA0F00" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("path", { fill: "#fff", d: "m13.07 6.5 4.18 11h-2.4l-1.2-3.36h-2.96l1.3-2.07h.95L11.7 9.2 9 17.5H6.6l4.18-11h2.29Z" })
      ] });
    case "wordpress":
      return /* @__PURE__ */ jsxRuntimeExports.jsx("svg", { viewBox: "0 0 24 24", className: cls, "aria-hidden": "true", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        "path",
        {
          fill: "#3858E9",
          d: "M12 0C5.385 0 0 5.385 0 12s5.385 12 12 12 12-5.385 12-12S18.615 0 12 0M1.211 12c0-1.564.336-3.05.935-4.39L7.29 21.709C3.694 19.96 1.212 16.271 1.211 12M12 22.784c-1.059 0-2.081-.153-3.048-.437l3.237-9.406 3.315 9.087c.024.053.05.101.078.149-1.12.394-2.325.609-3.582.609m1.487-16.063c.647-.03 1.232-.105 1.232-.105.582-.075.514-.93-.067-.899 0 0-1.755.135-2.88.135-1.064 0-2.85-.15-2.85-.15-.585-.03-.661.855-.075.885 0 0 .54.061 1.125.09l1.68 4.605-2.37 7.08L5.354 6.9c.649-.03 1.234-.1 1.234-.1.585-.075.516-.93-.065-.896 0 0-1.746.138-2.874.138-.2 0-.438-.008-.69-.015C4.911 3.15 8.235 1.215 12 1.215c2.809 0 5.365 1.072 7.286 2.833-.046-.003-.091-.009-.141-.009-1.06 0-1.812.923-1.812 1.914 0 .89.513 1.643 1.06 2.531.411.72.89 1.643.89 2.977 0 .915-.354 1.994-.821 3.479l-1.075 3.585-3.9-11.61.001.014zm7.982.104c.84 1.537 1.318 3.3 1.318 5.175 0 3.979-2.156 7.456-5.363 9.325l3.295-9.527c.615-1.54.82-2.771.82-3.864 0-.405-.026-.78-.07-1.11"
        }
      ) });
    default: {
      const map = {
        system: Monitor,
        custom: Type
      };
      const Icon = map[slug] ?? Type;
      return /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { className: `${cls} text-muted-foreground`, "aria-hidden": "true" });
    }
  }
}
function getFieldMeta(key) {
  const map = {
    api_key: {
      label: __("API key", "jkd-toolkit"),
      placeholder: __("Paste API key...", "jkd-toolkit"),
      help: __("Stored on your site and hidden once you save it.", "jkd-toolkit")
    },
    project_id: {
      label: __("Kit ID", "jkd-toolkit"),
      placeholder: __("e.g. abc1xyz", "jkd-toolkit"),
      help: __("From your Adobe Fonts project dashboard.", "jkd-toolkit")
    }
  };
  return map[key] ?? { label: key };
}
function fieldMeta(key) {
  return getFieldMeta(key);
}
function providerDescription(slug) {
  const map = {
    system: __("Already installed on your visitors' devices, so nothing has to load.", "jkd-toolkit"),
    google: __("Free fonts. The built-in set works right away; the full list needs an API key.", "jkd-toolkit"),
    typekit: __("Premium fonts from your Adobe Fonts kits.", "jkd-toolkit"),
    custom: __("Your own font files, hosted on your site.", "jkd-toolkit"),
    wordpress: __("Fonts you added in the WordPress Font Library.", "jkd-toolkit")
  };
  return map[slug] ?? null;
}
function StatusBadge({ provider, verify = "idle" }) {
  var _a;
  if (provider.slug === "google") {
    const hasKey = !!((_a = provider.credentials) == null ? void 0 : _a.api_key);
    const active = verify === "ok" || verify === "idle" && hasKey;
    return active ? /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "success", size: "sm", children: __("Active", "jkd-toolkit") }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "secondary", size: "sm", children: __("Local version", "jkd-toolkit") });
  }
  if (provider.needs_auth) {
    const connected = verify === "ok" || verify === "idle" && provider.configured;
    return connected ? /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "success", size: "sm", children: __("Connected", "jkd-toolkit") }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "secondary", size: "sm", children: __("Not connected", "jkd-toolkit") });
  }
  return null;
}
function ProviderCardSkeleton() {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between mb-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-4 w-32" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-3 w-20" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-6 w-24 rounded-full" })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-9 w-full rounded-lg" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-8 w-32 rounded-lg mt-3" })
  ] }) });
}
function ProviderCard({ provider, credentialsLocked = false }) {
  var _a, _b;
  const configure = useConfigureProvider();
  const test = useTestProvider();
  const [verify, setVerify] = reactExports.useState("idle");
  const { reason, lockHref } = useProLock();
  const companionState = (_b = (_a = window.__JKD_TOOLKIT__) == null ? void 0 : _a.companion) == null ? void 0 : _b.state;
  const isBaseEdition = reason === "marketing";
  const fieldKeys = Object.keys(provider.credentials);
  const [credentials, setCredentials] = reactExports.useState(
    Object.fromEntries(fieldKeys.map((k) => [k, ""]))
  );
  const [showFor, setShowFor] = reactExports.useState({});
  const dirty = fieldKeys.some((k) => (credentials[k] ?? "").trim() !== "");
  const hasSavedCreds = fieldKeys.some((k) => !!provider.credentials[k]);
  const handleSave = () => {
    configure.mutate(
      { slug: provider.slug, credentials },
      {
        onSuccess: () => {
          jkdToast({ type: "success", message: __("Credentials saved.", "jkd-toolkit") });
          setCredentials(Object.fromEntries(fieldKeys.map((k) => [k, ""])));
          setVerify("idle");
        },
        onError: (e) => jkdToast({ type: "error", message: e instanceof Error ? e.message : __("Could not save credentials. Check the value and try again.", "jkd-toolkit") })
      }
    );
  };
  const handleVerify = () => {
    test.mutate(provider.slug, {
      onSuccess: (res) => {
        if (res == null ? void 0 : res.ok) {
          setVerify("ok");
          jkdToast({ type: "success", message: __("Connection verified.", "jkd-toolkit") });
        } else {
          setVerify("fail");
          jkdToast({ type: "error", message: (res == null ? void 0 : res.error) || __("Connection failed. Check the credentials and try again.", "jkd-toolkit") });
        }
      },
      onError: (e) => {
        setVerify("fail");
        jkdToast({ type: "error", message: e instanceof Error ? e.message : __("Connection failed. Check the credentials and try again.", "jkd-toolkit") });
      }
    });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "h-full", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "flex h-full flex-col space-y-4", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-w-0 items-center gap-2.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(ProviderIcon, { slug: provider.slug }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "min-w-0 truncate text-sm font-medium text-foreground", children: provider.label })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(StatusBadge, { provider, verify })
    ] }),
    providerDescription(provider.slug) && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm leading-relaxed text-muted-foreground", children: providerDescription(provider.slug) }),
    credentialsLocked ? (
      // Two tiers in one card: the local catalog (free) and the full live
      // Google Fonts library via an API key. Pinned to the card bottom so it
      // aligns with the CTAs on sibling provider cards.
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-auto space-y-3 rounded-lg border border-dashed border-border px-3 py-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
          isBaseEdition && /* @__PURE__ */ jsxRuntimeExports.jsxs(Badge, { variant: "brand", size: "sm", className: "gap-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Crown, { size: 11, "aria-hidden": true }),
            __("Pro", "jkd-toolkit")
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-medium text-foreground", children: __("Full live library", "jkd-toolkit") })
        ] }),
        reason === "marketing" ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: __("Available in the Pro version.", "jkd-toolkit") }) : reason === "companion" ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, variant: "primary", size: "sm", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Link, { to: lockHref, children: [
          companionState === "missing" ? /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { "data-icon": "inline-start", "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(PackagePlus, { "data-icon": "inline-start", "aria-hidden": true }),
          companionState === "missing" ? __("Install plugin", "jkd-toolkit") : __("Activate plugin", "jkd-toolkit")
        ] }) }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, variant: "secondary", size: "sm", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Link, { to: "/license", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { "data-icon": "inline-start", "aria-hidden": true }),
          __("Activate license", "jkd-toolkit")
        ] }) })
      ] })
    ) : provider.needs_auth ? (
      // Entire credential block (fields + description + actions) pinned to
      // the card bottom so inputs AND save buttons line up across cards
      // regardless of differing description heights above.
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-auto space-y-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-3", children: fieldKeys.map((key) => {
          const meta = fieldMeta(key);
          const stored = provider.credentials[key];
          const reveal = showFor[key] === true;
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(Field, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: `prov-${provider.slug}-${key}`, children: meta.label }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "input",
                {
                  id: `prov-${provider.slug}-${key}`,
                  type: reveal ? "text" : "password",
                  autoComplete: "off",
                  placeholder: stored ? __("•••••••• (saved)", "jkd-toolkit") : meta.placeholder ?? __("Enter value...", "jkd-toolkit"),
                  value: credentials[key] ?? "",
                  onChange: (e) => {
                    setCredentials((prev) => ({ ...prev, [key]: e.target.value }));
                    setVerify("idle");
                  },
                  className: cn(inputBaseClass, "pr-10")
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setShowFor((s) => ({ ...s, [key]: !reveal })),
                  "aria-label": reveal ? __("Hide value", "jkd-toolkit") : __("Show value", "jkd-toolkit"),
                  className: "absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-1",
                  children: reveal ? /* @__PURE__ */ jsxRuntimeExports.jsx(EyeOff, { size: 14 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Eye, { size: 14 })
                }
              )
            ] }),
            meta.help && /* @__PURE__ */ jsxRuntimeExports.jsx(FieldDescription, { children: meta.help })
          ] }, key);
        }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Button,
            {
              variant: "primary",
              size: "sm",
              onClick: handleSave,
              loading: configure.isPending,
              disabled: !dirty,
              children: __("Save", "jkd-toolkit")
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Button,
            {
              variant: "secondary",
              size: "sm",
              onClick: handleVerify,
              loading: test.isPending,
              disabled: !hasSavedCreds || dirty,
              children: __("Verify", "jkd-toolkit")
            }
          )
        ] })
      ] })
    ) : provider.slug === "wordpress" ? (
      // Native WordPress Font Library: read-only, just a deep link to the
      // editor's Font Library screen (its fonts already appear in every font
      // picker as a separate group). Pinned to the bottom like the CTAs.
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-auto", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, variant: "secondary", size: "sm", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { href: "font-library.php?p=%2Ffont-list", target: "_blank", rel: "noopener noreferrer", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { "data-icon": "inline-start", "aria-hidden": true }),
        __("Open Font Library", "jkd-toolkit")
      ] }) }) })
    ) : null
  ] }) });
}
function LockedProviderCard({ slug, label, note }) {
  var _a;
  const isBaseEdition = !!((_a = window.__JKD_TOOLKIT__) == null ? void 0 : _a.upgradeCta);
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "h-full", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "flex h-full flex-col space-y-4", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-w-0 items-center gap-2.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(ProviderIcon, { slug }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "min-w-0 truncate text-sm font-medium text-foreground", children: label })
      ] }),
      isBaseEdition && /* @__PURE__ */ jsxRuntimeExports.jsxs(Badge, { variant: "brand", size: "sm", className: "gap-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Crown, { size: 11, "aria-hidden": true }),
        __("Pro", "jkd-toolkit")
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm leading-relaxed text-muted-foreground", children: note }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-auto", children: isBaseEdition ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: __("Available in the Pro version.", "jkd-toolkit") }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, size: "sm", variant: "secondary", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Link, { to: "/license", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 14, "aria-hidden": true }),
      __("Activate license", "jkd-toolkit")
    ] }) }) })
  ] }) });
}
function FontsProvidersPage() {
  const { data, isLoading, isError, error, refetch } = useFontsProviders();
  const hasUploadsModule = useAppStore((s) => s.availableModules.fonts_uploads === true);
  const { shouldLock } = useProLock();
  const googleApiLocked = shouldLock;
  const rest = reactExports.useMemo(() => (data == null ? void 0 : data.providers) ?? [], [data]);
  const realSlugs = reactExports.useMemo(() => new Set(rest.map((p) => p.slug)), [rest]);
  if (isLoading) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "@container/page", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-4 grid-cols-1 @sm/page:grid-cols-2 @lg/page:grid-cols-3 @2xl/page:grid-cols-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(ProviderCardSkeleton, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx(ProviderCardSkeleton, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx(ProviderCardSkeleton, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx(ProviderCardSkeleton, {})
    ] }) });
  }
  if (isError) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      ErrorState,
      {
        message: error instanceof Error ? error.message : __("Failed to load providers.", "jkd-toolkit"),
        onRetry: () => refetch()
      }
    );
  }
  const typekitAccessible = realSlugs.has("typekit");
  const customAccessible = hasUploadsModule;
  const lockedStubs = [];
  if (!typekitAccessible) {
    lockedStubs.push({
      slug: "typekit",
      label: __("Typekit", "jkd-toolkit"),
      note: __("Premium fonts from your Adobe Fonts kits.", "jkd-toolkit")
    });
  }
  if (!customAccessible) {
    lockedStubs.push({
      slug: "custom",
      label: __("Custom uploads", "jkd-toolkit"),
      note: __("Your own font files (woff2, woff, ttf, otf), hosted on your site.", "jkd-toolkit")
    });
  }
  const lockedSlugs = new Set(lockedStubs.map((s) => s.slug));
  const realCards = rest.filter((p) => !lockedSlugs.has(p.slug));
  const PROVIDER_ORDER = ["system", "google", "typekit", "custom", "wordpress"];
  const orderIndex = (slug) => {
    const i = PROVIDER_ORDER.indexOf(slug);
    return i === -1 ? PROVIDER_ORDER.length : i;
  };
  const entries = [
    ...realCards.map((p) => ({ kind: "real", slug: p.slug, provider: p })),
    ...lockedStubs.map((s) => ({ kind: "locked", slug: s.slug, label: s.label, note: s.note }))
  ];
  entries.sort((a, b) => orderIndex(a.slug) - orderIndex(b.slug));
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "@container/page", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid gap-4 grid-cols-1 @sm/page:grid-cols-2 @lg/page:grid-cols-3 @2xl/page:grid-cols-4", children: entries.map(
    (entry) => entry.kind === "real" ? /* @__PURE__ */ jsxRuntimeExports.jsx(
      ProviderCard,
      {
        provider: entry.provider,
        credentialsLocked: entry.slug === "google" && googleApiLocked
      },
      entry.slug
    ) : /* @__PURE__ */ jsxRuntimeExports.jsx(LockedProviderCard, { slug: entry.slug, label: entry.label, note: entry.note }, entry.slug)
  ) }) });
}
function useFontsSettings() {
  return useQuery({
    queryKey: ["fonts", "settings"],
    queryFn: () => apiFetch("fonts/settings")
  });
}
function useUpdateFontsSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch) => apiFetch("fonts/settings", {
      method: "POST",
      body: JSON.stringify(patch)
    }),
    onSuccess: (next) => {
      qc.setQueryData(["fonts", "settings"], next);
    }
  });
}
function useFlushFontsCache() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch("fonts/cache/flush", { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["fonts", "library"] });
    }
  });
}
function ToggleRow({ id, label, description, checked, disabled, onCheckedChange }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 gap-4 border-t border-border py-5 first:border-t-0 sm:grid-cols-2 sm:gap-12", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: id, className: "block leading-snug", children: label }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1.5 text-sm leading-relaxed text-muted-foreground", children: description })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      Switch,
      {
        id,
        checked,
        disabled,
        onCheckedChange
      }
    )
  ] });
}
function PerformanceSection() {
  const { data, isPending, error } = useFontsSettings();
  const update = useUpdateFontsSettings();
  if (isPending) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "py-5 space-y-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-6 w-full" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-6 w-full" })
    ] });
  }
  if (error || !data) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(ErrorState, { title: __("Failed to load font settings.", "jkd-toolkit"), message: __("Try reloading the page.", "jkd-toolkit") });
  }
  const isPreloadAvailable = data.load_locally;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      ToggleRow,
      {
        id: "fonts-load-locally",
        label: __("Load fonts locally", "jkd-toolkit"),
        description: __("Store the font files on your site and serve them from your own domain instead of the provider.", "jkd-toolkit"),
        checked: data.load_locally,
        disabled: update.isPending,
        onCheckedChange: (next) => update.mutate(
          { load_locally: next },
          {
            onSuccess: () => jkdToast({ type: "success", message: next ? __("Local font cache enabled.", "jkd-toolkit") : __("Local font cache disabled.", "jkd-toolkit") }),
            onError: () => jkdToast({ type: "error", message: __("Could not update fonts settings.", "jkd-toolkit") })
          }
        )
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      ToggleRow,
      {
        id: "fonts-preload",
        label: __("Pre-load local fonts", "jkd-toolkit"),
        description: __("Load stored fonts early so text does not flash a fallback on first load. Applies to stored provider fonts, not uploads. Needs Load fonts locally turned on.", "jkd-toolkit"),
        checked: data.preload,
        disabled: update.isPending || !isPreloadAvailable,
        onCheckedChange: (next) => update.mutate(
          { preload: next },
          {
            onSuccess: () => jkdToast({ type: "success", message: next ? __("Font preload enabled.", "jkd-toolkit") : __("Font preload disabled.", "jkd-toolkit") }),
            onError: () => jkdToast({ type: "error", message: __("Could not update fonts settings.", "jkd-toolkit") })
          }
        )
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(CacheRow, {})
  ] });
}
function CacheRow() {
  const flush = useFlushFontsCache();
  const onFlush = () => {
    const ok = window.confirm(
      __("Clear the stored fonts? The next page load will download them again from the provider.", "jkd-toolkit")
    );
    if (!ok) return;
    flush.mutate(void 0, {
      onSuccess: () => jkdToast({ type: "success", message: __("Local fonts cache cleared.", "jkd-toolkit") }),
      onError: () => jkdToast({ type: "error", message: __("Could not clear the cache.", "jkd-toolkit") })
    });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 gap-4 border-t border-border py-5 sm:grid-cols-2 sm:gap-12", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { className: "block leading-snug", children: __("Local fonts cache", "jkd-toolkit") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1.5 text-sm leading-relaxed text-muted-foreground", children: __("Delete the stored font files. Handy after the provider updates a font.", "jkd-toolkit") })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      Button,
      {
        type: "button",
        variant: "destructive",
        disabled: flush.isPending,
        onClick: onFlush,
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { "aria-hidden": true }),
          __("Clear local fonts cache", "jkd-toolkit")
        ]
      }
    )
  ] });
}
function FontsSettingsPage() {
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-6", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "max-w-card-action py-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(PerformanceSection, {}) }) }) });
}
const PANELS = {
  library: {
    component: FontsLibraryPage,
    title: () => __("Library", "jkd-toolkit"),
    description: () => __("Manage the fonts on your site.", "jkd-toolkit")
  },
  catalog: {
    component: FontsCatalogPage,
    title: () => __("Catalog", "jkd-toolkit"),
    description: () => __("Browse fonts and add them to your library.", "jkd-toolkit")
  },
  uploads: {
    component: FontsUploadsPage,
    title: () => __("Uploads", "jkd-toolkit"),
    description: () => __("Upload and manage custom font files.", "jkd-toolkit")
  },
  providers: {
    component: FontsProvidersPage,
    title: () => __("Providers", "jkd-toolkit"),
    description: () => __("Connect font providers and choose how fonts load.", "jkd-toolkit")
  },
  settings: {
    component: FontsSettingsPage,
    title: () => _x("Settings", "fonts tab label", "jkd-toolkit"),
    description: () => __("Store fonts on your site and clear the cache.", "jkd-toolkit")
  }
};
function isTabId(value) {
  return value === "library" || value === "catalog" || value === "uploads" || value === "providers" || value === "settings";
}
function GatedUploadsPanel() {
  const hasUploads = useAppStore((s) => s.availableModules.fonts_uploads === true);
  if (hasUploads) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(LicenseGate, { feature: "fonts-uploads", children: /* @__PURE__ */ jsxRuntimeExports.jsx(FontsUploadsPage, {}) });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx(FeatureGate, { feature: "fonts-uploads", requiresLicense: true });
}
function FontsPage() {
  const { tab } = useParams();
  const hasUploads = useAppStore((s) => s.availableModules.fonts_uploads === true);
  if (!isTabId(tab)) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(Navigate, { to: "/fonts/library", replace: true });
  }
  const { component: Panel, title: getTitle, description: getDescription } = PANELS[tab];
  const title = getTitle();
  const description = getDescription();
  const uploadsGate = tab === "uploads" && (!hasUploads || false);
  const isGate = uploadsGate;
  const kbUrl = useAppStore((s) => s.knowledgeBase).fonts_library;
  const hint = tab === "library" && kbUrl ? { url: kbUrl } : void 0;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-6", children: [
    !isGate && /* @__PURE__ */ jsxRuntimeExports.jsx(PageHeader, { title, description, hint }),
    tab === "uploads" ? /* @__PURE__ */ jsxRuntimeExports.jsx(GatedUploadsPanel, {}) : /* @__PURE__ */ jsxRuntimeExports.jsx(Panel, {})
  ] });
}
export {
  FontsPage as default
};
