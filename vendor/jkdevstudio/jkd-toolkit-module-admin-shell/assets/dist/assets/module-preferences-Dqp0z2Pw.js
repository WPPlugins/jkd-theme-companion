import { r as reactExports, j as jsxRuntimeExports } from "./vendor-react-CBbdtnf2.js";
import { _ as __ } from "./host-runtime-BroS_2SK.js";
import { b as useQueryClient, a as useQuery, u as useMutation } from "./vendor-query-CSqY8G1x.js";
import { b as apiFetchData, j as jkdToast, a as apiFetch, B as Button, d as cn, P as PageHeader, C as Card, c as CardContent, S as Skeleton } from "./module-upgrade-DYH5-6RU.js";
import { A as Alert } from "./module-dashboard-BXgWrf74.js";
import { o as TriangleAlert, f as Trash2, L as LoaderCircle, V as RefreshCw, a3 as Paintbrush, aV as CircleAlert, aI as Check } from "./vendor-icons-DuB5vqh7.js";
import { l as Root, m as Root$1, n as Root$2, o as Thumb } from "./vendor-radix-kMlXHT5m.js";
function useSettings() {
  var _a;
  const queryClient = useQueryClient();
  const [saveSuccess, setSaveSuccess] = reactExports.useState(false);
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ["settings"],
    queryFn: () => apiFetchData("settings", void 0, __("Failed to load settings.", "jkd-toolkit"))
  });
  const saveMutation = useMutation({
    mutationFn: (values) => apiFetchData("settings", {
      method: "POST",
      body: JSON.stringify(values)
    }),
    onSuccess: (data2) => {
      queryClient.setQueryData(["settings"], data2);
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
      }, 3e3);
    }
  });
  return {
    data: (data == null ? void 0 : data.values) ?? null,
    schema: (data == null ? void 0 : data.schema) ?? [],
    loading: isPending,
    error: (error == null ? void 0 : error.message) ?? null,
    refetch,
    save: saveMutation.mutate,
    saving: saveMutation.isPending,
    saveError: ((_a = saveMutation.error) == null ? void 0 : _a.message) ?? null,
    saveSuccess
  };
}
function getWipes() {
  return [
    __("Your theme options and preferences", "jkd-toolkit"),
    __("Integrations and font settings", "jkd-toolkit"),
    __("Downloaded data and background tasks", "jkd-toolkit"),
    __("Your license activation", "jkd-toolkit")
  ];
}
function ResetDataBlock() {
  const reset = useMutation({
    mutationFn: () => apiFetch("reset-framework", { method: "POST" }),
    onSuccess: () => {
      jkdToast({ type: "success", message: __("Data reset. Reloading...", "jkd-toolkit") });
      setTimeout(() => window.location.reload(), 900);
    },
    onError: () => jkdToast({ type: "error", message: __("Reset failed. Please try again.", "jkd-toolkit") })
  });
  const handleReset = () => {
    if (reset.isPending) return;
    const ok = window.confirm(
      __("This erases everything the toolkit has saved, then reloads the page. You cannot undo it. Continue?", "jkd-toolkit")
    );
    if (ok) reset.mutate();
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-4", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Alert, { variant: "destructive", icon: TriangleAlert, children: __("Erases everything the toolkit saved, then reloads. This cannot be undone.", "jkd-toolkit") }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "ml-1 space-y-1 text-sm text-muted-foreground", children: getWipes().map((w) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-start gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "mt-0.5 size-3.5 shrink-0 text-destructive opacity-70", "aria-hidden": true }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: w })
    ] }, w)) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { variant: "destructive", onClick: handleReset, disabled: reset.isPending, children: [
      reset.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin", "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "size-4", "aria-hidden": true }),
      reset.isPending ? __("Resetting...", "jkd-toolkit") : __("Reset Data", "jkd-toolkit")
    ] })
  ] });
}
function InvalidateCaches() {
  const invalidate = useMutation({
    mutationFn: () => apiFetch("caches/invalidate", { method: "POST" }),
    onSuccess: () => jkdToast({ type: "success", message: __("Data refreshed.", "jkd-toolkit") }),
    onError: (e) => jkdToast({
      type: "error",
      message: e instanceof Error ? e.message : __("Could not refresh the data.", "jkd-toolkit")
    })
  });
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] sm:gap-8", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-medium leading-snug text-foreground", children: __("Refresh downloaded data", "jkd-toolkit") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1.5 text-sm leading-relaxed text-muted-foreground", children: __("Deletes the stored demos, news and product info, then downloads them again.", "jkd-toolkit") })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
      Button,
      {
        type: "button",
        variant: "primary",
        onClick: () => invalidate.mutate(),
        disabled: invalidate.isPending,
        children: [
          invalidate.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin", "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: "size-4", "aria-hidden": true }),
          invalidate.isPending ? __("Refreshing...", "jkd-toolkit") : __("Refresh now", "jkd-toolkit")
        ]
      }
    ) })
  ] });
}
function RegenerateCss() {
  const regenerate = useMutation({
    mutationFn: () => apiFetch("css/regenerate", { method: "POST" }),
    onSuccess: () => jkdToast({ type: "success", message: __("Styles rebuilt.", "jkd-toolkit") }),
    onError: (e) => jkdToast({
      type: "error",
      message: e instanceof Error ? e.message : __("Could not rebuild the styles.", "jkd-toolkit")
    })
  });
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-4 grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] sm:gap-8", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-medium leading-snug text-foreground", children: __("Rebuild styles", "jkd-toolkit") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1.5 text-sm leading-relaxed text-muted-foreground", children: __("Builds your site styles again from the current options, colors, fonts and style kit. Use it when the site still shows the old look after a change.", "jkd-toolkit") })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
      Button,
      {
        type: "button",
        variant: "primary",
        onClick: () => regenerate.mutate(),
        disabled: regenerate.isPending,
        children: [
          regenerate.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin", "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Paintbrush, { className: "size-4", "aria-hidden": true }),
          regenerate.isPending ? __("Rebuilding...", "jkd-toolkit") : __("Rebuild now", "jkd-toolkit")
        ]
      }
    ) })
  ] });
}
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
function Separator({
  className,
  orientation = "horizontal",
  decorative = true,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    Root$1,
    {
      "data-slot": "separator",
      decorative,
      orientation,
      className: cn(
        "shrink-0 bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch",
        className
      ),
      ...props
    }
  );
}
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
function Switch({
  className,
  size = "default",
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    Root$2,
    {
      "data-slot": "switch",
      "data-size": size,
      className: cn(
        // The track is a slab like every other control: a 1px border plus a hard
        // bottom edge, tinted brand once it is on. It used to be a bare tinted
        // pill - the one interactive element in the SPA with no edge at all,
        // which read as unstyled next to the inputs and buttons beside it.
        //
        // `p-px` + the slab's 1px border reproduce the 2px gutter the old
        // `border-2 border-transparent` gave the thumb, so the travel distances
        // below are unchanged: default 36 - 2 - 16 = 16px, sm 28 - 2 - 12 = 12px.
        "peer group/switch jkd-slab [--slab-depth:1px] relative inline-flex shrink-0 cursor-pointer items-center rounded-full p-px outline-none",
        "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-ring",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "data-[state=checked]:[--slab-edge:var(--edge-brand)] data-[state=checked]:bg-primary",
        "data-[state=unchecked]:bg-muted",
        "data-[size=default]:h-5 data-[size=default]:w-9 data-[size=sm]:h-4 data-[size=sm]:w-7",
        className
      ),
      ...props,
      children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        Thumb,
        {
          "data-slot": "switch-thumb",
          className: cn(
            // Deliberately bare: no edge, no shadow. The thumb is the one part of
            // the switch that is not a surface - it is the moving indicator, and
            // ringing it competed with the track's own edge for the same 20px.
            "pointer-events-none block rounded-full bg-background transition-transform",
            "group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3",
            "data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0",
            "group-data-[size=sm]/switch:data-[state=checked]:translate-x-3"
          )
        }
      )
    }
  );
}
function PreferencesPage() {
  const {
    data,
    schema,
    loading,
    error,
    refetch,
    save,
    saving,
    saveError,
    saveSuccess
  } = useSettings();
  const [form, setForm] = reactExports.useState(null);
  reactExports.useEffect(() => {
    if (data) setForm(data);
  }, [data]);
  const isUnchanged = data && form ? schema.every((field) => form[field.id] === data[field.id]) : true;
  const handleSubmit = (e) => {
    e.preventDefault();
    if (form) save(form);
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      PageHeader,
      {
        title: __("Preferences", "jkd-toolkit"),
        description: __("Fine-tune how the toolkit behaves across your site.", "jkd-toolkit"),
        actions: !loading && !error && form && schema.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
          Button,
          {
            type: "button",
            variant: "primary",
            size: "sm",
            disabled: saving || isUnchanged,
            onClick: () => save(form),
            children: saving ? __("Saving...", "jkd-toolkit") : saveSuccess ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 14 }),
              __("Saved", "jkd-toolkit")
            ] }) : __("Save Preferences", "jkd-toolkit")
          }
        )
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-w-card-action", children: [
      loading && /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "space-y-6 pt-6", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-4 w-40" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-11 w-full rounded-lg" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-3 w-64" })
      ] }) }),
      !loading && error && /* @__PURE__ */ jsxRuntimeExports.jsx(ErrorState, { message: error, onRetry: refetch }),
      !loading && !error && form && /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "space-y-8", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-base font-semibold leading-none text-foreground", children: __("Advanced", "jkd-toolkit") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1.5 text-sm text-muted-foreground", children: __("How the toolkit stores data and cleans up after itself.", "jkd-toolkit") })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("form", { onSubmit: handleSubmit, children: schema.map((field) => /* @__PURE__ */ jsxRuntimeExports.jsx(
            FieldRow,
            {
              field,
              value: form[field.id],
              onChange: (next) => setForm((prev) => prev ? { ...prev, [field.id]: next } : prev)
            },
            field.id
          )) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(InvalidateCaches, {}),
          /* @__PURE__ */ jsxRuntimeExports.jsx(RegenerateCss, {}),
          saveError && /* @__PURE__ */ jsxRuntimeExports.jsx(Alert, { variant: "error", className: "mt-4", children: saveError })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Separator, {}),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "space-y-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-base font-semibold leading-none text-destructive", children: __("Reset Data", "jkd-toolkit") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(ResetDataBlock, {})
        ] })
      ] }) })
    ] })
  ] });
}
function FieldRow({ field, value, onChange }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 gap-4 border-t border-border py-4 first:border-t-0 first:pt-0 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] sm:gap-8", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: field.id, className: "block leading-snug", children: field.label ?? field.id }),
      field.description && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1.5 text-sm leading-relaxed text-muted-foreground", children: field.description })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
      field.type === "integer" && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Input,
            {
              id: field.id,
              type: "number",
              min: field.min,
              max: field.max,
              step: field.step,
              value: typeof value === "number" ? value : Number(value ?? field.default ?? 0),
              onChange: (e) => {
                const next = parseInt(e.target.value, 10);
                onChange(
                  Number.isFinite(next) ? Math.max(field.min ?? -Infinity, Math.min(field.max ?? Infinity, next)) : field.default ?? 0
                );
              },
              placeholder: String(field.default ?? ""),
              className: field.unit ? "pr-16" : void 0
            }
          ),
          field.unit && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground", children: field.unit })
        ] }),
        field.help && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1.5 text-sm text-muted-foreground", children: field.help })
      ] }),
      field.type === "string" && /* @__PURE__ */ jsxRuntimeExports.jsx(
        Input,
        {
          id: field.id,
          type: "text",
          value: typeof value === "string" ? value : String(value ?? field.default ?? ""),
          onChange: (e) => onChange(e.target.value),
          placeholder: String(field.default ?? "")
        }
      ),
      field.type === "bool" && /* @__PURE__ */ jsxRuntimeExports.jsx(
        Switch,
        {
          id: field.id,
          checked: !!value,
          onCheckedChange: (checked) => onChange(checked)
        }
      )
    ] })
  ] });
}
const PreferencesPage$1 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: PreferencesPage
}, Symbol.toStringTag, { value: "Module" }));
export {
  ErrorState as E,
  Input as I,
  Label as L,
  PreferencesPage$1 as P,
  Switch as S,
  Separator as a,
  inputBaseClass as i
};
