import type { CSSProperties } from "react"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CheckIcon, InfoIcon, TriangleAlertIcon, XIcon, Loader2Icon } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * Unified toast surface for the JkdToolkit admin SPA.
 *
 * One toast manager (`jkdToast` in lib/toast.ts) feeds this renderer. The
 * whole toast surface carries the status colour with inverted (light) text -
 * success on the brand accent (--primary, the WP admin accent), error on the
 * destructive colour - so a toast reads as a single solid pill, no border. The
 * glyph sits bare (no boxed wrapper), a touch larger and dimmed, so the colour
 * and copy lead.
 *
 * Surface styles are pinned with Tailwind utilities so the look is identical
 * wherever sonner portals the toast (body vs SPA root).
 */

const TOAST_BASE = cn(
  "cn-toast group/toast flex items-center gap-3 rounded-lg px-4 py-3 text-sm shadow-lg",
  // A white ring separates stacked toasts from each other (and from any
  // same-colour toast directly beneath); it sits outside the solid status fill.
  "ring-1 ring-white/90"
)

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      // Toasts are a single solid status pill - NO border, only background.
      // Sonner draws a 1px border from its injected runtime CSS
      // (`var(--normal-border)`); neutralise it at the source.
      style={{ '--normal-border': 'transparent' } as CSSProperties}
      icons={{
        success: <CheckIcon className="size-5 opacity-80" />,
        info:    <InfoIcon className="size-5 opacity-80" />,
        warning: <TriangleAlertIcon className="size-5 opacity-80" />,
        error:   <XIcon className="size-5 opacity-80" />,
        loading: <Loader2Icon className="size-5 opacity-80 animate-spin" />,
      }}
      toastOptions={{
        classNames: {
          // Base owns layout only; the per-type class owns the colour so there
          // is never a background-utility conflict on the same element.
          toast:       TOAST_BASE,
          title:       "text-sm font-medium leading-tight",
          description: "text-xs leading-snug text-current opacity-80",
          actionButton: "text-xs font-medium",
          cancelButton: "text-xs opacity-80",
          success: "bg-primary text-primary-foreground",
          error:   "bg-destructive text-destructive-foreground",
          warning: "bg-amber-500 text-white",
          info:    "bg-sky-500 text-white",
          loading: "bg-popover text-popover-foreground",
          default: "bg-popover text-popover-foreground",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
