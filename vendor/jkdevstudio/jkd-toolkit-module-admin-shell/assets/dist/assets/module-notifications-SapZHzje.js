import { j as jsxRuntimeExports } from "./vendor-react-B05Tu29I.js";
import { _ as __ } from "./host-runtime-Cz65F_L8.js";
import { u as useAppStore, a as apiFetch, b as apiFetchData, P as PageHeader, B as Button, C as Card, c as CardContent, S as Skeleton, E as EmptyState } from "./module-upgrade-Bw0Che5E.js";
import { B as Badge } from "./module-dashboard-CmCKk8Ox.js";
import { E as ErrorState } from "./module-changelog-3d85E5Qs.js";
import { b as useQueryClient, a as useQuery, u as useMutation } from "./vendor-query-BbOu8xYd.js";
import { a_ as CheckCheck, aR as Check } from "./vendor-icons-Dx3hJlRj.js";
function useNotifications() {
  const queryClient = useQueryClient();
  const enabled = useAppStore((s) => s.availableModules["notifications"] !== false);
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => apiFetchData("notifications", void 0, __("Failed to load notifications.", "jkd-toolkit")),
    enabled
  });
  const items = (data == null ? void 0 : data.items) ?? [];
  const unread = (data == null ? void 0 : data.unread) ?? 0;
  const banner = items.filter((n) => n.banner).map((n) => {
    var _a, _b;
    return {
      id: n.id,
      type: n.type,
      message: n.title || n.body,
      action_url: (_a = n.action) == null ? void 0 : _a.url,
      action_label: (_b = n.action) == null ? void 0 : _b.label,
      icon: n.icon,
      dismissable: n.dismissable !== false
    };
  });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["notifications"] });
  const readMutation = useMutation({
    mutationFn: (ids) => apiFetch("notifications/read", { method: "POST", body: JSON.stringify({ ids }) }),
    // Optimistic - flip read + drop the unread count immediately so the click
    // feels instant; the server write reconciles on settle.
    onMutate: (ids) => {
      const idSet = new Set(ids);
      queryClient.setQueryData(["notifications"], (old) => {
        if (!old) return old;
        let unread2 = old.unread;
        const items2 = old.items.map((n) => {
          if (idSet.has(n.id) && !n.read) {
            unread2 = Math.max(0, unread2 - 1);
            return { ...n, read: true };
          }
          return n;
        });
        return { ...old, items: items2, unread: unread2 };
      });
    },
    onSettled: invalidate
  });
  const readAllMutation = useMutation({
    mutationFn: () => apiFetch("notifications/read-all", { method: "POST" }),
    onMutate: () => {
      queryClient.setQueryData(
        ["notifications"],
        (old) => old ? { ...old, items: old.items.map((n) => ({ ...n, read: true })), unread: 0 } : old
      );
    },
    onSettled: invalidate
  });
  const dismissMutation = useMutation({
    mutationFn: (id) => apiFetch("notifications/dismiss", { method: "POST", body: JSON.stringify({ id }) }),
    onMutate: async (id) => {
      const previous = queryClient.getQueryData(["notifications"]);
      queryClient.setQueryData(
        ["notifications"],
        (old) => old ? { ...old, items: old.items.map((n) => n.id === id ? { ...n, banner: false } : n) } : old
      );
      return { previous };
    },
    onError: (_err, _id, context) => {
      if ((context == null ? void 0 : context.previous) !== void 0) {
        queryClient.setQueryData(["notifications"], context.previous);
      }
    },
    onSettled: invalidate
  });
  return {
    items,
    unread,
    banner,
    loading: isLoading,
    error: (error == null ? void 0 : error.message) ?? null,
    refetch,
    markRead: (ids) => readMutation.mutate(ids),
    markAllRead: () => readAllMutation.mutate(),
    dismissBanner: (id) => dismissMutation.mutate(id)
  };
}
const TYPE_VARIANT = {
  info: "info",
  success: "success",
  warning: "warning",
  error: "error"
};
function formatWhen(ts) {
  if (!ts) return "";
  return new Date(ts * 1e3).toLocaleString(void 0, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}
function NotificationCard({
  item,
  onRead
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { size: "sm", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "flex items-start gap-3", children: [
    !item.read && /* @__PURE__ */ jsxRuntimeExports.jsx(
      "span",
      {
        className: "mt-1.5 size-2 flex-shrink-0 rounded-full bg-primary",
        "aria-hidden": "true"
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1 space-y-1", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: TYPE_VARIANT[item.type], size: "sm", children: item.type }),
        item.title ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-medium text-foreground", children: item.title }) : null,
        item.created_at ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: formatWhen(item.created_at) }) : null
      ] }),
      item.body ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: item.body }) : null,
      item.action ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        "a",
        {
          href: item.action.url,
          className: "inline-block text-sm font-medium text-primary underline underline-offset-4",
          children: item.action.label
        }
      ) : null
    ] }),
    !item.read ? /* @__PURE__ */ jsxRuntimeExports.jsx(
      Button,
      {
        variant: "ghost",
        size: "icon-sm",
        className: "hover:bg-gray-50",
        onClick: () => onRead(item.id),
        "aria-label": __("Mark as read", "jkd-toolkit"),
        title: __("Mark as read", "jkd-toolkit"),
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "size-4", "aria-hidden": "true" })
      }
    ) : null
  ] }) });
}
function NotificationsPage() {
  const { items, unread, loading, error, refetch, markRead, markAllRead } = useNotifications();
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      PageHeader,
      {
        title: __("Notifications", "jkd-toolkit"),
        description: __("Messages from the toolkit and your theme.", "jkd-toolkit"),
        actions: unread > 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { variant: "primary", size: "sm", onClick: () => markAllRead(), children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(CheckCheck, { className: "size-4", "aria-hidden": "true" }),
          __("Mark all read", "jkd-toolkit")
        ] }) : void 0
      }
    ),
    loading && /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "space-y-3 py-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-4 w-1/3" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-4 w-full" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-4 w-2/3" })
    ] }) }),
    !loading && error && /* @__PURE__ */ jsxRuntimeExports.jsx(ErrorState, { message: error, onRetry: refetch }),
    !loading && !error && items.length === 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
      EmptyState,
      {
        description: __("No notifications yet. Messages from the toolkit and your theme will appear here.", "jkd-toolkit")
      }
    ),
    !loading && !error && items.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex max-w-card-action flex-col gap-3", children: items.map((item) => /* @__PURE__ */ jsxRuntimeExports.jsx(NotificationCard, { item, onRead: (id) => markRead([id]) }, item.id)) })
  ] });
}
const NotificationsPage$1 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: NotificationsPage
}, Symbol.toStringTag, { value: "Module" }));
export {
  NotificationsPage$1 as N,
  useNotifications as u
};
