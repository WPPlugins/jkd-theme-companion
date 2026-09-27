var _a, _b;
import { j as jsxRuntimeExports, R as React, c as ReactDOM, r as reactExports, u as useParams, L as Link, d as useLocation, N as Navigate, e as useNavigate } from "./vendor-react-CBbdtnf2.js";
import { L as LoaderCircle, P as PackageX, D as Download, a as PackagePlus, A as ArrowRight, C as Crown, T as TextAlignJustify, b as TextAlignEnd, c as TextAlignCenter, d as TextAlignStart, S as Save, e as Copy, f as Trash2, g as SquarePen, M as Minus, h as Plus, i as ChevronRight, j as ChevronDown, X, k as Archive, l as Menu, m as Search, n as CircleX, o as TriangleAlert, I as Info, p as CircleCheckBig, q as Star, H as Heart, r as LifeBuoy, s as ShieldCheck, t as ShieldX, u as ShieldAlert, v as CalendarClock, w as Clock, x as Calendar, y as MapPin, z as Phone, R as Rss, B as Twitch, E as Dribbble, G as Github, F as Linkedin, Y as Youtube, J as Twitter, K as Instagram, N as Facebook, O as Bot, Q as Settings2, U as ArrowDownUp, V as RefreshCw, W as GitCompareArrows, Z as Upload, _ as LayoutGrid, $ as Library, a0 as Box, a1 as SlidersHorizontal, a2 as SlidersVertical, a3 as Paintbrush, a4 as WandSparkles, a5 as Share2, a6 as Mail, a7 as ShoppingCart, a8 as Megaphone, a9 as Eye, aa as Globe, ab as Folder, ac as Tag, ad as Newspaper, ae as FileText, af as Navigation, ag as PanelBottom, ah as PanelTop, ai as PanelsTopLeft, aj as Image, ak as Type, al as Sparkles, am as Brush, an as Palette, ao as Map, ap as ShoppingBag, aq as Rocket, ar as History, as as RotateCcw, at as Bell, au as Layers, av as ArrowLeftRight, aw as Puzzle, ax as ExternalLink, ay as MessageCircle, az as BookOpen, aA as Stethoscope, aB as Wrench, aC as Plug, aD as ScrollText, aE as CircleArrowDown, aF as KeyRound, aG as LayoutDashboard, aH as Settings, aI as Check, aJ as Lock, aK as GraduationCap, aL as MessagesSquare, aM as Ellipsis, aN as ArrowLeft, aO as PanelRight, aP as House } from "./vendor-icons-DEry0Tua.js";
import { u as useMutation, a as useQuery } from "./vendor-query-CSqY8G1x.js";
import { B as Badge } from "./module-dashboard-D1O-RxPt.js";
import { S as Slot, R as Root3, T as Trigger, P as Portal, C as Content2, A as Arrow2, a as Provider, b as Root2, I as Item2, c as Indicator, d as Root2$1, e as Item, H as Header, f as Trigger2, g as Content2$1, h as Root2$2, i as Trigger$1, j as Portal$1, k as Content2$2 } from "./vendor-radix-CO8qP6_5.js";
import { c as clsx, t as twMerge } from "./vendor-style-utils-BlsH02dj.js";
import { c as create } from "./vendor-state-BlEJknwa.js";
const scriptRel = "modulepreload";
const assetsURL = function(dep, importerUrl) {
  return new URL(dep, importerUrl).href;
};
const seen = {};
const __vitePreload = function preload(baseModule, deps, importerUrl) {
  let promise = Promise.resolve();
  if (deps && deps.length > 0) {
    let allSettled2 = function(promises) {
      return Promise.all(
        promises.map(
          (p) => Promise.resolve(p).then(
            (value) => ({ status: "fulfilled", value }),
            (reason) => ({ status: "rejected", reason })
          )
        )
      );
    };
    const links = document.getElementsByTagName("link");
    const cspNonceMeta = document.querySelector(
      "meta[property=csp-nonce]"
    );
    const cspNonce = (cspNonceMeta == null ? void 0 : cspNonceMeta.nonce) || (cspNonceMeta == null ? void 0 : cspNonceMeta.getAttribute("nonce"));
    promise = allSettled2(
      deps.map((dep) => {
        dep = assetsURL(dep, importerUrl);
        if (dep in seen) return;
        seen[dep] = true;
        const isCss = dep.endsWith(".css");
        const cssSelector = isCss ? '[rel="stylesheet"]' : "";
        const isBaseRelative = !!importerUrl;
        if (isBaseRelative) {
          for (let i = links.length - 1; i >= 0; i--) {
            const link2 = links[i];
            if (link2.href === dep && (!isCss || link2.rel === "stylesheet")) {
              return;
            }
          }
        } else if (document.querySelector(`link[href="${dep}"]${cssSelector}`)) {
          return;
        }
        const link = document.createElement("link");
        link.rel = isCss ? "stylesheet" : scriptRel;
        if (!isCss) {
          link.as = "script";
        }
        link.crossOrigin = "";
        link.href = dep;
        if (cspNonce) {
          link.setAttribute("nonce", cspNonce);
        }
        document.head.appendChild(link);
        if (isCss) {
          return new Promise((res, rej) => {
            link.addEventListener("load", res);
            link.addEventListener(
              "error",
              () => rej(new Error(`Unable to preload CSS for ${dep}`))
            );
          });
        }
      })
    );
  }
  function handlePreloadError(err) {
    const e = new Event("vite:preloadError", {
      cancelable: true
    });
    e.payload = err;
    window.dispatchEvent(e);
    if (!e.defaultPrevented) {
      throw err;
    }
  }
  return promise.then((res) => {
    for (const item of res || []) {
      if (item.status !== "rejected") continue;
      handlePreloadError(item.reason);
    }
    return baseModule().catch(handlePreloadError);
  });
};
const wp = typeof window !== "undefined" ? window.wp : void 0;
const i18n = (wp == null ? void 0 : wp.i18n) ?? {};
const __ = i18n.__ ?? ((text) => text);
const _x = i18n._x ?? ((text) => text);
const _n = i18n._n ?? ((single, plural, number) => number === 1 ? single : plural);
i18n._nx ?? ((single, plural, number) => number === 1 ? single : plural);
const sprintf = i18n.sprintf ?? ((format, ...args) => {
  let i = 0;
  return format.replace(/%(\d+\$)?[sd]/g, (_m, pos) => {
    const idx = pos ? parseInt(pos, 10) - 1 : i++;
    return String(args[idx] ?? "");
  });
});
i18n.setLocaleData ?? (() => void 0);
i18n.isRTL ?? (() => false);
i18n.hasTranslation ?? (() => false);
const registry = {
  routes: [],
  topLevelRoutes: [],
  railSections: [],
  quickActionTiles: [],
  navItems: []
};
function registerExtension(part) {
  if (part.routes) registry.routes.push(...part.routes);
  if (part.topLevelRoutes) registry.topLevelRoutes.push(...part.topLevelRoutes);
  if (part.railSections) registry.railSections.push(...part.railSections);
  if (part.quickActionTiles) registry.quickActionTiles.push(...part.quickActionTiles);
  if (part.navItems) registry.navItems.push(...part.navItems);
  if (part.promoBar) registry.promoBar = part.promoBar;
  if (part.dashboardPromoCard) registry.dashboardPromoCard = part.dashboardPromoCard;
  if (part.sidebarCta) registry.sidebarCta = part.sidebarCta;
  if (part.themeOptionsSchemaNav) registry.themeOptionsSchemaNav = part.themeOptionsSchemaNav;
  if (part.lockedFeatureCta) registry.lockedFeatureCta = part.lockedFeatureCta;
  if (part.lockCopy) registry.lockCopy = part.lockCopy;
  if (part.lockRoute) registry.lockRoute = part.lockRoute;
}
function getExtensions() {
  return registry;
}
const EMPTY_WELCOME = { screenshot: "", name: "", description: "", start_url: "#/theme-options" };
const useAppStore = create((set) => ({
  nonce: "",
  availableModules: {},
  customizerPages: [],
  i18nPlugin: null,
  themeName: "",
  themeBaseName: "",
  themeFullName: "",
  themeVersion: "",
  themeLogo: "",
  themeThumbnail: "",
  themePreviewImage: "",
  welcome: EMPTY_WELCOME,
  upgradeCta: null,
  upgradeCtaDismissedUntil: null,
  features: null,
  faq: null,
  lite: null,
  proPlugin: null,
  renewSupport: null,
  purchaseUrl: "",
  links: {},
  knowledgeBase: {},
  sourceId: "",
  version: "",
  homeUrl: "",
  editionBadge: null,
  isDev: false,
  sidebarMobileOpen: false,
  railOpen: false,
  hubOffline: false,
  init() {
    var _a2;
    const bootstrap = window.__JKD_TOOLKIT__;
    if (!bootstrap) return;
    set({
      nonce: bootstrap.nonce ?? "",
      availableModules: bootstrap.available_modules ?? {},
      customizerPages: bootstrap.customizer_pages ?? [],
      i18nPlugin: bootstrap.i18n_plugin ?? null,
      themeName: bootstrap.theme_name ?? "",
      themeBaseName: bootstrap.theme_base_name ?? "",
      themeFullName: bootstrap.theme_full_name ?? bootstrap.theme_name ?? "",
      themeVersion: bootstrap.theme_version ?? "",
      themeLogo: bootstrap.theme_thumbnail ?? "",
      themeThumbnail: bootstrap.theme_thumbnail ?? "",
      themePreviewImage: bootstrap.theme_preview_image ?? "",
      welcome: bootstrap.welcome ?? EMPTY_WELCOME,
      upgradeCta: bootstrap.upgradeCta ?? null,
      upgradeCtaDismissedUntil: bootstrap.upgradeCtaDismissedUntil ?? null,
      features: bootstrap.features ?? null,
      faq: bootstrap.faq ?? null,
      lite: bootstrap.lite ?? null,
      proPlugin: bootstrap.pro_plugin ?? null,
      renewSupport: bootstrap.renewSupport ?? null,
      purchaseUrl: bootstrap.purchaseUrl ?? "",
      links: ((_a2 = bootstrap.resourceLinks) == null ? void 0 : _a2.links) ?? {},
      knowledgeBase: bootstrap.knowledgeBase ?? {},
      sourceId: bootstrap.source_id ?? "",
      version: bootstrap.version ?? "",
      homeUrl: bootstrap.home_url ?? "",
      editionBadge: bootstrap.editionBadge ?? null,
      isDev: bootstrap.is_dev ?? false
    });
  },
  updateNonce(nonce) {
    set({ nonce });
    if (window.__JKD_TOOLKIT__) {
      window.__JKD_TOOLKIT__.nonce = nonce;
    }
  },
  setSidebarMobileOpen(open) {
    set({ sidebarMobileOpen: open });
  },
  setRailOpen(open) {
    set({ railOpen: open });
  },
  setHubOffline(offline) {
    set({ hubOffline: offline });
  },
  setUpgradeCtaDismissedUntil(ts) {
    set({ upgradeCtaDismissedUntil: ts });
    if (window.__JKD_TOOLKIT__) {
      window.__JKD_TOOLKIT__.upgradeCtaDismissedUntil = ts;
    }
  },
  async retryHubConnection() {
    var _a2;
    try {
      const pingUrl = (((_a2 = window.__JKD_TOOLKIT__) == null ? void 0 : _a2.rest_url) ?? "").replace(/\/$/, "") + "/ping";
      const res = await fetch(pingUrl, { credentials: "same-origin" });
      if (res.ok) {
        set({ hubOffline: false });
      }
    } catch {
    }
  }
}));
function cva(base, config) {
  return (props) => {
    const selected = props ?? {};
    const pick = (key) => {
      var _a2;
      return selected[key] ?? ((_a2 = config == null ? void 0 : config.defaultVariants) == null ? void 0 : _a2[key]);
    };
    if (!(config == null ? void 0 : config.variants)) {
      return clsx(base, selected.class, selected.className);
    }
    const variantClasses = Object.keys(config.variants).map((key) => {
      const value = pick(key);
      if (value === null || value === void 0) return void 0;
      return config.variants[key][value];
    });
    const compound = (config.compoundVariants ?? []).filter(
      (cv) => Object.entries(cv).every(([k, v]) => {
        if (k === "class" || k === "className") return true;
        const current = pick(k);
        return Array.isArray(v) ? v.includes(current) : current === v;
      })
    ).map((cv) => [cv.class, cv.className]);
    return clsx(
      base,
      variantClasses,
      compound,
      selected.class,
      selected.className
    );
  };
}
function cn$1(...inputs) {
  return twMerge(clsx(inputs));
}
const buttonVariants = cva(
  // The slab (border + hard bottom edge, lifting on hover and sinking on press)
  // comes from `.jkd-slab` / `.jkd-slab-lift` in resources/css/edge.css. It is
  // applied PER VARIANT, not here: `ghost` and `link` are flat by design, and a
  // base class cannot be taken back by a variant. Each variant that opts in
  // also picks its edge COLOUR via `--slab-edge`. Buttons sit at 3px depth,
  // icon buttons at 2px. Never add a `border-*` utility alongside the slab - it
  // would beat the slab's own border colour.
  //
  // Focus is an OUTLINE, not a ring. Tailwind's `ring-*` compiles to box-shadow,
  // which replaces the slab's bottom edge wholesale - so tabbing to a button
  // used to flatten it. Outline sits on its own property and stacks cleanly.
  //
  // `no-underline` is not cosmetic: with `asChild` the button IS an <a>, and WP
  // admin underlines every link. A button label is never underlined - only the
  // `link` variant puts it back, on hover.
  "relative group/button inline-flex shrink-0 items-center justify-center rounded-lg bg-clip-padding no-underline text-sm font-medium whitespace-nowrap outline-none select-none [--slab-depth:3px] focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 aria-invalid:[--slab-edge:var(--edge-danger)] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "jkd-slab jkd-slab-lift [--slab-edge:var(--edge-brand)] bg-primary text-primary-foreground",
        // Project alias kept so legacy consumers using `variant="primary"` work.
        primary: "jkd-slab jkd-slab-lift [--slab-edge:var(--edge-brand)] bg-primary text-primary-foreground",
        // `brand` was the explicit brand-teal variant - same role as primary now.
        brand: "jkd-slab jkd-slab-lift [--slab-edge:var(--edge-brand)] bg-primary text-primary-foreground",
        // No slab variant changes colour on hover - `.jkd-slab-lift` lifts the
        // surface and grows the edge, and that is the whole hover. A wash under
        // the cursor read as a second, heavier button dropping in. The open
        // state still fills, since that is a held state and needs to survive
        // the pointer leaving.
        outline: "jkd-slab jkd-slab-lift bg-background aria-expanded:bg-muted aria-expanded:text-foreground",
        // Plain ground, not a grey fill: the slab already separates the button
        // from the page, so tinting it as well made every secondary action read
        // heavier than the primary one next to it. Hover is the lift, nothing
        // else (see `outline` above).
        secondary: "jkd-slab jkd-slab-lift bg-background text-secondary-foreground aria-expanded:bg-muted",
        // Ghost is a bare hover surface, not a raised one - no slab.
        ghost: "transition-colors hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        // Destructive variants override the focus outline to match their own
        // colour - a red button gets a red outline, not the neutral accent one.
        destructive: "jkd-slab jkd-slab-lift [--slab-edge:var(--edge-danger)] bg-destructive text-destructive-foreground focus-visible:outline-destructive",
        "destructive-outline": "jkd-slab jkd-slab-lift [--slab-edge:var(--edge-alert-error)] text-destructive focus-visible:outline-destructive",
        "danger-soft": "jkd-slab jkd-slab-lift [--slab-edge:var(--edge-alert-error)] bg-[var(--btn-danger-soft-fill)] text-[var(--alert-error-title)] focus-visible:outline-destructive",
        // Tone-matched soft buttons for actions INSIDE an Alert. Fill, edge and
        // label all come from that alert's OWN `--alert-*` / `--edge-alert-*`
        // set, so the button is the same hue as the panel under it and as the
        // border around it. They used to mix a Tailwind ramp fill (`amber-100`)
        // with an edge token derived from stock Tailwind - and since the ramps
        // are desaturated here, the button ended up one colour and its own
        // decoration another.
        "info-soft": "jkd-slab jkd-slab-lift [--slab-edge:var(--edge-alert-info)] bg-[var(--btn-info-soft-fill)] text-[var(--alert-info-title)] focus-visible:outline-[var(--alert-info-icon)]",
        "warning-soft": "jkd-slab jkd-slab-lift [--slab-edge:var(--edge-alert-warning)] bg-[var(--btn-warning-soft-fill)] text-[var(--alert-warning-title)] focus-visible:outline-[var(--alert-warning-icon)]",
        "success-soft": "jkd-slab jkd-slab-lift [--slab-edge:var(--edge-alert-success)] bg-[var(--btn-success-soft-fill)] text-[var(--alert-success-title)] focus-visible:outline-[var(--alert-success-icon)]",
        // A text link is not a pressable surface - flat, and no nudge.
        link: "transition-colors text-primary underline-offset-4 hover:underline"
      },
      size: {
        // Canonical 3-size scale: XS 28 / SM 32 / MD 36 (px). `default` is an
        // alias of `md`. There is deliberately NO size above 36: with the slab's
        // 3px edge under it a 40px button read as a block, not a control.
        default: "h-9 gap-2 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        xs: "h-7 gap-1 rounded-lg px-2.5 text-xs has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        sm: "h-8 gap-1.5 rounded-lg px-3 text-sm has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3.5",
        md: "h-9 gap-2 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        // 35px - the height reset.css enforces on every input / select. Use it
        // for a button standing IN a row of controls (a toolbar's Refresh next
        // to a search field and a filter), where `md`'s 36px reads as a taller
        // button that missed the line.
        control: "h-[35px] gap-2 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        // Icon buttons sit one step shallower than a labelled button - a 3px
        // edge under a 28px square reads as a slab, not a control.
        icon: "size-9 [--slab-depth:2px]",
        "icon-xs": "size-6 rounded-lg [--slab-depth:2px] [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8 rounded-lg [--slab-depth:2px]"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
);
function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  iconLeft: IconLeft,
  iconRight: IconRight,
  loading = false,
  loadingText,
  disabled,
  children,
  ...props
}) {
  if (asChild) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      Slot,
      {
        "data-slot": "button",
        "data-variant": variant,
        "data-size": size,
        className: cn$1(buttonVariants({ variant, size, className })),
        ...props,
        children
      }
    );
  }
  const content = /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    IconLeft && /* @__PURE__ */ jsxRuntimeExports.jsx(IconLeft, { "data-icon": "inline-start", "aria-hidden": "true" }),
    children,
    IconRight && /* @__PURE__ */ jsxRuntimeExports.jsx(IconRight, { "data-icon": "inline-end", "aria-hidden": "true" })
  ] });
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "button",
    {
      "data-slot": "button",
      "data-variant": variant,
      "data-size": size,
      "data-loading": loading || void 0,
      "aria-busy": loading || void 0,
      className: cn$1(buttonVariants({ variant, size, className })),
      disabled: disabled || loading,
      ...props,
      children: loading ? (
        // Both states stack in ONE grid cell, so the button is as wide as the
        // WIDER of them and the variant's own padding still applies. An
        // absolutely positioned overlay used to sit edge to edge, which pushed a
        // long loading label ("Writing...") flush against the button's sides.
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "grid items-center", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "invisible col-start-1 row-start-1 inline-flex items-center justify-center gap-2", children: content }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "col-start-1 row-start-1 inline-flex items-center justify-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "animate-spin", "data-icon": "inline-start", "aria-hidden": "true" }),
            loadingText
          ] })
        ] })
      ) : content
    }
  );
}
function GateShell({
  icon: Icon,
  image,
  tone = "primary",
  title,
  description,
  children
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-h-[360px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-muted-foreground/30 bg-card px-8 py-10 text-center", children: [
    image ? /* @__PURE__ */ jsxRuntimeExports.jsx("img", { src: image, alt: "", "aria-hidden": true, className: "mb-5 size-10" }) : Icon ? /* @__PURE__ */ jsxRuntimeExports.jsx(
      Icon,
      {
        size: 38,
        className: cn$1("mb-5", tone === "primary" ? "text-primary" : "opacity-30"),
        "aria-hidden": true
      }
    ) : null,
    /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-lg font-semibold text-foreground", children: title }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground", children: description }),
    children && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-5 flex flex-col items-center gap-1", children })
  ] });
}
function proName() {
  var _a2;
  const base = ((_a2 = window.__JKD_TOOLKIT__) == null ? void 0 : _a2.theme_base_name) || "";
  return base ? sprintf(
    /* translators: %s: theme name */
    __("%s Pro", "jkd-toolkit"),
    base
  ) : __("Pro", "jkd-toolkit");
}
function CompanionOutdatedScreen() {
  const pro = proName();
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    GateShell,
    {
      icon: PackageX,
      tone: "muted",
      title: __("This feature is not in your plugin yet", "jkd-toolkit"),
      description: sprintf(
        /* translators: %s: Pro plugin name */
        __("Your license is active, but the installed %s does not include this feature. Update the plugin to get it.", "jkd-toolkit"),
        pro
      )
    }
  );
}
function getBootstrap() {
  return window.__JKD_TOOLKIT__;
}
function isNetworkError(err) {
  return err instanceof TypeError && err.message === "Failed to fetch";
}
let nonceRefreshPromise = null;
async function refreshNonce() {
  if (nonceRefreshPromise) {
    return nonceRefreshPromise;
  }
  nonceRefreshPromise = fetch("/wp-admin/admin-ajax.php?action=rest-nonce", {
    credentials: "same-origin"
  }).then((res) => res.text()).then((nonce) => {
    if (window.__JKD_TOOLKIT__) {
      window.__JKD_TOOLKIT__.nonce = nonce;
    }
    return nonce;
  }).finally(() => {
    nonceRefreshPromise = null;
  });
  return nonceRefreshPromise;
}
async function apiFetchRaw(path, options = {}) {
  return request(path, options);
}
async function apiFetch(path, options = {}) {
  const response = await request(path, options);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const message = body && typeof body.message === "string" && body.message ? body.message : `API request failed with status ${response.status}`;
    throw new Error(message);
  }
  return response.json();
}
async function request(path, options = {}) {
  const bootstrap = getBootstrap();
  if (!(bootstrap == null ? void 0 : bootstrap.rest_url)) {
    throw new Error("Toolkit bootstrap data is not available.");
  }
  const url = bootstrap.rest_url.replace(/\/$/, "") + "/" + path.replace(/^\//, "");
  const makeRequest = (nonce) => fetch(url, {
    ...options,
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-WP-Nonce": nonce,
      ...options.headers ?? {}
    }
  });
  let response;
  try {
    response = await makeRequest(bootstrap.nonce);
    if (response.status === 401 || response.status === 403) {
      const freshNonce = await refreshNonce();
      response = await makeRequest(freshNonce);
    }
  } catch (err) {
    if (isNetworkError(err)) {
      useAppStore.getState().setHubOffline(true);
    }
    throw err;
  }
  return response;
}
async function apiFetchData(path, options = {}, errorMessage = "Request failed.") {
  const res = await apiFetch(path, options);
  if (!res.success) {
    throw new Error(res.message ?? errorMessage);
  }
  return res.data;
}
function __insertCSS(code) {
  if (typeof document == "undefined") return;
  let head = document.head || document.getElementsByTagName("head")[0];
  let style = document.createElement("style");
  style.type = "text/css";
  head.appendChild(style);
  style.styleSheet ? style.styleSheet.cssText = code : style.appendChild(document.createTextNode(code));
}
const getAsset = (type) => {
  switch (type) {
    case "success":
      return SuccessIcon;
    case "info":
      return InfoIcon;
    case "warning":
      return WarningIcon;
    case "error":
      return ErrorIcon;
    default:
      return null;
  }
};
const bars = Array(12).fill(0);
const Loader = ({ visible, className }) => {
  return /* @__PURE__ */ React.createElement("div", {
    className: [
      "sonner-loading-wrapper",
      className
    ].filter(Boolean).join(" "),
    "data-visible": visible
  }, /* @__PURE__ */ React.createElement("div", {
    className: "sonner-spinner"
  }, bars.map((_, i) => /* @__PURE__ */ React.createElement("div", {
    className: "sonner-loading-bar",
    key: `spinner-bar-${i}`
  }))));
};
const SuccessIcon = /* @__PURE__ */ React.createElement("svg", {
  xmlns: "http://www.w3.org/2000/svg",
  viewBox: "0 0 20 20",
  fill: "currentColor",
  height: "20",
  width: "20"
}, /* @__PURE__ */ React.createElement("path", {
  fillRule: "evenodd",
  d: "M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z",
  clipRule: "evenodd"
}));
const WarningIcon = /* @__PURE__ */ React.createElement("svg", {
  xmlns: "http://www.w3.org/2000/svg",
  viewBox: "0 0 24 24",
  fill: "currentColor",
  height: "20",
  width: "20"
}, /* @__PURE__ */ React.createElement("path", {
  fillRule: "evenodd",
  d: "M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.003zM12 8.25a.75.75 0 01.75.75v3.75a.75.75 0 01-1.5 0V9a.75.75 0 01.75-.75zm0 8.25a.75.75 0 100-1.5.75.75 0 000 1.5z",
  clipRule: "evenodd"
}));
const InfoIcon = /* @__PURE__ */ React.createElement("svg", {
  xmlns: "http://www.w3.org/2000/svg",
  viewBox: "0 0 20 20",
  fill: "currentColor",
  height: "20",
  width: "20"
}, /* @__PURE__ */ React.createElement("path", {
  fillRule: "evenodd",
  d: "M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z",
  clipRule: "evenodd"
}));
const ErrorIcon = /* @__PURE__ */ React.createElement("svg", {
  xmlns: "http://www.w3.org/2000/svg",
  viewBox: "0 0 20 20",
  fill: "currentColor",
  height: "20",
  width: "20"
}, /* @__PURE__ */ React.createElement("path", {
  fillRule: "evenodd",
  d: "M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z",
  clipRule: "evenodd"
}));
const CloseIcon = /* @__PURE__ */ React.createElement("svg", {
  xmlns: "http://www.w3.org/2000/svg",
  width: "12",
  height: "12",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: "1.5",
  strokeLinecap: "round",
  strokeLinejoin: "round"
}, /* @__PURE__ */ React.createElement("line", {
  x1: "18",
  y1: "6",
  x2: "6",
  y2: "18"
}), /* @__PURE__ */ React.createElement("line", {
  x1: "6",
  y1: "6",
  x2: "18",
  y2: "18"
}));
const useIsDocumentHidden = () => {
  const [isDocumentHidden, setIsDocumentHidden] = React.useState(document.hidden);
  React.useEffect(() => {
    const callback = () => {
      setIsDocumentHidden(document.hidden);
    };
    document.addEventListener("visibilitychange", callback);
    return () => window.removeEventListener("visibilitychange", callback);
  }, []);
  return isDocumentHidden;
};
let toastsCounter = 1;
class Observer {
  constructor() {
    this.subscribe = (subscriber) => {
      this.subscribers.push(subscriber);
      return () => {
        const index = this.subscribers.indexOf(subscriber);
        this.subscribers.splice(index, 1);
      };
    };
    this.publish = (data) => {
      this.subscribers.forEach((subscriber) => subscriber(data));
    };
    this.addToast = (data) => {
      this.publish(data);
      this.toasts = [
        ...this.toasts,
        data
      ];
    };
    this.create = (data) => {
      var _data_id;
      const { message, ...rest } = data;
      const id = typeof (data == null ? void 0 : data.id) === "number" || ((_data_id = data.id) == null ? void 0 : _data_id.length) > 0 ? data.id : toastsCounter++;
      const alreadyExists = this.toasts.find((toast2) => {
        return toast2.id === id;
      });
      const dismissible = data.dismissible === void 0 ? true : data.dismissible;
      if (this.dismissedToasts.has(id)) {
        this.dismissedToasts.delete(id);
      }
      if (alreadyExists) {
        this.toasts = this.toasts.map((toast2) => {
          if (toast2.id === id) {
            this.publish({
              ...toast2,
              ...data,
              id,
              title: message
            });
            return {
              ...toast2,
              ...data,
              id,
              dismissible,
              title: message
            };
          }
          return toast2;
        });
      } else {
        this.addToast({
          title: message,
          ...rest,
          dismissible,
          id
        });
      }
      return id;
    };
    this.dismiss = (id) => {
      if (id) {
        this.dismissedToasts.add(id);
        requestAnimationFrame(() => this.subscribers.forEach((subscriber) => subscriber({
          id,
          dismiss: true
        })));
      } else {
        this.toasts.forEach((toast2) => {
          this.subscribers.forEach((subscriber) => subscriber({
            id: toast2.id,
            dismiss: true
          }));
        });
      }
      return id;
    };
    this.message = (message, data) => {
      return this.create({
        ...data,
        message
      });
    };
    this.error = (message, data) => {
      return this.create({
        ...data,
        message,
        type: "error"
      });
    };
    this.success = (message, data) => {
      return this.create({
        ...data,
        type: "success",
        message
      });
    };
    this.info = (message, data) => {
      return this.create({
        ...data,
        type: "info",
        message
      });
    };
    this.warning = (message, data) => {
      return this.create({
        ...data,
        type: "warning",
        message
      });
    };
    this.loading = (message, data) => {
      return this.create({
        ...data,
        type: "loading",
        message
      });
    };
    this.promise = (promise, data) => {
      if (!data) {
        return;
      }
      let id = void 0;
      if (data.loading !== void 0) {
        id = this.create({
          ...data,
          promise,
          type: "loading",
          message: data.loading,
          description: typeof data.description !== "function" ? data.description : void 0
        });
      }
      const p = Promise.resolve(promise instanceof Function ? promise() : promise);
      let shouldDismiss = id !== void 0;
      let result;
      const originalPromise = p.then(async (response) => {
        result = [
          "resolve",
          response
        ];
        const isReactElementResponse = React.isValidElement(response);
        if (isReactElementResponse) {
          shouldDismiss = false;
          this.create({
            id,
            type: "default",
            message: response
          });
        } else if (isHttpResponse(response) && !response.ok) {
          shouldDismiss = false;
          const promiseData = typeof data.error === "function" ? await data.error(`HTTP error! status: ${response.status}`) : data.error;
          const description = typeof data.description === "function" ? await data.description(`HTTP error! status: ${response.status}`) : data.description;
          const isExtendedResult = typeof promiseData === "object" && !React.isValidElement(promiseData);
          const toastSettings = isExtendedResult ? promiseData : {
            message: promiseData
          };
          this.create({
            id,
            type: "error",
            description,
            ...toastSettings
          });
        } else if (response instanceof Error) {
          shouldDismiss = false;
          const promiseData = typeof data.error === "function" ? await data.error(response) : data.error;
          const description = typeof data.description === "function" ? await data.description(response) : data.description;
          const isExtendedResult = typeof promiseData === "object" && !React.isValidElement(promiseData);
          const toastSettings = isExtendedResult ? promiseData : {
            message: promiseData
          };
          this.create({
            id,
            type: "error",
            description,
            ...toastSettings
          });
        } else if (data.success !== void 0) {
          shouldDismiss = false;
          const promiseData = typeof data.success === "function" ? await data.success(response) : data.success;
          const description = typeof data.description === "function" ? await data.description(response) : data.description;
          const isExtendedResult = typeof promiseData === "object" && !React.isValidElement(promiseData);
          const toastSettings = isExtendedResult ? promiseData : {
            message: promiseData
          };
          this.create({
            id,
            type: "success",
            description,
            ...toastSettings
          });
        }
      }).catch(async (error) => {
        result = [
          "reject",
          error
        ];
        if (data.error !== void 0) {
          shouldDismiss = false;
          const promiseData = typeof data.error === "function" ? await data.error(error) : data.error;
          const description = typeof data.description === "function" ? await data.description(error) : data.description;
          const isExtendedResult = typeof promiseData === "object" && !React.isValidElement(promiseData);
          const toastSettings = isExtendedResult ? promiseData : {
            message: promiseData
          };
          this.create({
            id,
            type: "error",
            description,
            ...toastSettings
          });
        }
      }).finally(() => {
        if (shouldDismiss) {
          this.dismiss(id);
          id = void 0;
        }
        data.finally == null ? void 0 : data.finally.call(data);
      });
      const unwrap = () => new Promise((resolve, reject) => originalPromise.then(() => result[0] === "reject" ? reject(result[1]) : resolve(result[1])).catch(reject));
      if (typeof id !== "string" && typeof id !== "number") {
        return {
          unwrap
        };
      } else {
        return Object.assign(id, {
          unwrap
        });
      }
    };
    this.custom = (jsx, data) => {
      const id = (data == null ? void 0 : data.id) || toastsCounter++;
      this.create({
        jsx: jsx(id),
        id,
        ...data
      });
      return id;
    };
    this.getActiveToasts = () => {
      return this.toasts.filter((toast2) => !this.dismissedToasts.has(toast2.id));
    };
    this.subscribers = [];
    this.toasts = [];
    this.dismissedToasts = /* @__PURE__ */ new Set();
  }
}
const ToastState = new Observer();
const toastFunction = (message, data) => {
  const id = (data == null ? void 0 : data.id) || toastsCounter++;
  ToastState.addToast({
    title: message,
    ...data,
    id
  });
  return id;
};
const isHttpResponse = (data) => {
  return data && typeof data === "object" && "ok" in data && typeof data.ok === "boolean" && "status" in data && typeof data.status === "number";
};
const basicToast = toastFunction;
const getHistory = () => ToastState.toasts;
const getToasts = () => ToastState.getActiveToasts();
const toast = Object.assign(basicToast, {
  success: ToastState.success,
  info: ToastState.info,
  warning: ToastState.warning,
  error: ToastState.error,
  custom: ToastState.custom,
  message: ToastState.message,
  promise: ToastState.promise,
  dismiss: ToastState.dismiss,
  loading: ToastState.loading
}, {
  getHistory,
  getToasts
});
__insertCSS("[data-sonner-toaster][dir=ltr],html[dir=ltr]{--toast-icon-margin-start:-3px;--toast-icon-margin-end:4px;--toast-svg-margin-start:-1px;--toast-svg-margin-end:0px;--toast-button-margin-start:auto;--toast-button-margin-end:0;--toast-close-button-start:0;--toast-close-button-end:unset;--toast-close-button-transform:translate(-35%, -35%)}[data-sonner-toaster][dir=rtl],html[dir=rtl]{--toast-icon-margin-start:4px;--toast-icon-margin-end:-3px;--toast-svg-margin-start:0px;--toast-svg-margin-end:-1px;--toast-button-margin-start:0;--toast-button-margin-end:auto;--toast-close-button-start:unset;--toast-close-button-end:0;--toast-close-button-transform:translate(35%, -35%)}[data-sonner-toaster]{position:fixed;width:var(--width);font-family:ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica Neue,Arial,Noto Sans,sans-serif,Apple Color Emoji,Segoe UI Emoji,Segoe UI Symbol,Noto Color Emoji;--gray1:hsl(0, 0%, 99%);--gray2:hsl(0, 0%, 97.3%);--gray3:hsl(0, 0%, 95.1%);--gray4:hsl(0, 0%, 93%);--gray5:hsl(0, 0%, 90.9%);--gray6:hsl(0, 0%, 88.7%);--gray7:hsl(0, 0%, 85.8%);--gray8:hsl(0, 0%, 78%);--gray9:hsl(0, 0%, 56.1%);--gray10:hsl(0, 0%, 52.3%);--gray11:hsl(0, 0%, 43.5%);--gray12:hsl(0, 0%, 9%);--border-radius:8px;box-sizing:border-box;padding:0;margin:0;list-style:none;outline:0;z-index:999999999;transition:transform .4s ease}@media (hover:none) and (pointer:coarse){[data-sonner-toaster][data-lifted=true]{transform:none}}[data-sonner-toaster][data-x-position=right]{right:var(--offset-right)}[data-sonner-toaster][data-x-position=left]{left:var(--offset-left)}[data-sonner-toaster][data-x-position=center]{left:50%;transform:translateX(-50%)}[data-sonner-toaster][data-y-position=top]{top:var(--offset-top)}[data-sonner-toaster][data-y-position=bottom]{bottom:var(--offset-bottom)}[data-sonner-toast]{--y:translateY(100%);--lift-amount:calc(var(--lift) * var(--gap));z-index:var(--z-index);position:absolute;opacity:0;transform:var(--y);touch-action:none;transition:transform .4s,opacity .4s,height .4s,box-shadow .2s;box-sizing:border-box;outline:0;overflow-wrap:anywhere}[data-sonner-toast][data-styled=true]{padding:16px;background:var(--normal-bg);border:1px solid var(--normal-border);color:var(--normal-text);border-radius:var(--border-radius);box-shadow:0 4px 12px rgba(0,0,0,.1);width:var(--width);font-size:13px;display:flex;align-items:center;gap:6px}[data-sonner-toast]:focus-visible{box-shadow:0 4px 12px rgba(0,0,0,.1),0 0 0 2px rgba(0,0,0,.2)}[data-sonner-toast][data-y-position=top]{top:0;--y:translateY(-100%);--lift:1;--lift-amount:calc(1 * var(--gap))}[data-sonner-toast][data-y-position=bottom]{bottom:0;--y:translateY(100%);--lift:-1;--lift-amount:calc(var(--lift) * var(--gap))}[data-sonner-toast][data-styled=true] [data-description]{font-weight:400;line-height:1.4;color:#3f3f3f}[data-rich-colors=true][data-sonner-toast][data-styled=true] [data-description]{color:inherit}[data-sonner-toaster][data-sonner-theme=dark] [data-description]{color:#e8e8e8}[data-sonner-toast][data-styled=true] [data-title]{font-weight:500;line-height:1.5;color:inherit}[data-sonner-toast][data-styled=true] [data-icon]{display:flex;height:16px;width:16px;position:relative;justify-content:flex-start;align-items:center;flex-shrink:0;margin-left:var(--toast-icon-margin-start);margin-right:var(--toast-icon-margin-end)}[data-sonner-toast][data-promise=true] [data-icon]>svg{opacity:0;transform:scale(.8);transform-origin:center;animation:sonner-fade-in .3s ease forwards}[data-sonner-toast][data-styled=true] [data-icon]>*{flex-shrink:0}[data-sonner-toast][data-styled=true] [data-icon] svg{margin-left:var(--toast-svg-margin-start);margin-right:var(--toast-svg-margin-end)}[data-sonner-toast][data-styled=true] [data-content]{display:flex;flex-direction:column;gap:2px}[data-sonner-toast][data-styled=true] [data-button]{border-radius:4px;padding-left:8px;padding-right:8px;height:24px;font-size:12px;color:var(--normal-bg);background:var(--normal-text);margin-left:var(--toast-button-margin-start);margin-right:var(--toast-button-margin-end);border:none;font-weight:500;cursor:pointer;outline:0;display:flex;align-items:center;flex-shrink:0;transition:opacity .4s,box-shadow .2s}[data-sonner-toast][data-styled=true] [data-button]:focus-visible{box-shadow:0 0 0 2px rgba(0,0,0,.4)}[data-sonner-toast][data-styled=true] [data-button]:first-of-type{margin-left:var(--toast-button-margin-start);margin-right:var(--toast-button-margin-end)}[data-sonner-toast][data-styled=true] [data-cancel]{color:var(--normal-text);background:rgba(0,0,0,.08)}[data-sonner-toaster][data-sonner-theme=dark] [data-sonner-toast][data-styled=true] [data-cancel]{background:rgba(255,255,255,.3)}[data-sonner-toast][data-styled=true] [data-close-button]{position:absolute;left:var(--toast-close-button-start);right:var(--toast-close-button-end);top:0;height:20px;width:20px;display:flex;justify-content:center;align-items:center;padding:0;color:var(--gray12);background:var(--normal-bg);border:1px solid var(--gray4);transform:var(--toast-close-button-transform);border-radius:50%;cursor:pointer;z-index:1;transition:opacity .1s,background .2s,border-color .2s}[data-sonner-toast][data-styled=true] [data-close-button]:focus-visible{box-shadow:0 4px 12px rgba(0,0,0,.1),0 0 0 2px rgba(0,0,0,.2)}[data-sonner-toast][data-styled=true] [data-disabled=true]{cursor:not-allowed}[data-sonner-toast][data-styled=true]:hover [data-close-button]:hover{background:var(--gray2);border-color:var(--gray5)}[data-sonner-toast][data-swiping=true]::before{content:'';position:absolute;left:-100%;right:-100%;height:100%;z-index:-1}[data-sonner-toast][data-y-position=top][data-swiping=true]::before{bottom:50%;transform:scaleY(3) translateY(50%)}[data-sonner-toast][data-y-position=bottom][data-swiping=true]::before{top:50%;transform:scaleY(3) translateY(-50%)}[data-sonner-toast][data-swiping=false][data-removed=true]::before{content:'';position:absolute;inset:0;transform:scaleY(2)}[data-sonner-toast][data-expanded=true]::after{content:'';position:absolute;left:0;height:calc(var(--gap) + 1px);bottom:100%;width:100%}[data-sonner-toast][data-mounted=true]{--y:translateY(0);opacity:1}[data-sonner-toast][data-expanded=false][data-front=false]{--scale:var(--toasts-before) * 0.05 + 1;--y:translateY(calc(var(--lift-amount) * var(--toasts-before))) scale(calc(-1 * var(--scale)));height:var(--front-toast-height)}[data-sonner-toast]>*{transition:opacity .4s}[data-sonner-toast][data-x-position=right]{right:0}[data-sonner-toast][data-x-position=left]{left:0}[data-sonner-toast][data-expanded=false][data-front=false][data-styled=true]>*{opacity:0}[data-sonner-toast][data-visible=false]{opacity:0;pointer-events:none}[data-sonner-toast][data-mounted=true][data-expanded=true]{--y:translateY(calc(var(--lift) * var(--offset)));height:var(--initial-height)}[data-sonner-toast][data-removed=true][data-front=true][data-swipe-out=false]{--y:translateY(calc(var(--lift) * -100%));opacity:0}[data-sonner-toast][data-removed=true][data-front=false][data-swipe-out=false][data-expanded=true]{--y:translateY(calc(var(--lift) * var(--offset) + var(--lift) * -100%));opacity:0}[data-sonner-toast][data-removed=true][data-front=false][data-swipe-out=false][data-expanded=false]{--y:translateY(40%);opacity:0;transition:transform .5s,opacity .2s}[data-sonner-toast][data-removed=true][data-front=false]::before{height:calc(var(--initial-height) + 20%)}[data-sonner-toast][data-swiping=true]{transform:var(--y) translateY(var(--swipe-amount-y,0)) translateX(var(--swipe-amount-x,0));transition:none}[data-sonner-toast][data-swiped=true]{user-select:none}[data-sonner-toast][data-swipe-out=true][data-y-position=bottom],[data-sonner-toast][data-swipe-out=true][data-y-position=top]{animation-duration:.2s;animation-timing-function:ease-out;animation-fill-mode:forwards}[data-sonner-toast][data-swipe-out=true][data-swipe-direction=left]{animation-name:swipe-out-left}[data-sonner-toast][data-swipe-out=true][data-swipe-direction=right]{animation-name:swipe-out-right}[data-sonner-toast][data-swipe-out=true][data-swipe-direction=up]{animation-name:swipe-out-up}[data-sonner-toast][data-swipe-out=true][data-swipe-direction=down]{animation-name:swipe-out-down}@keyframes swipe-out-left{from{transform:var(--y) translateX(var(--swipe-amount-x));opacity:1}to{transform:var(--y) translateX(calc(var(--swipe-amount-x) - 100%));opacity:0}}@keyframes swipe-out-right{from{transform:var(--y) translateX(var(--swipe-amount-x));opacity:1}to{transform:var(--y) translateX(calc(var(--swipe-amount-x) + 100%));opacity:0}}@keyframes swipe-out-up{from{transform:var(--y) translateY(var(--swipe-amount-y));opacity:1}to{transform:var(--y) translateY(calc(var(--swipe-amount-y) - 100%));opacity:0}}@keyframes swipe-out-down{from{transform:var(--y) translateY(var(--swipe-amount-y));opacity:1}to{transform:var(--y) translateY(calc(var(--swipe-amount-y) + 100%));opacity:0}}@media (max-width:600px){[data-sonner-toaster]{position:fixed;right:var(--mobile-offset-right);left:var(--mobile-offset-left);width:100%}[data-sonner-toaster][dir=rtl]{left:calc(var(--mobile-offset-left) * -1)}[data-sonner-toaster] [data-sonner-toast]{left:0;right:0;width:calc(100% - var(--mobile-offset-left) * 2)}[data-sonner-toaster][data-x-position=left]{left:var(--mobile-offset-left)}[data-sonner-toaster][data-y-position=bottom]{bottom:var(--mobile-offset-bottom)}[data-sonner-toaster][data-y-position=top]{top:var(--mobile-offset-top)}[data-sonner-toaster][data-x-position=center]{left:var(--mobile-offset-left);right:var(--mobile-offset-right);transform:none}}[data-sonner-toaster][data-sonner-theme=light]{--normal-bg:#fff;--normal-border:var(--gray4);--normal-text:var(--gray12);--success-bg:hsl(143, 85%, 96%);--success-border:hsl(145, 92%, 87%);--success-text:hsl(140, 100%, 27%);--info-bg:hsl(208, 100%, 97%);--info-border:hsl(221, 91%, 93%);--info-text:hsl(210, 92%, 45%);--warning-bg:hsl(49, 100%, 97%);--warning-border:hsl(49, 91%, 84%);--warning-text:hsl(31, 92%, 45%);--error-bg:hsl(359, 100%, 97%);--error-border:hsl(359, 100%, 94%);--error-text:hsl(360, 100%, 45%)}[data-sonner-toaster][data-sonner-theme=light] [data-sonner-toast][data-invert=true]{--normal-bg:#000;--normal-border:hsl(0, 0%, 20%);--normal-text:var(--gray1)}[data-sonner-toaster][data-sonner-theme=dark] [data-sonner-toast][data-invert=true]{--normal-bg:#fff;--normal-border:var(--gray3);--normal-text:var(--gray12)}[data-sonner-toaster][data-sonner-theme=dark]{--normal-bg:#000;--normal-bg-hover:hsl(0, 0%, 12%);--normal-border:hsl(0, 0%, 20%);--normal-border-hover:hsl(0, 0%, 25%);--normal-text:var(--gray1);--success-bg:hsl(150, 100%, 6%);--success-border:hsl(147, 100%, 12%);--success-text:hsl(150, 86%, 65%);--info-bg:hsl(215, 100%, 6%);--info-border:hsl(223, 43%, 17%);--info-text:hsl(216, 87%, 65%);--warning-bg:hsl(64, 100%, 6%);--warning-border:hsl(60, 100%, 9%);--warning-text:hsl(46, 87%, 65%);--error-bg:hsl(358, 76%, 10%);--error-border:hsl(357, 89%, 16%);--error-text:hsl(358, 100%, 81%)}[data-sonner-toaster][data-sonner-theme=dark] [data-sonner-toast] [data-close-button]{background:var(--normal-bg);border-color:var(--normal-border);color:var(--normal-text)}[data-sonner-toaster][data-sonner-theme=dark] [data-sonner-toast] [data-close-button]:hover{background:var(--normal-bg-hover);border-color:var(--normal-border-hover)}[data-rich-colors=true][data-sonner-toast][data-type=success]{background:var(--success-bg);border-color:var(--success-border);color:var(--success-text)}[data-rich-colors=true][data-sonner-toast][data-type=success] [data-close-button]{background:var(--success-bg);border-color:var(--success-border);color:var(--success-text)}[data-rich-colors=true][data-sonner-toast][data-type=info]{background:var(--info-bg);border-color:var(--info-border);color:var(--info-text)}[data-rich-colors=true][data-sonner-toast][data-type=info] [data-close-button]{background:var(--info-bg);border-color:var(--info-border);color:var(--info-text)}[data-rich-colors=true][data-sonner-toast][data-type=warning]{background:var(--warning-bg);border-color:var(--warning-border);color:var(--warning-text)}[data-rich-colors=true][data-sonner-toast][data-type=warning] [data-close-button]{background:var(--warning-bg);border-color:var(--warning-border);color:var(--warning-text)}[data-rich-colors=true][data-sonner-toast][data-type=error]{background:var(--error-bg);border-color:var(--error-border);color:var(--error-text)}[data-rich-colors=true][data-sonner-toast][data-type=error] [data-close-button]{background:var(--error-bg);border-color:var(--error-border);color:var(--error-text)}.sonner-loading-wrapper{--size:16px;height:var(--size);width:var(--size);position:absolute;inset:0;z-index:10}.sonner-loading-wrapper[data-visible=false]{transform-origin:center;animation:sonner-fade-out .2s ease forwards}.sonner-spinner{position:relative;top:50%;left:50%;height:var(--size);width:var(--size)}.sonner-loading-bar{animation:sonner-spin 1.2s linear infinite;background:var(--gray11);border-radius:6px;height:8%;left:-10%;position:absolute;top:-3.9%;width:24%}.sonner-loading-bar:first-child{animation-delay:-1.2s;transform:rotate(.0001deg) translate(146%)}.sonner-loading-bar:nth-child(2){animation-delay:-1.1s;transform:rotate(30deg) translate(146%)}.sonner-loading-bar:nth-child(3){animation-delay:-1s;transform:rotate(60deg) translate(146%)}.sonner-loading-bar:nth-child(4){animation-delay:-.9s;transform:rotate(90deg) translate(146%)}.sonner-loading-bar:nth-child(5){animation-delay:-.8s;transform:rotate(120deg) translate(146%)}.sonner-loading-bar:nth-child(6){animation-delay:-.7s;transform:rotate(150deg) translate(146%)}.sonner-loading-bar:nth-child(7){animation-delay:-.6s;transform:rotate(180deg) translate(146%)}.sonner-loading-bar:nth-child(8){animation-delay:-.5s;transform:rotate(210deg) translate(146%)}.sonner-loading-bar:nth-child(9){animation-delay:-.4s;transform:rotate(240deg) translate(146%)}.sonner-loading-bar:nth-child(10){animation-delay:-.3s;transform:rotate(270deg) translate(146%)}.sonner-loading-bar:nth-child(11){animation-delay:-.2s;transform:rotate(300deg) translate(146%)}.sonner-loading-bar:nth-child(12){animation-delay:-.1s;transform:rotate(330deg) translate(146%)}@keyframes sonner-fade-in{0%{opacity:0;transform:scale(.8)}100%{opacity:1;transform:scale(1)}}@keyframes sonner-fade-out{0%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(.8)}}@keyframes sonner-spin{0%{opacity:1}100%{opacity:.15}}@media (prefers-reduced-motion){.sonner-loading-bar,[data-sonner-toast],[data-sonner-toast]>*{transition:none!important;animation:none!important}}.sonner-loader{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);transform-origin:center;transition:opacity .2s,transform .2s}.sonner-loader[data-visible=false]{opacity:0;transform:scale(.8) translate(-50%,-50%)}");
function isAction(action) {
  return action.label !== void 0;
}
const VISIBLE_TOASTS_AMOUNT = 3;
const VIEWPORT_OFFSET = "24px";
const MOBILE_VIEWPORT_OFFSET = "16px";
const TOAST_LIFETIME = 4e3;
const TOAST_WIDTH = 356;
const GAP = 14;
const SWIPE_THRESHOLD = 45;
const TIME_BEFORE_UNMOUNT = 200;
function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}
function getDefaultSwipeDirections(position) {
  const [y, x] = position.split("-");
  const directions = [];
  if (y) {
    directions.push(y);
  }
  if (x) {
    directions.push(x);
  }
  return directions;
}
const Toast = (props) => {
  var _toast_classNames, _toast_classNames1, _toast_classNames2, _toast_classNames3, _toast_classNames4, _toast_classNames5, _toast_classNames6, _toast_classNames7, _toast_classNames8;
  const { invert: ToasterInvert, toast: toast2, unstyled, interacting, setHeights, visibleToasts, heights, index, toasts, expanded, removeToast, defaultRichColors, closeButton: closeButtonFromToaster, style, cancelButtonStyle, actionButtonStyle, className = "", descriptionClassName = "", duration: durationFromToaster, position, gap, expandByDefault, classNames, icons, closeButtonAriaLabel = "Close toast" } = props;
  const [swipeDirection, setSwipeDirection] = React.useState(null);
  const [swipeOutDirection, setSwipeOutDirection] = React.useState(null);
  const [mounted, setMounted] = React.useState(false);
  const [removed, setRemoved] = React.useState(false);
  const [swiping, setSwiping] = React.useState(false);
  const [swipeOut, setSwipeOut] = React.useState(false);
  const [isSwiped, setIsSwiped] = React.useState(false);
  const [offsetBeforeRemove, setOffsetBeforeRemove] = React.useState(0);
  const [initialHeight, setInitialHeight] = React.useState(0);
  const remainingTime = React.useRef(toast2.duration || durationFromToaster || TOAST_LIFETIME);
  const dragStartTime = React.useRef(null);
  const toastRef = React.useRef(null);
  const isFront = index === 0;
  const isVisible = index + 1 <= visibleToasts;
  const toastType = toast2.type;
  const dismissible = toast2.dismissible !== false;
  const toastClassname = toast2.className || "";
  const toastDescriptionClassname = toast2.descriptionClassName || "";
  const heightIndex = React.useMemo(() => heights.findIndex((height) => height.toastId === toast2.id) || 0, [
    heights,
    toast2.id
  ]);
  const closeButton = React.useMemo(() => {
    var _toast_closeButton;
    return (_toast_closeButton = toast2.closeButton) != null ? _toast_closeButton : closeButtonFromToaster;
  }, [
    toast2.closeButton,
    closeButtonFromToaster
  ]);
  const duration = React.useMemo(() => toast2.duration || durationFromToaster || TOAST_LIFETIME, [
    toast2.duration,
    durationFromToaster
  ]);
  const closeTimerStartTimeRef = React.useRef(0);
  const offset = React.useRef(0);
  const lastCloseTimerStartTimeRef = React.useRef(0);
  const pointerStartRef = React.useRef(null);
  const [y, x] = position.split("-");
  const toastsHeightBefore = React.useMemo(() => {
    return heights.reduce((prev, curr, reducerIndex) => {
      if (reducerIndex >= heightIndex) {
        return prev;
      }
      return prev + curr.height;
    }, 0);
  }, [
    heights,
    heightIndex
  ]);
  const isDocumentHidden = useIsDocumentHidden();
  const invert = toast2.invert || ToasterInvert;
  const disabled = toastType === "loading";
  offset.current = React.useMemo(() => heightIndex * gap + toastsHeightBefore, [
    heightIndex,
    toastsHeightBefore
  ]);
  React.useEffect(() => {
    remainingTime.current = duration;
  }, [
    duration
  ]);
  React.useEffect(() => {
    setMounted(true);
  }, []);
  React.useEffect(() => {
    const toastNode = toastRef.current;
    if (toastNode) {
      const height = toastNode.getBoundingClientRect().height;
      setInitialHeight(height);
      setHeights((h) => [
        {
          toastId: toast2.id,
          height,
          position: toast2.position
        },
        ...h
      ]);
      return () => setHeights((h) => h.filter((height2) => height2.toastId !== toast2.id));
    }
  }, [
    setHeights,
    toast2.id
  ]);
  React.useLayoutEffect(() => {
    if (!mounted) return;
    const toastNode = toastRef.current;
    const originalHeight = toastNode.style.height;
    toastNode.style.height = "auto";
    const newHeight = toastNode.getBoundingClientRect().height;
    toastNode.style.height = originalHeight;
    setInitialHeight(newHeight);
    setHeights((heights2) => {
      const alreadyExists = heights2.find((height) => height.toastId === toast2.id);
      if (!alreadyExists) {
        return [
          {
            toastId: toast2.id,
            height: newHeight,
            position: toast2.position
          },
          ...heights2
        ];
      } else {
        return heights2.map((height) => height.toastId === toast2.id ? {
          ...height,
          height: newHeight
        } : height);
      }
    });
  }, [
    mounted,
    toast2.title,
    toast2.description,
    setHeights,
    toast2.id,
    toast2.jsx,
    toast2.action,
    toast2.cancel
  ]);
  const deleteToast = React.useCallback(() => {
    setRemoved(true);
    setOffsetBeforeRemove(offset.current);
    setHeights((h) => h.filter((height) => height.toastId !== toast2.id));
    setTimeout(() => {
      removeToast(toast2);
    }, TIME_BEFORE_UNMOUNT);
  }, [
    toast2,
    removeToast,
    setHeights,
    offset
  ]);
  React.useEffect(() => {
    if (toast2.promise && toastType === "loading" || toast2.duration === Infinity || toast2.type === "loading") return;
    let timeoutId;
    const pauseTimer = () => {
      if (lastCloseTimerStartTimeRef.current < closeTimerStartTimeRef.current) {
        const elapsedTime = (/* @__PURE__ */ new Date()).getTime() - closeTimerStartTimeRef.current;
        remainingTime.current = remainingTime.current - elapsedTime;
      }
      lastCloseTimerStartTimeRef.current = (/* @__PURE__ */ new Date()).getTime();
    };
    const startTimer = () => {
      if (remainingTime.current === Infinity) return;
      closeTimerStartTimeRef.current = (/* @__PURE__ */ new Date()).getTime();
      timeoutId = setTimeout(() => {
        toast2.onAutoClose == null ? void 0 : toast2.onAutoClose.call(toast2, toast2);
        deleteToast();
      }, remainingTime.current);
    };
    if (expanded || interacting || isDocumentHidden) {
      pauseTimer();
    } else {
      startTimer();
    }
    return () => clearTimeout(timeoutId);
  }, [
    expanded,
    interacting,
    toast2,
    toastType,
    isDocumentHidden,
    deleteToast
  ]);
  React.useEffect(() => {
    if (toast2.delete) {
      deleteToast();
      toast2.onDismiss == null ? void 0 : toast2.onDismiss.call(toast2, toast2);
    }
  }, [
    deleteToast,
    toast2.delete
  ]);
  function getLoadingIcon() {
    var _toast_classNames9;
    if (icons == null ? void 0 : icons.loading) {
      var _toast_classNames12;
      return /* @__PURE__ */ React.createElement("div", {
        className: cn(classNames == null ? void 0 : classNames.loader, toast2 == null ? void 0 : (_toast_classNames12 = toast2.classNames) == null ? void 0 : _toast_classNames12.loader, "sonner-loader"),
        "data-visible": toastType === "loading"
      }, icons.loading);
    }
    return /* @__PURE__ */ React.createElement(Loader, {
      className: cn(classNames == null ? void 0 : classNames.loader, toast2 == null ? void 0 : (_toast_classNames9 = toast2.classNames) == null ? void 0 : _toast_classNames9.loader),
      visible: toastType === "loading"
    });
  }
  const icon = toast2.icon || (icons == null ? void 0 : icons[toastType]) || getAsset(toastType);
  var _toast_richColors, _icons_close;
  return /* @__PURE__ */ React.createElement("li", {
    tabIndex: 0,
    ref: toastRef,
    className: cn(className, toastClassname, classNames == null ? void 0 : classNames.toast, toast2 == null ? void 0 : (_toast_classNames = toast2.classNames) == null ? void 0 : _toast_classNames.toast, classNames == null ? void 0 : classNames.default, classNames == null ? void 0 : classNames[toastType], toast2 == null ? void 0 : (_toast_classNames1 = toast2.classNames) == null ? void 0 : _toast_classNames1[toastType]),
    "data-sonner-toast": "",
    "data-rich-colors": (_toast_richColors = toast2.richColors) != null ? _toast_richColors : defaultRichColors,
    "data-styled": !Boolean(toast2.jsx || toast2.unstyled || unstyled),
    "data-mounted": mounted,
    "data-promise": Boolean(toast2.promise),
    "data-swiped": isSwiped,
    "data-removed": removed,
    "data-visible": isVisible,
    "data-y-position": y,
    "data-x-position": x,
    "data-index": index,
    "data-front": isFront,
    "data-swiping": swiping,
    "data-dismissible": dismissible,
    "data-type": toastType,
    "data-invert": invert,
    "data-swipe-out": swipeOut,
    "data-swipe-direction": swipeOutDirection,
    "data-expanded": Boolean(expanded || expandByDefault && mounted),
    "data-testid": toast2.testId,
    style: {
      "--index": index,
      "--toasts-before": index,
      "--z-index": toasts.length - index,
      "--offset": `${removed ? offsetBeforeRemove : offset.current}px`,
      "--initial-height": expandByDefault ? "auto" : `${initialHeight}px`,
      ...style,
      ...toast2.style
    },
    onDragEnd: () => {
      setSwiping(false);
      setSwipeDirection(null);
      pointerStartRef.current = null;
    },
    onPointerDown: (event) => {
      if (event.button === 2) return;
      if (disabled || !dismissible) return;
      dragStartTime.current = /* @__PURE__ */ new Date();
      setOffsetBeforeRemove(offset.current);
      event.target.setPointerCapture(event.pointerId);
      if (event.target.tagName === "BUTTON") return;
      setSwiping(true);
      pointerStartRef.current = {
        x: event.clientX,
        y: event.clientY
      };
    },
    onPointerUp: () => {
      var _toastRef_current, _toastRef_current1, _dragStartTime_current;
      if (swipeOut || !dismissible) return;
      pointerStartRef.current = null;
      const swipeAmountX = Number(((_toastRef_current = toastRef.current) == null ? void 0 : _toastRef_current.style.getPropertyValue("--swipe-amount-x").replace("px", "")) || 0);
      const swipeAmountY = Number(((_toastRef_current1 = toastRef.current) == null ? void 0 : _toastRef_current1.style.getPropertyValue("--swipe-amount-y").replace("px", "")) || 0);
      const timeTaken = (/* @__PURE__ */ new Date()).getTime() - ((_dragStartTime_current = dragStartTime.current) == null ? void 0 : _dragStartTime_current.getTime());
      const swipeAmount = swipeDirection === "x" ? swipeAmountX : swipeAmountY;
      const velocity = Math.abs(swipeAmount) / timeTaken;
      if (Math.abs(swipeAmount) >= SWIPE_THRESHOLD || velocity > 0.11) {
        setOffsetBeforeRemove(offset.current);
        toast2.onDismiss == null ? void 0 : toast2.onDismiss.call(toast2, toast2);
        if (swipeDirection === "x") {
          setSwipeOutDirection(swipeAmountX > 0 ? "right" : "left");
        } else {
          setSwipeOutDirection(swipeAmountY > 0 ? "down" : "up");
        }
        deleteToast();
        setSwipeOut(true);
        return;
      } else {
        var _toastRef_current2, _toastRef_current3;
        (_toastRef_current2 = toastRef.current) == null ? void 0 : _toastRef_current2.style.setProperty("--swipe-amount-x", `0px`);
        (_toastRef_current3 = toastRef.current) == null ? void 0 : _toastRef_current3.style.setProperty("--swipe-amount-y", `0px`);
      }
      setIsSwiped(false);
      setSwiping(false);
      setSwipeDirection(null);
    },
    onPointerMove: (event) => {
      var _window_getSelection, _toastRef_current, _toastRef_current1;
      if (!pointerStartRef.current || !dismissible) return;
      const isHighlighted = ((_window_getSelection = window.getSelection()) == null ? void 0 : _window_getSelection.toString().length) > 0;
      if (isHighlighted) return;
      const yDelta = event.clientY - pointerStartRef.current.y;
      const xDelta = event.clientX - pointerStartRef.current.x;
      var _props_swipeDirections;
      const swipeDirections = (_props_swipeDirections = props.swipeDirections) != null ? _props_swipeDirections : getDefaultSwipeDirections(position);
      if (!swipeDirection && (Math.abs(xDelta) > 1 || Math.abs(yDelta) > 1)) {
        setSwipeDirection(Math.abs(xDelta) > Math.abs(yDelta) ? "x" : "y");
      }
      let swipeAmount = {
        x: 0,
        y: 0
      };
      const getDampening = (delta) => {
        const factor = Math.abs(delta) / 20;
        return 1 / (1.5 + factor);
      };
      if (swipeDirection === "y") {
        if (swipeDirections.includes("top") || swipeDirections.includes("bottom")) {
          if (swipeDirections.includes("top") && yDelta < 0 || swipeDirections.includes("bottom") && yDelta > 0) {
            swipeAmount.y = yDelta;
          } else {
            const dampenedDelta = yDelta * getDampening(yDelta);
            swipeAmount.y = Math.abs(dampenedDelta) < Math.abs(yDelta) ? dampenedDelta : yDelta;
          }
        }
      } else if (swipeDirection === "x") {
        if (swipeDirections.includes("left") || swipeDirections.includes("right")) {
          if (swipeDirections.includes("left") && xDelta < 0 || swipeDirections.includes("right") && xDelta > 0) {
            swipeAmount.x = xDelta;
          } else {
            const dampenedDelta = xDelta * getDampening(xDelta);
            swipeAmount.x = Math.abs(dampenedDelta) < Math.abs(xDelta) ? dampenedDelta : xDelta;
          }
        }
      }
      if (Math.abs(swipeAmount.x) > 0 || Math.abs(swipeAmount.y) > 0) {
        setIsSwiped(true);
      }
      (_toastRef_current = toastRef.current) == null ? void 0 : _toastRef_current.style.setProperty("--swipe-amount-x", `${swipeAmount.x}px`);
      (_toastRef_current1 = toastRef.current) == null ? void 0 : _toastRef_current1.style.setProperty("--swipe-amount-y", `${swipeAmount.y}px`);
    }
  }, closeButton && !toast2.jsx && toastType !== "loading" ? /* @__PURE__ */ React.createElement("button", {
    "aria-label": closeButtonAriaLabel,
    "data-disabled": disabled,
    "data-close-button": true,
    onClick: disabled || !dismissible ? () => {
    } : () => {
      deleteToast();
      toast2.onDismiss == null ? void 0 : toast2.onDismiss.call(toast2, toast2);
    },
    className: cn(classNames == null ? void 0 : classNames.closeButton, toast2 == null ? void 0 : (_toast_classNames2 = toast2.classNames) == null ? void 0 : _toast_classNames2.closeButton)
  }, (_icons_close = icons == null ? void 0 : icons.close) != null ? _icons_close : CloseIcon) : null, (toastType || toast2.icon || toast2.promise) && toast2.icon !== null && ((icons == null ? void 0 : icons[toastType]) !== null || toast2.icon) ? /* @__PURE__ */ React.createElement("div", {
    "data-icon": "",
    className: cn(classNames == null ? void 0 : classNames.icon, toast2 == null ? void 0 : (_toast_classNames3 = toast2.classNames) == null ? void 0 : _toast_classNames3.icon)
  }, toast2.promise || toast2.type === "loading" && !toast2.icon ? toast2.icon || getLoadingIcon() : null, toast2.type !== "loading" ? icon : null) : null, /* @__PURE__ */ React.createElement("div", {
    "data-content": "",
    className: cn(classNames == null ? void 0 : classNames.content, toast2 == null ? void 0 : (_toast_classNames4 = toast2.classNames) == null ? void 0 : _toast_classNames4.content)
  }, /* @__PURE__ */ React.createElement("div", {
    "data-title": "",
    className: cn(classNames == null ? void 0 : classNames.title, toast2 == null ? void 0 : (_toast_classNames5 = toast2.classNames) == null ? void 0 : _toast_classNames5.title)
  }, toast2.jsx ? toast2.jsx : typeof toast2.title === "function" ? toast2.title() : toast2.title), toast2.description ? /* @__PURE__ */ React.createElement("div", {
    "data-description": "",
    className: cn(descriptionClassName, toastDescriptionClassname, classNames == null ? void 0 : classNames.description, toast2 == null ? void 0 : (_toast_classNames6 = toast2.classNames) == null ? void 0 : _toast_classNames6.description)
  }, typeof toast2.description === "function" ? toast2.description() : toast2.description) : null), /* @__PURE__ */ React.isValidElement(toast2.cancel) ? toast2.cancel : toast2.cancel && isAction(toast2.cancel) ? /* @__PURE__ */ React.createElement("button", {
    "data-button": true,
    "data-cancel": true,
    style: toast2.cancelButtonStyle || cancelButtonStyle,
    onClick: (event) => {
      if (!isAction(toast2.cancel)) return;
      if (!dismissible) return;
      toast2.cancel.onClick == null ? void 0 : toast2.cancel.onClick.call(toast2.cancel, event);
      deleteToast();
    },
    className: cn(classNames == null ? void 0 : classNames.cancelButton, toast2 == null ? void 0 : (_toast_classNames7 = toast2.classNames) == null ? void 0 : _toast_classNames7.cancelButton)
  }, toast2.cancel.label) : null, /* @__PURE__ */ React.isValidElement(toast2.action) ? toast2.action : toast2.action && isAction(toast2.action) ? /* @__PURE__ */ React.createElement("button", {
    "data-button": true,
    "data-action": true,
    style: toast2.actionButtonStyle || actionButtonStyle,
    onClick: (event) => {
      if (!isAction(toast2.action)) return;
      toast2.action.onClick == null ? void 0 : toast2.action.onClick.call(toast2.action, event);
      if (event.defaultPrevented) return;
      deleteToast();
    },
    className: cn(classNames == null ? void 0 : classNames.actionButton, toast2 == null ? void 0 : (_toast_classNames8 = toast2.classNames) == null ? void 0 : _toast_classNames8.actionButton)
  }, toast2.action.label) : null);
};
function getDocumentDirection() {
  if (typeof window === "undefined") return "ltr";
  if (typeof document === "undefined") return "ltr";
  const dirAttribute = document.documentElement.getAttribute("dir");
  if (dirAttribute === "auto" || !dirAttribute) {
    return window.getComputedStyle(document.documentElement).direction;
  }
  return dirAttribute;
}
function assignOffset(defaultOffset, mobileOffset) {
  const styles = {};
  [
    defaultOffset,
    mobileOffset
  ].forEach((offset, index) => {
    const isMobile = index === 1;
    const prefix = isMobile ? "--mobile-offset" : "--offset";
    const defaultValue = isMobile ? MOBILE_VIEWPORT_OFFSET : VIEWPORT_OFFSET;
    function assignAll(offset2) {
      [
        "top",
        "right",
        "bottom",
        "left"
      ].forEach((key) => {
        styles[`${prefix}-${key}`] = typeof offset2 === "number" ? `${offset2}px` : offset2;
      });
    }
    if (typeof offset === "number" || typeof offset === "string") {
      assignAll(offset);
    } else if (typeof offset === "object") {
      [
        "top",
        "right",
        "bottom",
        "left"
      ].forEach((key) => {
        if (offset[key] === void 0) {
          styles[`${prefix}-${key}`] = defaultValue;
        } else {
          styles[`${prefix}-${key}`] = typeof offset[key] === "number" ? `${offset[key]}px` : offset[key];
        }
      });
    } else {
      assignAll(defaultValue);
    }
  });
  return styles;
}
const Toaster = /* @__PURE__ */ React.forwardRef(function Toaster2(props, ref) {
  const { id, invert, position = "bottom-right", hotkey = [
    "altKey",
    "KeyT"
  ], expand, closeButton, className, offset, mobileOffset, theme = "light", richColors, duration, style, visibleToasts = VISIBLE_TOASTS_AMOUNT, toastOptions, dir = getDocumentDirection(), gap = GAP, icons, containerAriaLabel = "Notifications" } = props;
  const [toasts, setToasts] = React.useState([]);
  const filteredToasts = React.useMemo(() => {
    if (id) {
      return toasts.filter((toast2) => toast2.toasterId === id);
    }
    return toasts.filter((toast2) => !toast2.toasterId);
  }, [
    toasts,
    id
  ]);
  const possiblePositions = React.useMemo(() => {
    return Array.from(new Set([
      position
    ].concat(filteredToasts.filter((toast2) => toast2.position).map((toast2) => toast2.position))));
  }, [
    filteredToasts,
    position
  ]);
  const [heights, setHeights] = React.useState([]);
  const [expanded, setExpanded] = React.useState(false);
  const [interacting, setInteracting] = React.useState(false);
  const [actualTheme, setActualTheme] = React.useState(theme !== "system" ? theme : typeof window !== "undefined" ? window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light" : "light");
  const listRef = React.useRef(null);
  const hotkeyLabel = hotkey.join("+").replace(/Key/g, "").replace(/Digit/g, "");
  const lastFocusedElementRef = React.useRef(null);
  const isFocusWithinRef = React.useRef(false);
  const removeToast = React.useCallback((toastToRemove) => {
    setToasts((toasts2) => {
      var _toasts_find;
      if (!((_toasts_find = toasts2.find((toast2) => toast2.id === toastToRemove.id)) == null ? void 0 : _toasts_find.delete)) {
        ToastState.dismiss(toastToRemove.id);
      }
      return toasts2.filter(({ id: id2 }) => id2 !== toastToRemove.id);
    });
  }, []);
  React.useEffect(() => {
    return ToastState.subscribe((toast2) => {
      if (toast2.dismiss) {
        requestAnimationFrame(() => {
          setToasts((toasts2) => toasts2.map((t) => t.id === toast2.id ? {
            ...t,
            delete: true
          } : t));
        });
        return;
      }
      setTimeout(() => {
        ReactDOM.flushSync(() => {
          setToasts((toasts2) => {
            const indexOfExistingToast = toasts2.findIndex((t) => t.id === toast2.id);
            if (indexOfExistingToast !== -1) {
              return [
                ...toasts2.slice(0, indexOfExistingToast),
                {
                  ...toasts2[indexOfExistingToast],
                  ...toast2
                },
                ...toasts2.slice(indexOfExistingToast + 1)
              ];
            }
            return [
              toast2,
              ...toasts2
            ];
          });
        });
      });
    });
  }, [
    toasts
  ]);
  React.useEffect(() => {
    if (theme !== "system") {
      setActualTheme(theme);
      return;
    }
    if (theme === "system") {
      if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
        setActualTheme("dark");
      } else {
        setActualTheme("light");
      }
    }
    if (typeof window === "undefined") return;
    const darkMediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    try {
      darkMediaQuery.addEventListener("change", ({ matches }) => {
        if (matches) {
          setActualTheme("dark");
        } else {
          setActualTheme("light");
        }
      });
    } catch (error) {
      darkMediaQuery.addListener(({ matches }) => {
        try {
          if (matches) {
            setActualTheme("dark");
          } else {
            setActualTheme("light");
          }
        } catch (e) {
          console.error(e);
        }
      });
    }
  }, [
    theme
  ]);
  React.useEffect(() => {
    if (toasts.length <= 1) {
      setExpanded(false);
    }
  }, [
    toasts
  ]);
  React.useEffect(() => {
    const handleKeyDown = (event) => {
      var _listRef_current;
      const isHotkeyPressed = hotkey.every((key) => event[key] || event.code === key);
      if (isHotkeyPressed) {
        var _listRef_current1;
        setExpanded(true);
        (_listRef_current1 = listRef.current) == null ? void 0 : _listRef_current1.focus();
      }
      if (event.code === "Escape" && (document.activeElement === listRef.current || ((_listRef_current = listRef.current) == null ? void 0 : _listRef_current.contains(document.activeElement)))) {
        setExpanded(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [
    hotkey
  ]);
  React.useEffect(() => {
    if (listRef.current) {
      return () => {
        if (lastFocusedElementRef.current) {
          lastFocusedElementRef.current.focus({
            preventScroll: true
          });
          lastFocusedElementRef.current = null;
          isFocusWithinRef.current = false;
        }
      };
    }
  }, [
    listRef.current
  ]);
  return (
    // Remove item from normal navigation flow, only available via hotkey
    /* @__PURE__ */ React.createElement("section", {
      ref,
      "aria-label": `${containerAriaLabel} ${hotkeyLabel}`,
      tabIndex: -1,
      "aria-live": "polite",
      "aria-relevant": "additions text",
      "aria-atomic": "false",
      suppressHydrationWarning: true
    }, possiblePositions.map((position2, index) => {
      var _heights_;
      const [y, x] = position2.split("-");
      if (!filteredToasts.length) return null;
      return /* @__PURE__ */ React.createElement("ol", {
        key: position2,
        dir: dir === "auto" ? getDocumentDirection() : dir,
        tabIndex: -1,
        ref: listRef,
        className,
        "data-sonner-toaster": true,
        "data-sonner-theme": actualTheme,
        "data-y-position": y,
        "data-x-position": x,
        style: {
          "--front-toast-height": `${((_heights_ = heights[0]) == null ? void 0 : _heights_.height) || 0}px`,
          "--width": `${TOAST_WIDTH}px`,
          "--gap": `${gap}px`,
          ...style,
          ...assignOffset(offset, mobileOffset)
        },
        onBlur: (event) => {
          if (isFocusWithinRef.current && !event.currentTarget.contains(event.relatedTarget)) {
            isFocusWithinRef.current = false;
            if (lastFocusedElementRef.current) {
              lastFocusedElementRef.current.focus({
                preventScroll: true
              });
              lastFocusedElementRef.current = null;
            }
          }
        },
        onFocus: (event) => {
          const isNotDismissible = event.target instanceof HTMLElement && event.target.dataset.dismissible === "false";
          if (isNotDismissible) return;
          if (!isFocusWithinRef.current) {
            isFocusWithinRef.current = true;
            lastFocusedElementRef.current = event.relatedTarget;
          }
        },
        onMouseEnter: () => setExpanded(true),
        onMouseMove: () => setExpanded(true),
        onMouseLeave: () => {
          if (!interacting) {
            setExpanded(false);
          }
        },
        onDragEnd: () => setExpanded(false),
        onPointerDown: (event) => {
          const isNotDismissible = event.target instanceof HTMLElement && event.target.dataset.dismissible === "false";
          if (isNotDismissible) return;
          setInteracting(true);
        },
        onPointerUp: () => setInteracting(false)
      }, filteredToasts.filter((toast2) => !toast2.position && index === 0 || toast2.position === position2).map((toast2, index2) => {
        var _toastOptions_duration, _toastOptions_closeButton;
        return /* @__PURE__ */ React.createElement(Toast, {
          key: toast2.id,
          icons,
          index: index2,
          toast: toast2,
          defaultRichColors: richColors,
          duration: (_toastOptions_duration = toastOptions == null ? void 0 : toastOptions.duration) != null ? _toastOptions_duration : duration,
          className: toastOptions == null ? void 0 : toastOptions.className,
          descriptionClassName: toastOptions == null ? void 0 : toastOptions.descriptionClassName,
          invert,
          visibleToasts,
          closeButton: (_toastOptions_closeButton = toastOptions == null ? void 0 : toastOptions.closeButton) != null ? _toastOptions_closeButton : closeButton,
          interacting,
          position: position2,
          style: toastOptions == null ? void 0 : toastOptions.style,
          unstyled: toastOptions == null ? void 0 : toastOptions.unstyled,
          classNames: toastOptions == null ? void 0 : toastOptions.classNames,
          cancelButtonStyle: toastOptions == null ? void 0 : toastOptions.cancelButtonStyle,
          actionButtonStyle: toastOptions == null ? void 0 : toastOptions.actionButtonStyle,
          closeButtonAriaLabel: toastOptions == null ? void 0 : toastOptions.closeButtonAriaLabel,
          removeToast,
          toasts: filteredToasts.filter((t) => t.position == toast2.position),
          heights: heights.filter((h) => h.position == toast2.position),
          setHeights,
          expandByDefault: expand,
          gap,
          expanded,
          swipeDirections: props.swipeDirections
        });
      }));
    }))
  );
});
function jkdToast({ type, message, title }) {
  const heading = title ?? message;
  const description = title ? message : void 0;
  toast[type](heading, description ? { description } : void 0);
}
function useCompanionInstall() {
  var _a2, _b2;
  const state = (_b2 = (_a2 = window.__JKD_TOOLKIT__) == null ? void 0 : _a2.companion) == null ? void 0 : _b2.state;
  const [busy, setBusy] = reactExports.useState(false);
  const pro = proName();
  const installing = state === "missing";
  const canAct = state === "missing" || state === "installed";
  const Icon = installing ? Download : PackagePlus;
  const label = installing ? sprintf(
    /* translators: %s: Pro plugin name */
    __("Install %s", "jkd-toolkit"),
    pro
  ) : sprintf(
    /* translators: %s: Pro plugin name */
    __("Activate %s", "jkd-toolkit"),
    pro
  );
  const run = async () => {
    if (!canAct) {
      return;
    }
    setBusy(true);
    try {
      const endpoint = installing ? "companion/install" : "companion/activate";
      const res = await apiFetch(endpoint, { method: "POST" });
      if (!res.success) {
        throw new Error(res.message || "failed");
      }
      jkdToast({
        type: "success",
        message: installing ? sprintf(
          /* translators: %s: Pro plugin name */
          __("%s installed and activated.", "jkd-toolkit"),
          pro
        ) : sprintf(
          /* translators: %s: Pro plugin name */
          __("%s activated.", "jkd-toolkit"),
          pro
        )
      });
      setTimeout(() => window.location.reload(), 600);
    } catch {
      jkdToast({
        type: "error",
        message: __("Installation failed. Please contact support.", "jkd-toolkit")
      });
      setBusy(false);
    }
  };
  return { state, installing, canAct, busy, label, Icon, run };
}
function CompanionLockedScreen() {
  const { installing, busy, label, Icon, run } = useCompanionInstall();
  const pro = proName();
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    GateShell,
    {
      icon: Icon,
      tone: "primary",
      title: sprintf(
        /* translators: %s: Pro plugin name */
        __("%s required", "jkd-toolkit"),
        pro
      ),
      description: installing ? sprintf(
        /* translators: %s: Pro plugin name */
        __("Install %s to unlock this feature and the rest of the Pro toolkit.", "jkd-toolkit"),
        pro
      ) : sprintf(
        /* translators: %s: Pro plugin name */
        __("%s is installed but not active. Activate it now to unlock this Pro feature.", "jkd-toolkit"),
        pro
      ),
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { onClick: run, disabled: busy, size: "md", children: [
        busy ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin", "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { className: "size-4", "aria-hidden": true }),
        label
      ] })
    }
  );
}
function InstallLiteScreen({ label } = {}) {
  var _a2;
  const liteUrl = ((_a2 = window.__JKD_TOOLKIT__) == null ? void 0 : _a2.lite_install_url) || "";
  const Cta = getExtensions().lockedFeatureCta;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    GateShell,
    {
      icon: PackagePlus,
      tone: "primary",
      title: label ? label : __("Install JKD Theme Companion", "jkd-toolkit"),
      description: __(
        "This feature ships in JKD Theme Companion - the free companion plugin. Install it to unlock the base toolkit, or upgrade to Pro for everything.",
        "jkd-toolkit"
      ),
      children: [
        liteUrl && /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, size: "md", className: "w-full sm:w-auto", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { href: liteUrl, children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(PackagePlus, { size: 16 }),
          __("Install JKD Theme Companion", "jkd-toolkit"),
          /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 14, className: "opacity-70" })
        ] }) }),
        Cta ? /* @__PURE__ */ jsxRuntimeExports.jsx(Cta, { feature: "", label: label ?? "", hasComparison: false, emphasis: "link" }) : null
      ]
    }
  );
}
function isCompanionActive() {
  var _a2, _b2;
  return ((_b2 = (_a2 = window.__JKD_TOOLKIT__) == null ? void 0 : _a2.companion) == null ? void 0 : _b2.state) === "active";
}
function getFeatureDetails() {
  return {
    "version-control": {
      label: __("Version Control", "jkd-toolkit"),
      tagline: __(
        "Track every release of your theme and roll back to any earlier version in one click, straight from your dashboard.",
        "jkd-toolkit"
      )
    },
    "demo-import": {
      label: __("Demo Import", "jkd-toolkit"),
      tagline: __(
        "Spin up a polished, ready-to-edit site in minutes - import a full starter design with content, media and settings in one click.",
        "jkd-toolkit"
      )
    },
    integrations: {
      label: __("Integrations", "jkd-toolkit"),
      tagline: __(
        "Toggle, install, and update the plugins your theme supports - right from the dashboard.",
        "jkd-toolkit"
      )
    },
    tools: {
      label: __("Tools", "jkd-toolkit"),
      tagline: __(
        "Backup and restore your settings, run a full system health scan, and generate a white-label child theme - all in one place.",
        "jkd-toolkit"
      )
    },
    preferences: {
      label: __("Preferences", "jkd-toolkit"),
      tagline: __(
        "Control how the toolkit works - how long data is cached, clearing that cache, cleanup when you uninstall, and a full data reset.",
        "jkd-toolkit"
      )
    },
    "theme-options": {
      label: __("Theme Options", "jkd-toolkit"),
      tagline: __(
        "Theme Options is where you configure how your theme behaves - layouts, component options, navigation and other functional settings. It's a separate system from the Customizer, which handles visual styling (colors, typography, design tokens).",
        "jkd-toolkit"
      )
    },
    "fonts-library": {
      label: __("Fonts Library", "jkd-toolkit"),
      tagline: __(
        "Build a font library, pair typefaces site-wide, and self-host them for speed and privacy - Google, Adobe Fonts and custom uploads.",
        "jkd-toolkit"
      )
    },
    diagnostics: {
      label: __("Diagnostics", "jkd-toolkit"),
      tagline: __(
        "Run a full system health scan across server, WordPress, theme and Hub - and watch the trend over time.",
        "jkd-toolkit"
      )
    },
    ai: {
      label: __("AI Features", "jkd-toolkit"),
      tagline: __(
        "Bring AI into your dashboard and let AI agents connect to it, using your own provider.",
        "jkd-toolkit"
      )
    },
    "ai-assistant": {
      label: __("AI Assistant", "jkd-toolkit"),
      tagline: __(
        "Pick the AI provider and model your site uses, with privacy filters and usage limits built in.",
        "jkd-toolkit"
      )
    },
    notifications: {
      label: __("Notifications", "jkd-toolkit"),
      tagline: __(
        "A single inbox for everything the toolkit and your theme need to tell you - health alerts, import results and license notices.",
        "jkd-toolkit"
      )
    },
    "fonts-uploads": {
      label: __("Custom Font Uploads", "jkd-toolkit"),
      tagline: __(
        "Self-host your own typefaces - upload woff2/woff/ttf/otf files and serve them directly from your site.",
        "jkd-toolkit"
      )
    },
    "white-label": {
      label: __("White-Label", "jkd-toolkit"),
      tagline: __(
        "Rebrand the theme as your own - generate a ready-to-edit child theme so client sites ship under your name, not ours.",
        "jkd-toolkit"
      )
    },
    updates: {
      label: __("Updates", "jkd-toolkit"),
      tagline: __(
        "Check for and install theme + companion updates in one place, with an auto-check interval - powered by Hub.",
        "jkd-toolkit"
      )
    },
    rollback: {
      label: __("Rollback", "jkd-toolkit"),
      tagline: __(
        "Roll the theme or companion plugin back to a previous version when an update needs undoing.",
        "jkd-toolkit"
      )
    }
  };
}
function ProFeatureScreen({
  feature: featureProp,
  label: labelProp,
  tagline: taglineProp
} = {}) {
  var _a2, _b2, _c;
  const params = useParams();
  const feature = featureProp ?? params.feature;
  const themeFullName = useAppStore((s) => s.themeFullName);
  const productName = themeFullName ? `${themeFullName} Pro` : "Pro";
  const teaser = (_b2 = (_a2 = window.__JKD_TOOLKIT__) == null ? void 0 : _a2.proTeasers) == null ? void 0 : _b2.find((t) => t.id === feature);
  const FEATURE_DETAILS = getFeatureDetails();
  const details = feature ? FEATURE_DETAILS[feature] : void 0;
  const featureLabel = labelProp ?? (details == null ? void 0 : details.label) ?? (teaser == null ? void 0 : teaser.label) ?? __("This feature", "jkd-toolkit");
  const tagline = taglineProp ?? (details == null ? void 0 : details.tagline) ?? sprintf(
    /* translators: 1: feature label, 2: product name (e.g. "Verba Pro") */
    __("%1$s is part of %2$s. Upgrade to unlock it along with the entire Pro toolkit.", "jkd-toolkit"),
    featureLabel,
    productName
  );
  const ext = getExtensions();
  const Cta = ext.lockedFeatureCta;
  const hasComparison = !!((_c = window.__JKD_TOOLKIT__) == null ? void 0 : _c.features);
  const hasLicense = useAppStore((s) => s.availableModules.license === true);
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    GateShell,
    {
      icon: Crown,
      tone: "primary",
      title: sprintf(
        /* translators: %s: feature label */
        __("%s is a Pro feature", "jkd-toolkit"),
        featureLabel
      ),
      description: tagline,
      children: Cta ? /* @__PURE__ */ jsxRuntimeExports.jsx(Cta, { feature: feature ?? "", label: featureLabel, hasComparison }) : hasLicense ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/license", children: __("Activate License", "jkd-toolkit") }) }) : null
    }
  );
}
function FeatureGate({
  feature,
  variant = "auto",
  requiresLicense = false,
  label,
  tagline
}) {
  var _a2;
  const params = useParams();
  const resolved = feature ?? params.feature;
  const liteActive = useAppStore((s) => s.availableModules.lite_bridge === true);
  const freemium = variant === "auto" && !!((_a2 = window.__JKD_TOOLKIT__) == null ? void 0 : _a2.upgradeCta);
  if (variant === "marketing") {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(ProFeatureScreen, { feature: resolved, label, tagline });
  }
  if (freemium) {
    return requiresLicense || liteActive ? /* @__PURE__ */ jsxRuntimeExports.jsx(ProFeatureScreen, { feature: resolved, label, tagline }) : /* @__PURE__ */ jsxRuntimeExports.jsx(InstallLiteScreen, { label });
  }
  {
    return isCompanionActive() ? /* @__PURE__ */ jsxRuntimeExports.jsx(CompanionOutdatedScreen, {}) : /* @__PURE__ */ jsxRuntimeExports.jsx(CompanionLockedScreen, {});
  }
}
const ICON_REGISTRY = {
  Settings,
  LayoutDashboard,
  KeyRound,
  ArrowDownCircle: CircleArrowDown,
  ScrollText,
  Plug,
  Wrench,
  Stethoscope,
  BookOpen,
  MessageCircle,
  ExternalLink,
  Puzzle,
  Download,
  ArrowLeftRight,
  Layers,
  Bell,
  RotateCcw,
  History,
  Rocket,
  ShoppingBag,
  Map,
  Palette,
  Brush,
  Sparkles,
  Type,
  Image,
  Layout: PanelsTopLeft,
  PanelTop,
  PanelBottom,
  Navigation,
  FileText,
  Newspaper,
  Tag,
  Folder,
  Globe,
  Eye,
  Megaphone,
  ShoppingCart,
  Mail,
  Share2,
  Wand2: WandSparkles,
  Paintbrush,
  Sliders: SlidersVertical,
  SlidersHorizontal,
  Box,
  Library,
  LayoutGrid,
  Upload,
  Crown,
  GitCompareArrows,
  RefreshCw,
  ArrowDownUp,
  Settings2,
  Bot,
  Facebook,
  Instagram,
  Twitter,
  Youtube,
  Linkedin,
  Github,
  Dribbble,
  Twitch,
  Rss,
  Phone,
  MapPin,
  Calendar,
  Clock,
  CalendarClock,
  ShieldAlert,
  ShieldX,
  ShieldCheck,
  LifeBuoy,
  Heart,
  Star,
  CheckCircle: CircleCheckBig,
  Info,
  AlertTriangle: TriangleAlert,
  XCircle: CircleX,
  Search,
  Menu,
  Archive,
  X,
  ChevronDown,
  ChevronRight,
  Plus,
  Minus,
  Edit: SquarePen,
  Trash2,
  Copy,
  Save,
  AlignLeft: TextAlignStart,
  AlignCenter: TextAlignCenter,
  AlignRight: TextAlignEnd,
  AlignJustify: TextAlignJustify
};
const ICON_ALIASES = {
  TriangleAlert: "AlertTriangle"
  // lucide renamed AlertTriangle -> TriangleAlert
};
function toPascalCase(name) {
  return name.trim().split(/[-_\s]+/).filter(Boolean).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join("");
}
function resolveIcon(name) {
  if (!name) return Settings;
  const direct = ICON_REGISTRY[name];
  if (direct) return direct;
  const pascal = toPascalCase(name);
  return ICON_REGISTRY[pascal] ?? ICON_REGISTRY[ICON_ALIASES[pascal] ?? ""] ?? Settings;
}
function resolveUpgradeUrl() {
  var _a2, _b2;
  const configured = (_b2 = (_a2 = window.__JKD_TOOLKIT__) == null ? void 0 : _a2.upgradeCta) == null ? void 0 : _b2.url;
  if (configured === "") return null;
  return configured || null;
}
function useUpgradeCta() {
  const cta = useAppStore((s) => s.upgradeCta);
  const dismissedUntil = useAppStore((s) => s.upgradeCtaDismissedUntil);
  const setDismissedUntil = useAppStore((s) => s.setUpgradeCtaDismissedUntil);
  const now = Math.floor(Date.now() / 1e3);
  const dismissed = dismissedUntil !== null && dismissedUntil > now;
  const dismissMutation = useMutation({
    mutationFn: async () => {
      const res = await apiFetch("/upgrade-cta/dismiss", { method: "POST" });
      return res.data.dismissed_until ?? null;
    },
    onSuccess: (ts) => setDismissedUntil(ts),
    onMutate: () => {
      setDismissedUntil(Math.floor(Date.now() / 1e3) + 48 * 3600);
    }
  });
  const resolveUrl = () => {
    if (!cta) return null;
    if (cta.url === "") return null;
    return cta.url ?? null;
  };
  return {
    cta,
    dismissed,
    dismissedUntil,
    dismiss: () => dismissMutation.mutate(),
    isDismissing: dismissMutation.isPending,
    resolveUrl
  };
}
function PromoBar() {
  const { cta, dismissed, dismiss, isDismissing, resolveUrl } = useUpgradeCta();
  if (!cta || !cta.enabled || !cta.message || dismissed) {
    return null;
  }
  const url = resolveUrl();
  if (!url) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      role: "region",
      "aria-label": __("Upgrade to Pro", "jkd-toolkit"),
      className: "relative flex w-full items-center gap-3 bg-primary px-4 py-2 text-sm text-primary-foreground",
      children: [
        (() => {
          const Icon = resolveIcon(cta.icon || "Crown");
          return /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { className: "h-4 w-4 shrink-0", "aria-hidden": true });
        })(),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "flex-1 truncate", children: cta.message }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "a",
          {
            href: url,
            target: "_blank",
            rel: "noopener noreferrer",
            className: "inline-flex h-7 items-center rounded-lg bg-white/15 px-3 text-sm font-medium text-white transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white/60",
            children: cta.label
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => dismiss(),
            "aria-label": __("Dismiss for 48 hours", "jkd-toolkit"),
            disabled: isDismissing,
            className: "ml-1 rounded-lg p-1 text-white/80 transition-opacity hover:text-white disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-4 w-4" })
          }
        )
      ]
    }
  );
}
function SidebarPromoBanner() {
  const { cta, resolveUrl } = useUpgradeCta();
  const url = resolveUrl();
  if (!cta || !cta.enabled || !url) return null;
  const banner = cta.banner;
  if (!banner || !banner.title) return null;
  const features = (banner.features ?? []).slice(0, 5);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "space-y-3 p-4", "aria-label": __("Upgrade to Pro", "jkd-toolkit"), children: [
    banner.image && /* @__PURE__ */ jsxRuntimeExports.jsx(
      "img",
      {
        src: banner.image,
        alt: "",
        "aria-hidden": true,
        className: "h-28 w-full rounded-lg object-cover",
        loading: "lazy"
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-base font-medium leading-snug text-foreground", children: banner.title }),
      banner.subtitle && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: banner.subtitle })
    ] }),
    features.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "space-y-1.5 text-sm text-foreground", children: features.map((feat) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-start gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "mt-0.5 h-4 w-4 shrink-0 text-primary", "aria-hidden": true }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: feat })
    ] }, feat)) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, className: "w-full jkd-toolkit-upgrade-beam", size: "md", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { href: url, target: "_blank", rel: "noopener noreferrer", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Crown, { className: "h-4 w-4", "aria-hidden": true }),
        cta.label || __("Upgrade to Pro", "jkd-toolkit")
      ] }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        Link,
        {
          to: "/free-vs-pro",
          className: "block text-center text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground",
          children: __("See everything in Pro", "jkd-toolkit")
        }
      )
    ] })
  ] });
}
function SidebarCta() {
  var _a2;
  const cfg = (_a2 = window.__JKD_TOOLKIT__) == null ? void 0 : _a2.upgradeCta;
  if (!cfg || cfg.enabled === false) return null;
  const href = resolveUpgradeUrl();
  if (!href) return null;
  const Icon = resolveIcon((cfg == null ? void 0 : cfg.icon) ?? "Crown");
  const label = (cfg == null ? void 0 : cfg.label) || __("Upgrade to Pro", "jkd-toolkit");
  return (
    // MD (36px), centered icon + label - unified with the info-sidebar
    // upgrade button. No trailing arrow on the navigation surface.
    /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, size: "md", className: "mx-3 mb-3 w-[calc(100%-1.5rem)] jkd-toolkit-upgrade-beam", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { href, target: "_blank", rel: "noopener noreferrer", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { size: 16, className: "flex-shrink-0" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate", children: label })
    ] }) })
  );
}
function Card({
  className,
  size = "default",
  interactive = false,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      "data-slot": "card",
      "data-size": size,
      "data-interactive": interactive || void 0,
      className: cn$1(
        // `jkd-slab` replaces the old `ring-1 ring-border`: a ring IS a
        // box-shadow, so it and the slab's bottom edge cannot coexist.
        "group/card jkd-slab flex flex-col gap-4 overflow-hidden rounded-lg bg-card py-4 text-sm text-card-foreground has-data-[slot=card-footer]:pb-0 has-[>img:first-child]:pt-0 data-[size=sm]:gap-3 data-[size=sm]:py-3 data-[size=sm]:has-data-[slot=card-footer]:pb-0 *:[img:first-child]:rounded-t-lg *:[img:last-child]:rounded-b-lg",
        interactive && "jkd-slab-lift cursor-pointer hover:[--slab-edge:var(--brand-300)]",
        className
      ),
      ...props
    }
  );
}
function CardHeader({ className, ...props }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      "data-slot": "card-header",
      className: cn$1(
        "group/card-header @container/card-header grid auto-rows-min items-start gap-1 rounded-t-lg px-4 group-data-[size=sm]/card:px-3 has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-4 group-data-[size=sm]/card:[.border-b]:pb-3",
        className
      ),
      ...props
    }
  );
}
function CardTitle({ className, ...props }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      "data-slot": "card-title",
      className: cn$1(
        "text-base leading-snug font-medium group-data-[size=sm]/card:text-sm",
        className
      ),
      ...props
    }
  );
}
function CardDescription({ className, ...props }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      "data-slot": "card-description",
      className: cn$1("text-sm text-muted-foreground", className),
      ...props
    }
  );
}
function CardContent({ className, ...props }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      "data-slot": "card-content",
      className: cn$1("px-4 group-data-[size=sm]/card:px-3", className),
      ...props
    }
  );
}
function CardFooter({ className, ...props }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      "data-slot": "card-footer",
      className: cn$1(
        "flex items-center rounded-b-lg border-t bg-muted/50 p-4 group-data-[size=sm]/card:p-3",
        className
      ),
      ...props
    }
  );
}
function DashboardPromoCard() {
  const { cta, resolveUrl } = useUpgradeCta();
  const url = resolveUrl();
  const label = (cta == null ? void 0 : cta.label) || __("Upgrade to Pro", "jkd-toolkit");
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "h-full", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "space-y-4", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-2.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(KeyRound, { size: 24, className: "mt-0.5 shrink-0 text-muted-foreground", "aria-hidden": true }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-medium text-foreground", children: __("License inactive", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-0.5 text-sm leading-relaxed text-muted-foreground", children: __("Activate a license to get automatic updates, premium support and every Pro feature.", "jkd-toolkit") })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, variant: "link", size: "sm", className: "h-auto justify-start p-0 underline underline-offset-4", children: url ? /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { href: url, target: "_blank", rel: "noopener noreferrer", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Crown, { className: "h-4 w-4", "aria-hidden": true }),
      label
    ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(Link, { to: "/upgrade", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Crown, { className: "h-4 w-4", "aria-hidden": true }),
      label
    ] }) })
  ] }) });
}
function LockedFeatureCta({ label, hasComparison, emphasis = "button" }) {
  const upgradeUrl = resolveUpgradeUrl();
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    upgradeUrl && (emphasis === "link" ? (
      // Secondary path (e.g. the Install-JkdToolkit-Lite placeholder): link-style
      // with a persistent underline.
      /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, variant: "link", size: "sm", className: "underline", "aria-label": label, children: /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: upgradeUrl, target: "_blank", rel: "noopener noreferrer", children: __("Upgrade to Pro", "jkd-toolkit") }) })
    ) : /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, size: "md", className: "jkd-toolkit-upgrade-beam w-full sm:w-auto", "aria-label": label, children: /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { href: upgradeUrl, target: "_blank", rel: "noopener noreferrer", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Crown, { size: 16 }),
      __("Upgrade to Pro", "jkd-toolkit"),
      /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 14, className: "opacity-70" })
    ] }) })),
    hasComparison && /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, variant: "link", size: "sm", className: "underline", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/free-vs-pro", children: __("Compare Free vs Pro", "jkd-toolkit") }) })
  ] });
}
function getQuickActionTiles() {
  return [
    {
      id: "free-vs-pro",
      label: __("Free vs Pro", "jkd-toolkit"),
      subtitle: __("Compare plans.", "jkd-toolkit"),
      icon: "GitCompareArrows",
      route: "free-vs-pro",
      tiers: ["base", "lite"],
      baseOnly: true
    },
    {
      id: "upgrade",
      label: __("Upgrade", "jkd-toolkit"),
      subtitle: __("Get everything.", "jkd-toolkit"),
      icon: "Crown",
      route: "upgrade",
      tiers: ["base", "lite"],
      baseOnly: true
    }
  ];
}
const UpgradePage$2 = reactExports.lazy(() => __vitePreload(() => Promise.resolve().then(() => UpgradePage$1), true ? void 0 : void 0, import.meta.url));
const FreeVsProPage$2 = reactExports.lazy(() => __vitePreload(() => Promise.resolve().then(() => FreeVsProPage$1), true ? void 0 : void 0, import.meta.url));
const licensePresent = ((_b = (_a = window.__JKD_TOOLKIT__) == null ? void 0 : _a.available_modules) == null ? void 0 : _b.license) === true;
if (!licensePresent) {
  registerExtension({
    topLevelRoutes: [
      { path: "/upgrade", Component: UpgradePage$2 }
    ],
    routes: [
      { path: "free-vs-pro", Component: FreeVsProPage$2 },
      { path: "upgrade/:feature", Component: ProFeatureScreen }
    ],
    promoBar: PromoBar,
    dashboardPromoCard: DashboardPromoCard,
    sidebarCta: SidebarCta,
    railSections: [SidebarPromoBanner],
    quickActionTiles: getQuickActionTiles(),
    lockedFeatureCta: LockedFeatureCta,
    lockCopy: {
      title: __("Upgrade to unlock", "jkd-toolkit"),
      shortCta: __("Upgrade", "jkd-toolkit"),
      buttonLabel: __("Upgrade to Pro", "jkd-toolkit")
    },
    // Locked Pro affordances (Quick Actions tiles, control gates) lead to the
    // dedicated Upgrade page; the sidebar promo banner links to Free-vs-Pro.
    lockRoute: "/upgrade",
    navItems: [
      { scopeId: "dashboard", item: { id: "free-vs-pro", to: "/free-vs-pro", label: "Free vs Pro", iconName: "GitCompareArrows" } }
    ]
  });
}
const SCOPE_DASHBOARD = "dashboard";
const SCOPE_THEME_OPTIONS = "theme-options";
const SCOPE_FONTS = "fonts";
const SCOPE_DEMO_IMPORT = "demo-import";
const SUB_PAGE_SCOPES = [
  {
    id: SCOPE_THEME_OPTIONS,
    pathPatterns: ["/theme-options"],
    items: [],
    dynamicSection: "theme-options-schema",
    header: {
      title: "Theme Options",
      description: "Customize your theme",
      iconName: "SlidersHorizontal"
    }
  },
  {
    id: SCOPE_FONTS,
    pathPatterns: ["/fonts"],
    // Fonts Library ships in JKD Theme Companion. All rail items render as gated mirrors:
    // padlocked in a pure free theme (install Lite), real once Lite is active.
    // Custom Uploads additionally needs the licensed companion.
    items: [
      { id: "fonts-library", to: "/fonts/library", label: "Library", iconName: "Library", gated: true, requires: "fonts_library" },
      { id: "fonts-catalog", to: "/fonts/catalog", label: "Catalog", iconName: "LayoutGrid", gated: true, requires: "fonts_library" },
      { id: "fonts-uploads", to: "/fonts/uploads", label: "Uploads", iconName: "Upload", gated: true, requiresLicense: true, requires: "fonts_uploads" },
      { id: "fonts-providers", to: "/fonts/providers", label: "Providers", iconName: "Plug", gated: true, requires: "fonts_library" },
      { id: "fonts-settings", to: "/fonts/settings", label: "Settings", iconName: "Settings", gated: true, requires: "fonts_library" }
    ],
    header: {
      title: "Fonts Library",
      description: "Manage your fonts",
      iconName: "Type"
    }
  },
  {
    id: SCOPE_DEMO_IMPORT,
    pathPatterns: ["/demo-import"],
    // Demo Import ships in JKD Theme Companion: the core Demos engine plus the Pages
    // add-on type. All rail items render as gated mirrors - in a pure free theme
    // the whole scope is padlocked (install Lite); no rail item needs a license.
    items: [
      { id: "demo-demos", to: "/demo-import/demos", label: "Demos", iconName: "LayoutGrid", gated: true, requires: "demo_import" },
      { id: "demo-pages", to: "/demo-import/pages", label: "Pages", iconName: "FileText", gated: true, requires: "demo_import_pages" },
      { id: "demo-tools", to: "/demo-import/tools", label: "Tools", iconName: "Wrench", gated: true, requires: "demo_import" },
      { id: "demo-settings", to: "/demo-import/settings", label: "Settings", iconName: "Settings", gated: true, requires: "demo_import" }
    ],
    header: {
      title: "Demo Import",
      description: "Import demo content",
      iconName: "Download"
    }
  },
  {
    id: SCOPE_DASHBOARD,
    // Anchors the Dashboard scope; the matcher treats the rest of the
    // legacy routes (license, version-control, integrations, tools) as
    // Dashboard-scoped by virtue of being declared in `items` below.
    pathPatterns: ["/"],
    items: [
      // Non-Pro items first (functional / always-accessible when present).
      // Gated feature mirrors carry `gated: true`: they ALWAYS render, sinking
      // to the bottom as a padlocked cluster when their module is absent and
      // returning to their declared position once present. The features here
      // ship in JKD Theme Companion (no `requiresLicense`), so they unlock as soon as
      // Lite is active; their Pro-only sub-parts gate again inside the page.
      { id: "overview", to: "/", label: "Overview", iconName: "LayoutDashboard", end: true },
      { id: "license", to: "/license", label: "License", iconName: "KeyRound", requires: "license" },
      { id: "tools", to: "/tools", label: "Tools", iconName: "Wrench", gated: true, requires: "tools" },
      { id: "integrations", to: "/integrations", label: "Integrations", iconName: "Puzzle", gated: true, requires: "integrations" },
      { id: "info", to: "/info", label: "System Info", iconName: "Info", requires: "info" },
      { id: "preferences", to: "/preferences", label: "Preferences", iconName: "Settings2", gated: true, requires: "preferences" },
      // Free vs Pro is contributed by the optional marketing module via the
      // extension registry (merged below), not declared here - so the whole
      // marketing layer lives outside the host/base modules.
      { id: "notifications", to: "/notifications", label: "Notifications", iconName: "Bell", gated: true, requires: "notifications" },
      { id: "version-control", to: "/version-control", label: "Version Control", iconName: "History", gated: true, requires: "changelog" },
      { id: "ai", to: "/ai", label: "AI Features", iconName: "Sparkles", gated: true, requires: "ai" }
    ]
  }
];
const DASHBOARD_SCOPE = SUB_PAGE_SCOPES.find((s) => s.id === SCOPE_DASHBOARD);
let extensionsMerged = false;
function mergeExtensionNavItems() {
  if (extensionsMerged) return;
  extensionsMerged = true;
  for (const ext of getExtensions().navItems) {
    const scope = SUB_PAGE_SCOPES.find((s) => s.id === ext.scopeId);
    if (scope && !scope.items.some((i) => i.id === ext.item.id)) {
      scope.items.push(ext.item);
    }
  }
}
function getSubPageScopes() {
  mergeExtensionNavItems();
  return SUB_PAGE_SCOPES;
}
function resolveScope(pathname) {
  mergeExtensionNavItems();
  let best = null;
  let bestLen = 0;
  for (const scope of SUB_PAGE_SCOPES) {
    if (scope.id === SCOPE_DASHBOARD) continue;
    for (const pattern of scope.pathPatterns) {
      const isMatch = pathname === pattern || pathname.startsWith(pattern + "/");
      if (isMatch && pattern.length > bestLen) {
        best = scope;
        bestLen = pattern.length;
      }
    }
  }
  return best ?? DASHBOARD_SCOPE;
}
function useActiveSubPage() {
  const { pathname } = useLocation();
  return resolveScope(pathname);
}
function BrandHeader({ className }) {
  const editionBadge = useAppStore((s) => s.editionBadge);
  const { themeName, themeVersion, themeLogo } = useAppStore();
  const { data: itemInfo } = useQuery({
    queryKey: ["itemInfo"],
    queryFn: () => apiFetch("item-info").then((r) => r.data)
  });
  const externalLogoSrc = themeLogo || ((itemInfo == null ? void 0 : itemInfo.product_thumbnail) && !itemInfo.is_fallback ? itemInfo.product_thumbnail : null);
  const displayName = themeName || (itemInfo == null ? void 0 : itemInfo.name) || "JKD Toolkit";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: cn$1("flex items-center gap-3 overflow-hidden", className), children: [
    externalLogoSrc ? /* @__PURE__ */ jsxRuntimeExports.jsx(
      "img",
      {
        src: externalLogoSrc,
        alt: displayName,
        className: "size-8 flex-shrink-0 rounded-lg object-contain"
      }
    ) : /* @__PURE__ */ jsxRuntimeExports.jsx(StudioMark, { className: "size-8 flex-shrink-0 rounded-lg overflow-hidden" }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-foreground text-[14px] font-semibold block leading-tight whitespace-nowrap truncate", children: displayName }),
      themeVersion && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground text-xs block leading-tight whitespace-nowrap truncate mt-px", children: sprintf(
        /* translators: %s: theme version number */
        __("version %s", "jkd-toolkit"),
        themeVersion
      ) })
    ] }),
    editionBadge && /* @__PURE__ */ jsxRuntimeExports.jsx(
      Badge,
      {
        variant: editionBadge.variant,
        size: "sm",
        className: "shrink-0",
        children: editionBadge.label
      }
    )
  ] });
}
function StudioMark({ className }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "svg",
    {
      viewBox: "0 0 80 80",
      xmlns: "http://www.w3.org/2000/svg",
      className,
      "aria-hidden": "true",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { width: "80", height: "80", className: "fill-primary" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "path",
          {
            d: "M64 52.069C64 59.2106 58.1602 65 50.9565 65H16V15H64V52.069ZM26.9565 34.4828H42.087V45.3448H26.9565V54.138H45.9288C49.8581 54.138 53.0435 50.973 53.0435 47.069V25.862H26.9565V34.4828Z",
            className: "fill-primary-foreground"
          }
        )
      ]
    }
  );
}
function Skeleton({ className, ...props }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      "data-slot": "skeleton",
      className: cn$1("animate-pulse rounded-lg bg-muted", className),
      ...props
    }
  );
}
function TooltipProvider({
  delayDuration = 0,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    Provider,
    {
      "data-slot": "tooltip-provider",
      delayDuration,
      ...props
    }
  );
}
function Tooltip({
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Root3, { "data-slot": "tooltip", ...props });
}
function TooltipTrigger({
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Trigger, { "data-slot": "tooltip-trigger", ...props });
}
function TooltipContent({
  className,
  sideOffset = 0,
  children,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Portal, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
    Content2,
    {
      "data-slot": "tooltip-content",
      sideOffset,
      className: cn$1(
        // Enter-only animation. The close/exit animation is intentionally
        // omitted: Radix replays it on pointer-leave, which reads as a one-frame
        // "re-close" flicker. Without it the tooltip just unmounts cleanly.
        "z-50 inline-flex w-fit max-w-xs origin-(--radix-tooltip-content-transform-origin) items-center gap-1.5 rounded-lg bg-foreground jkd-slab [--slab-edge:var(--edge-strong)] px-3 py-1.5 text-xs text-background has-data-[slot=kbd]:pr-1.5 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 **:data-[slot=kbd]:relative **:data-[slot=kbd]:isolate **:data-[slot=kbd]:z-50 **:data-[slot=kbd]:rounded-sm data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
        className
      ),
      ...props,
      children: [
        children,
        /* @__PURE__ */ jsxRuntimeExports.jsx(Arrow2, { className: "z-50 size-2.5 translate-y-[calc(-50%_-_2px)] rotate-45 rounded-[2px] bg-foreground fill-foreground" })
      ]
    }
  ) });
}
function RadioGroup({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    Root2,
    {
      "data-slot": "radio-group",
      className: cn$1("grid w-full gap-2", className),
      ...props
    }
  );
}
function RadioGroupItem({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    Item2,
    {
      "data-slot": "radio-group-item",
      className: cn$1(
        "group/radio-group-item peer relative flex aspect-square size-4 shrink-0 rounded-full border border-input outline-none after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:aria-checked:border-primary dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground dark:data-[state=checked]:bg-primary",
        className
      ),
      ...props,
      children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        Indicator,
        {
          "data-slot": "radio-group-indicator",
          className: "flex size-4 items-center justify-center",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "absolute top-1/2 left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-foreground" })
        }
      )
    }
  );
}
function Accordion({
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Root2$1, { "data-slot": "accordion", ...props });
}
function AccordionItem({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    Item,
    {
      "data-slot": "accordion-item",
      className: cn$1("border-b border-border last:border-b-0", className),
      ...props
    }
  );
}
function AccordionTrigger({
  className,
  children,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Header, { className: "flex", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
    Trigger2,
    {
      "data-slot": "accordion-trigger",
      className: cn$1(
        "flex flex-1 items-start justify-between gap-4 py-4 text-left text-sm font-medium text-foreground outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&[data-state=open]>svg]:rotate-180",
        className
      ),
      ...props,
      children: [
        children,
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          ChevronDown,
          {
            className: "pointer-events-none size-4 shrink-0 translate-y-0.5 text-muted-foreground transition-transform duration-200",
            "aria-hidden": true
          }
        )
      ]
    }
  ) });
}
function AccordionContent({
  className,
  children,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    Content2$1,
    {
      "data-slot": "accordion-content",
      className: "overflow-hidden text-sm text-muted-foreground",
      ...props,
      children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: cn$1("pb-4 pt-0 leading-relaxed", className), children })
    }
  );
}
function useLite() {
  var _a2;
  const lite = (_a2 = window.__JKD_TOOLKIT__) == null ? void 0 : _a2.lite;
  return { state: (lite == null ? void 0 : lite.state) ?? "missing", installUrl: (lite == null ? void 0 : lite.install_url) ?? "" };
}
function UpgradePage() {
  const cta = useAppStore((s) => s.upgradeCta);
  const links = useAppStore((s) => s.links);
  const welcome = useAppStore((s) => s.welcome);
  const previewImage = useAppStore((s) => s.themePreviewImage);
  const themeBaseName = useAppStore((s) => s.themeBaseName);
  const features = useAppStore((s) => s.features);
  const faq = useAppStore((s) => s.faq);
  const lite = useLite();
  const [plan, setPlan] = reactExports.useState("free");
  if (!cta) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(Navigate, { to: "/", replace: true });
  }
  const brief = (features ?? []).filter((f) => f.brief).map((f) => ({
    feature: f.feature,
    free: f.base !== false,
    lite: f.lite !== false,
    pro: f.pro !== false
  }));
  const upgradeUrl = cta.direct_url || cta.url || null;
  const description = welcome.description || __("Get everything this theme has to offer.", "jkd-toolkit");
  const resources = buildResources(links);
  const legal = buildLegal(links);
  const preview = previewImage || welcome.screenshot || "";
  const baseName = themeBaseName || __("Theme", "jkd-toolkit");
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "min-h-[calc(100vh-2rem)] w-full bg-muted/30 p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-full max-w-xl", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "jkd-slab overflow-hidden rounded-xl bg-white", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "px-6 py-2", children: /* @__PURE__ */ jsxRuntimeExports.jsx(BrandHeader, {}) }),
    preview && /* @__PURE__ */ jsxRuntimeExports.jsx(
      "img",
      {
        src: preview,
        alt: "",
        "aria-hidden": true,
        className: "block h-auto w-full"
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-6 px-6 py-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2 text-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "text-xl font-semibold tracking-tight text-foreground", children: cta.label || __("Upgrade to Pro", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mx-auto max-w-md text-sm leading-relaxed text-muted-foreground", children: cta.message || description })
      ] }),
      brief.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "grid gap-2 sm:grid-cols-2", children: brief.map((f) => {
        const active = f.free || f.lite && plan !== "free" || f.pro && plan === "pro";
        return /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "li",
          {
            className: cn$1(
              "flex items-center gap-2 text-sm transition-colors",
              active ? "text-foreground" : "text-muted-foreground/60"
            ),
            children: [
              active ? (
                // Every active item is green - no blue (theme-color) check.
                /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 16, className: "shrink-0 text-emerald-500", "aria-hidden": true })
              ) : /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 14, className: "shrink-0 opacity-50", "aria-hidden": true }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate", children: f.feature })
            ]
          },
          f.feature
        );
      }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(RadioGroup, { value: plan, onValueChange: (v) => setPlan(v), className: "gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          PlanOption,
          {
            value: "free",
            active: plan === "free",
            title: sprintf(
              /* translators: %s: theme name */
              __("%s Free", "jkd-toolkit"),
              baseName
            ),
            subtitle: __("Your current plan", "jkd-toolkit")
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          PlanOption,
          {
            value: "lite",
            active: plan === "lite",
            title: __("JKD Theme Companion", "jkd-toolkit"),
            subtitle: __("Free companion with more features", "jkd-toolkit")
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          PlanOption,
          {
            value: "pro",
            active: plan === "pro",
            title: sprintf(
              /* translators: %s: theme name */
              __("%s Pro", "jkd-toolkit"),
              baseName
            ),
            subtitle: __("Everything included", "jkd-toolkit"),
            price: cta.price
          }
        )
      ] }),
      plan === "pro" ? upgradeUrl ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, className: "w-full", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { href: upgradeUrl, target: "_blank", rel: "noopener noreferrer", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Crown, { className: "size-4", "aria-hidden": true }),
        cta.label || __("Upgrade to Pro", "jkd-toolkit"),
        cta.price ? ` - ${cta.price}` : ""
      ] }) }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { className: "w-full", disabled: true, children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Crown, { className: "size-4", "aria-hidden": true }),
        cta.label || __("Upgrade to Pro", "jkd-toolkit")
      ] }) : plan === "lite" ? lite.state === "active" ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { className: "w-full", variant: "secondary", disabled: true, children: __("JKD Theme Companion is active", "jkd-toolkit") }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, className: "w-full", variant: "secondary", children: /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: lite.installUrl, children: lite.state === "installed" ? __("Activate JKD Theme Companion", "jkd-toolkit") : __("Install JKD Theme Companion", "jkd-toolkit") }) }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { className: "w-full", disabled: true, children: __("Select a plan to continue", "jkd-toolkit") }),
      faq && faq.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "-mx-6 space-y-3 border-t border-border px-6 pt-6", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-center text-lg font-semibold text-foreground", children: __("Frequently asked questions", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Accordion, { type: "single", collapsible: true, className: "w-full", children: faq.map((item, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(AccordionItem, { value: `faq-${i}`, children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(AccordionTrigger, { children: item.q }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(AccordionContent, { children: item.a })
        ] }, i)) }),
        links.faq && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "link", asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: links.faq, target: "_blank", rel: "noopener noreferrer", children: __("See the full FAQ", "jkd-toolkit") }) }) })
      ] }),
      resources.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-sm font-semibold text-foreground", children: __("Resources", "jkd-toolkit") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-1.5", children: resources.map((r) => {
          const Icon = r.icon;
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(Tooltip, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              "a",
              {
                href: r.href,
                target: "_blank",
                rel: "noopener noreferrer",
                "aria-label": r.label,
                className: "flex size-8 items-center justify-center rounded-lg bg-gray-50 text-muted-foreground transition-colors hover:bg-secondary hover:text-secondary-foreground",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { size: 15, "aria-hidden": true })
              }
            ) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(TooltipContent, { className: "max-w-[220px] px-2.5 py-1.5", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex flex-col gap-0.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium leading-tight", children: r.label }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs leading-snug opacity-80", children: r.description })
            ] }) })
          ] }, r.key);
        }) })
      ] }),
      legal.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "-mx-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-border px-6 pt-6 text-xs text-muted-foreground", children: legal.map((l) => /* @__PURE__ */ jsxRuntimeExports.jsx(
        "a",
        {
          href: l.href,
          target: "_blank",
          rel: "noopener noreferrer",
          className: "underline underline-offset-2 hover:text-foreground",
          children: l.label
        },
        l.href
      )) })
    ] })
  ] }) }) });
}
function PlanOption({
  value,
  active,
  title,
  subtitle,
  price
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "label",
    {
      htmlFor: `plan-${value}`,
      className: cn$1(
        // Hover accents the BORDER (not the background); the active state owns the
        // tinted background.
        "flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors",
        active ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
      ),
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(RadioGroupItem, { id: `plan-${value}`, value }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-w-0 flex-1 items-center justify-between gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-base font-medium text-foreground", children: title }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-xs text-muted-foreground", children: subtitle })
          ] }),
          price && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "shrink-0 text-sm font-semibold text-foreground", children: price })
        ] })
      ]
    }
  );
}
function buildResources(links) {
  const out = [];
  const push = (key, label, description, icon) => {
    const href = links[key];
    if (href) out.push({ key, label, description, href, icon });
  };
  push("docs", __("Documentation", "jkd-toolkit"), __("Guides and setup help.", "jkd-toolkit"), BookOpen);
  push("knowledge_base", __("Knowledge base", "jkd-toolkit"), __("Browse help articles.", "jkd-toolkit"), GraduationCap);
  push("support", __("Technical support", "jkd-toolkit"), __("Get help from our team.", "jkd-toolkit"), LifeBuoy);
  push("support_forum", __("Support forum", "jkd-toolkit"), __("Ask other users on WordPress.org.", "jkd-toolkit"), MessagesSquare);
  push("changelog", __("Changelog", "jkd-toolkit"), __("What's changed in each release.", "jkd-toolkit"), History);
  push("roadmap", __("Roadmap", "jkd-toolkit"), __("What we're building next.", "jkd-toolkit"), Map);
  push("announcements", __("What's New", "jkd-toolkit"), __("Latest product news.", "jkd-toolkit"), Megaphone);
  push("main_website", __("Website", "jkd-toolkit"), __("Visit our main site.", "jkd-toolkit"), Globe);
  push("rate", __("Rate us", "jkd-toolkit"), __("Leave a review.", "jkd-toolkit"), Star);
  return out;
}
function buildLegal(links) {
  const out = [];
  if (links.privacy_policy) out.push({ label: __("Privacy Policy", "jkd-toolkit"), href: links.privacy_policy });
  if (links.terms_of_use) out.push({ label: __("Terms of Use", "jkd-toolkit"), href: links.terms_of_use });
  if (links.refund_policy) out.push({ label: __("Refund Policy", "jkd-toolkit"), href: links.refund_policy });
  return out;
}
const UpgradePage$1 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: UpgradePage
}, Symbol.toStringTag, { value: "Module" }));
function EmptyState({ description, className }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      className: cn$1(
        "w-full rounded-lg border border-dashed border-muted-foreground/25 px-6 py-10 text-center text-sm text-muted-foreground",
        className
      ),
      children: description
    }
  );
}
function useThemeOptions() {
  return {
    schema: void 0,
    values: void 0,
    localValues: {},
    setLocalValue: (_id, _value) => {
    },
    isDirty: false,
    isPending: false,
    error: null,
    save: () => {
    },
    reset: () => {
    },
    saveSuccess: false,
    isSaving: false,
    isResetting: false,
    refetch: () => {
    },
    importMutation: { mutate: () => {
    }, isPending: false }
  };
}
const STATIC_LABELS = {
  "/": "Dashboard",
  "/license": "License",
  "/version-control": "Version Control",
  "/changelog": "Changelog",
  "/preferences": "Preferences",
  "/plugins": "Plugins",
  "/tools": "Tools",
  "/info": "System Info",
  "/notifications": "Notifications",
  "/ai": "AI",
  "/integrations": "Integrations",
  "/demo-import": "Demo Import",
  "/rollback": "Rollback",
  "/fonts": "Fonts Library"
};
function resolveLabels() {
  const labels = { ...STATIC_LABELS };
  for (const ext of getExtensions().navItems) {
    labels[ext.item.to] = ext.item.label;
  }
  return labels;
}
function useBreadcrumbs() {
  const location = useLocation();
  const params = useParams();
  const { schema } = useThemeOptions();
  if (location.pathname === "/") return [];
  if (location.pathname.startsWith("/theme-options/") && params.pageId && schema) ;
  if (location.pathname.startsWith("/fonts/")) {
    const tab = location.pathname.split("/")[2] ?? "";
    const FONT_TAB_LABELS = {
      library: "Library",
      catalog: "Catalog",
      uploads: "Uploads",
      providers: "Providers",
      settings: "Settings"
    };
    const tabLabel = FONT_TAB_LABELS[tab];
    if (tabLabel) {
      return [
        { label: "Dashboard", to: "/" },
        { label: "Fonts Library", to: "/fonts/library" },
        { label: tabLabel }
      ];
    }
  }
  if (location.pathname.startsWith("/demo-import/")) {
    const section = location.pathname.split("/")[2] ?? "";
    const DEMO_SECTION_LABELS = {
      demos: "Demos",
      pages: "Pages",
      tools: "Tools",
      settings: "Settings"
    };
    const sectionLabel = DEMO_SECTION_LABELS[section];
    if (sectionLabel) {
      return [
        { label: "Dashboard", to: "/" },
        { label: "Demo Import", to: "/demo-import/demos" },
        { label: sectionLabel }
      ];
    }
  }
  const label = resolveLabels()[location.pathname];
  return label ? [{ label: "Dashboard", to: "/" }, { label }] : [];
}
function Breadcrumb({ className, ...props }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "nav",
    {
      "aria-label": "breadcrumb",
      "data-slot": "breadcrumb",
      className: cn$1(className),
      ...props
    }
  );
}
function BreadcrumbList({ className, ...props }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "ol",
    {
      "data-slot": "breadcrumb-list",
      className: cn$1(
        "flex flex-wrap items-center gap-1.5 text-sm wrap-break-word text-muted-foreground m-0 p-0 list-none",
        className
      ),
      ...props
    }
  );
}
function BreadcrumbItem({ className, ...props }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "li",
    {
      "data-slot": "breadcrumb-item",
      className: cn$1(
        "inline-flex items-center gap-1.5 m-0 p-0",
        className
      ),
      ...props
    }
  );
}
function BreadcrumbLink({
  asChild,
  className,
  ...props
}) {
  const Comp = asChild ? Slot : "a";
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    Comp,
    {
      "data-slot": "breadcrumb-link",
      className: cn$1("transition-colors hover:text-foreground", className),
      ...props
    }
  );
}
function BreadcrumbPage({ className, ...props }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "span",
    {
      "data-slot": "breadcrumb-page",
      role: "link",
      "aria-disabled": "true",
      "aria-current": "page",
      className: cn$1("font-normal text-foreground", className),
      ...props
    }
  );
}
function BreadcrumbSeparator({
  children,
  className,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "li",
    {
      "data-slot": "breadcrumb-separator",
      role: "presentation",
      "aria-hidden": "true",
      className: cn$1(
        "inline-flex items-center m-0 p-0 text-muted-foreground opacity-60 [&>svg]:size-3.5 [&>svg]:block [&>svg]:my-0",
        className
      ),
      ...props,
      children: children ?? /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, {})
    }
  );
}
function BreadcrumbEllipsis({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "span",
    {
      "data-slot": "breadcrumb-ellipsis",
      role: "presentation",
      "aria-hidden": "true",
      className: cn$1(
        "flex size-5 items-center justify-center [&>svg]:size-4",
        className
      ),
      ...props,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Ellipsis,
          {}
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "sr-only", children: "More" })
      ]
    }
  );
}
function Popover({
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Root2$2, { "data-slot": "popover", ...props });
}
function PopoverTrigger({
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Trigger$1, { "data-slot": "popover-trigger", ...props });
}
function PopoverContent({
  className,
  align = "center",
  sideOffset = 4,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Portal$1, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(
    Content2$2,
    {
      "data-slot": "popover-content",
      align,
      sideOffset,
      className: cn$1(
        "z-50 flex w-72 origin-(--radix-popover-content-transform-origin) flex-col gap-2.5 rounded-lg bg-popover p-2.5 text-sm text-popover-foreground jkd-slab [--slab-depth:3px] outline-hidden duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
        className
      ),
      ...props
    }
  ) });
}
function BackButton({
  fallbackTo = "/",
  className
}) {
  var _a2;
  const navigate = useNavigate();
  const location = useLocation();
  const idx = (_a2 = location.state) == null ? void 0 : _a2.idx;
  const goBack = () => typeof idx === "number" && idx > 0 ? navigate(-1) : navigate(fallbackTo);
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    Button,
    {
      type: "button",
      variant: "secondary",
      size: "xs",
      onClick: goBack,
      iconLeft: ArrowLeft,
      className,
      children: __("Back", "jkd-toolkit")
    }
  );
}
function RailToggle({ className }) {
  const setRailOpen = useAppStore((s) => s.setRailOpen);
  const scope = useActiveSubPage();
  if (scope.hideRail) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "button",
    {
      type: "button",
      onClick: () => setRailOpen(true),
      "aria-label": __("Open panel", "jkd-toolkit"),
      className: cn$1(
        "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-input bg-background px-2.5 text-sm text-muted-foreground transition-colors hover:border-ring hover:bg-muted/40 hover:text-foreground xl:hidden",
        className
      ),
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(PanelRight, { size: 15, "aria-hidden": true }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: __("More", "jkd-toolkit") })
      ]
    }
  );
}
function HintLink({
  url,
  text,
  className
}) {
  if (!url) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "a",
    {
      href: url,
      target: "_blank",
      rel: "noopener noreferrer",
      className: cn$1(
        "inline-flex w-fit items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline",
        className
      ),
      children: [
        text || __("Knowledge Base", "jkd-toolkit"),
        /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { size: 13, "aria-hidden": true })
      ]
    }
  );
}
function CrumbLabel({ label, to }) {
  if (to === "/" && label === "Dashboard") {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(House, { className: "size-3.5" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: label })
    ] });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx(jsxRuntimeExports.Fragment, { children: label });
}
function PageBreadcrumb() {
  const crumbs = useBreadcrumbs();
  if (crumbs.length === 0) return null;
  const collapse = crumbs.length > 4;
  const head = collapse ? crumbs.slice(0, 1) : crumbs.slice(0, -1);
  const hidden = collapse ? crumbs.slice(1, -2) : [];
  const tailMid = collapse ? [crumbs[crumbs.length - 2]] : [];
  const last = crumbs[crumbs.length - 1];
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Breadcrumb, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(BreadcrumbList, { children: [
    head.map((c, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(BreadcrumbItem, { children: [
      c.to ? /* @__PURE__ */ jsxRuntimeExports.jsx(BreadcrumbLink, { asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: c.to, children: /* @__PURE__ */ jsxRuntimeExports.jsx(CrumbLabel, { label: c.label, to: c.to }) }) }) : (
        // Intermediate crumb with no link target (e.g. a Theme Options
        // section that isn't itself a page). Render as muted text - NOT
        // BreadcrumbPage - so only the final crumb reads as "current".
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground", children: c.label })
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(BreadcrumbSeparator, {})
    ] }, `h-${i}`)),
    collapse && /* @__PURE__ */ jsxRuntimeExports.jsxs(BreadcrumbItem, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Popover, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(PopoverTrigger, { asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            "aria-label": "Show hidden breadcrumbs",
            className: "inline-flex items-center",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(BreadcrumbEllipsis, {})
          }
        ) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(PopoverContent, { align: "start", className: "w-auto min-w-[180px] p-1", children: hidden.map(
          (c, i) => c.to ? /* @__PURE__ */ jsxRuntimeExports.jsx(
            Link,
            {
              to: c.to,
              className: "block rounded-sm px-2 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              children: c.label
            },
            `hd-${i}`
          ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
            "span",
            {
              className: "block px-2 py-1.5 text-sm text-muted-foreground",
              children: c.label
            },
            `hd-${i}`
          )
        ) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(BreadcrumbSeparator, {})
    ] }),
    tailMid.map((c, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(BreadcrumbItem, { children: [
      c.to ? /* @__PURE__ */ jsxRuntimeExports.jsx(BreadcrumbLink, { asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: c.to, children: /* @__PURE__ */ jsxRuntimeExports.jsx(CrumbLabel, { label: c.label, to: c.to }) }) }) : (
        // Intermediate crumb with no link target (e.g. a Theme Options
        // section that isn't itself a page). Render as muted text - NOT
        // BreadcrumbPage - so only the final crumb reads as "current".
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground", children: c.label })
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(BreadcrumbSeparator, {})
    ] }, `tm-${i}`)),
    /* @__PURE__ */ jsxRuntimeExports.jsx(BreadcrumbItem, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(BreadcrumbPage, { children: last.label }) })
  ] }) });
}
function PageHeader({
  title,
  description,
  actions,
  className,
  hint,
  loading = false
}) {
  const crumbs = useBreadcrumbs();
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: cn$1("mb-10", className), children: [
    crumbs.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-6 flex items-center gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(BackButton, { fallbackTo: "/", className: "h-6 px-[7px]" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(PageBreadcrumb, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx(RailToggle, { className: "ml-auto" })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-4", children: [
      loading ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-8 w-64" }),
        description && /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { className: "h-4 w-80" })
      ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "text-2xl font-bold text-foreground leading-tight tracking-tight", children: title }),
        description && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground mt-1", children: description }),
        (hint == null ? void 0 : hint.url) && /* @__PURE__ */ jsxRuntimeExports.jsx(HintLink, { url: hint.url, text: hint.text, className: "mt-2" })
      ] }),
      !loading && actions && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center gap-3", children: actions })
    ] })
  ] });
}
function useCurrentTier() {
  const liteActive = useAppStore((s) => s.availableModules.lite_bridge === true);
  return liteActive ? "lite" : "base";
}
const TIER_VALUE_CLASS = {
  base: "text-foreground",
  lite: "text-emerald-600",
  pro: "text-primary"
};
const TIER_CHECK_CLASS = {
  base: "text-foreground/70",
  lite: "text-emerald-600",
  pro: "text-primary"
};
function Cell({ value, tier }) {
  if (typeof value === "boolean") {
    return value ? /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 15, "aria-hidden": true, className: cn$1("mx-auto shrink-0", TIER_CHECK_CLASS[tier]) }) : /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 14, "aria-hidden": true, className: "mx-auto shrink-0 text-muted-foreground/40" });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: cn$1("text-sm font-medium", TIER_VALUE_CLASS[tier]), children: value });
}
function LiteCta({ state, installUrl }) {
  if (state === "active") {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-muted-foreground", children: __("Installed", "jkd-toolkit") });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "a",
    {
      href: installUrl,
      className: "text-sm font-medium text-primary underline underline-offset-2 hover:decoration-2",
      children: state === "installed" ? __("Activate JKD Theme Companion", "jkd-toolkit") : __("Install JKD Theme Companion", "jkd-toolkit")
    }
  );
}
function TierMatrix({ variant }) {
  const features = useAppStore((s) => s.features);
  const themeBaseName = useAppStore((s) => s.themeBaseName);
  const currentTier = useCurrentTier();
  const lite = useLite();
  const { cta, resolveUrl } = useUpgradeCta();
  const rows = (features ?? []).filter((f) => variant === "compact" ? f.brief : true);
  const upgradeUrl = (cta == null ? void 0 : cta.direct_url) || resolveUrl();
  const price = (cta == null ? void 0 : cta.price) ?? null;
  const proName2 = sprintf(
    /* translators: %s: theme name */
    __("%s Pro", "jkd-toolkit"),
    themeBaseName || __("Theme", "jkd-toolkit")
  );
  const cols = ["base", "lite", "pro"];
  return (
    // Left-aligned, full width. Plan columns are a fixed 200px each; the feature
    // column takes whatever remains.
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-full overflow-x-auto", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("table", { className: "w-full min-w-[640px] table-auto border-separate border-spacing-0 text-sm", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("colgroup", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("col", {}),
        /* @__PURE__ */ jsxRuntimeExports.jsx("col", { className: "w-[200px]" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("col", { className: "w-[200px]" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("col", { className: "w-[200px]" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("thead", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "pb-4" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "px-1.5 pb-4 align-bottom", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-full flex-col gap-2 rounded-lg bg-gray-50 p-3 text-center", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-0.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-foreground", children: __("Free", "jkd-toolkit") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-normal text-muted-foreground", children: __("Free theme", "jkd-toolkit") })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-auto pt-1", children: currentTier === "base" ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: __("Current plan", "jkd-toolkit") }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-5" }) })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "px-1.5 pb-4 align-bottom", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-full flex-col gap-2 rounded-lg bg-gray-50 p-3 text-center", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-0.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-foreground", children: __("JKD Theme Companion", "jkd-toolkit") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-normal text-muted-foreground", children: __("Free companion", "jkd-toolkit") })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-auto pt-1", children: currentTier === "lite" ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: __("Current plan", "jkd-toolkit") }) : /* @__PURE__ */ jsxRuntimeExports.jsx(LiteCta, { state: lite.state, installUrl: lite.installUrl }) })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "px-1.5 pb-4 align-bottom", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-full flex-col gap-2 rounded-lg bg-primary p-3 text-center text-primary-foreground", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-0.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-sm font-semibold", children: [
              proName2,
              price && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-normal opacity-80", children: [
                " (",
                price,
                ")"
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-normal text-primary-foreground/80", children: __("Premium Extension", "jkd-toolkit") })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-auto pt-1", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            Button,
            {
              asChild: !!upgradeUrl,
              size: "sm",
              disabled: !upgradeUrl,
              className: "w-full bg-white text-primary hover:bg-white/90",
              children: upgradeUrl ? /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: upgradeUrl, target: "_blank", rel: "noopener noreferrer", children: __("Upgrade to Pro", "jkd-toolkit") }) : /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: __("Upgrade to Pro", "jkd-toolkit") })
            }
          ) })
        ] }) })
      ] }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("tbody", { children: rows.map((row, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { className: cn$1(idx % 2 === 0 ? "bg-muted/30" : "bg-transparent"), children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-2.5 pl-2 pr-4 font-medium text-foreground/80", children: row.feature }),
        cols.map((key) => /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "px-1.5 py-2.5 text-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Cell, { value: row[key], tier: key }) }, key))
      ] }, idx)) })
    ] }) })
  );
}
function FreeVsProPage() {
  const features = useAppStore((s) => s.features);
  const { cta, resolveUrl } = useUpgradeCta();
  if (!cta) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(Navigate, { to: "/", replace: true });
  }
  const hasRows = (features ?? []).length > 0;
  const upgradeUrl = cta.direct_url || resolveUrl();
  const Icon = resolveIcon(cta.icon || "Crown");
  const message = cta.message || __("Get everything with Pro.", "jkd-toolkit");
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-8", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      PageHeader,
      {
        title: __("Free vs Pro", "jkd-toolkit"),
        description: __(
          "See what comes with the free theme and what you get when you activate a Pro license.",
          "jkd-toolkit"
        )
      }
    ),
    hasRows ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(TierMatrix, { variant: "full" }),
      upgradeUrl && /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          role: "region",
          "aria-label": __("Upgrade to Pro", "jkd-toolkit"),
          className: "jkd-slab [--slab-edge:var(--edge-brand)] flex w-full items-center gap-3 rounded-lg bg-primary px-4 py-2.5 text-sm text-primary-foreground",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { className: "h-4 w-4 shrink-0", "aria-hidden": true }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "flex-1 truncate", children: message }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "a",
              {
                href: upgradeUrl,
                target: "_blank",
                rel: "noopener noreferrer",
                className: "inline-flex h-7 items-center rounded-lg bg-white/15 px-3 text-sm font-medium text-white transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white/60",
                children: cta.label || __("Upgrade to Pro", "jkd-toolkit")
              }
            )
          ]
        }
      )
    ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
      EmptyState,
      {
        description: __(
          "The feature comparison isn't ready yet. Check back soon.",
          "jkd-toolkit"
        )
      }
    )
  ] });
}
const FreeVsProPage$1 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: FreeVsProPage
}, Symbol.toStringTag, { value: "Module" }));
export {
  Accordion as A,
  Button as B,
  Card as C,
  AccordionTrigger as D,
  EmptyState as E,
  FeatureGate as F,
  AccordionContent as G,
  getSubPageScopes as H,
  SCOPE_DASHBOARD as I,
  SCOPE_FONTS as J,
  SCOPE_DEMO_IMPORT as K,
  useActiveSubPage as L,
  BrandHeader as M,
  Toaster as N,
  PageHeader as P,
  RailToggle as R,
  Skeleton as S,
  Tooltip as T,
  __ as _,
  apiFetch as a,
  apiFetchData as b,
  CardContent as c,
  cn$1 as d,
  cva as e,
  useCompanionInstall as f,
  getExtensions as g,
  _x as h,
  isCompanionActive as i,
  _n as j,
  jkdToast as k,
  resolveUpgradeUrl as l,
  TooltipTrigger as m,
  TooltipContent as n,
  CardHeader as o,
  proName as p,
  CardTitle as q,
  resolveIcon as r,
  sprintf as s,
  CardDescription as t,
  useAppStore as u,
  CardFooter as v,
  __vitePreload as w,
  apiFetchRaw as x,
  TooltipProvider as y,
  AccordionItem as z
};
