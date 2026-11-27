import * as React from "react"
import { cva, type VariantProps } from "@/lib/cva"
import { X, type LucideIcon } from "lucide-react"
import { __ } from "@wordpress/i18n"

import { cn } from "@/lib/utils"

const alertVariants = cva(
  // A link inside an alert - a `link` button or a plain anchor - inherits the
  // alert's tone instead of the brand accent: an indigo link on an orange panel
  // reads as a piece of another UI that landed there. Underline carries the
  // affordance instead of colour - and it is ALWAYS on, for a `link` button and
  // a plain anchor alike, so two links in the same alert never read as two
  // different kinds of thing.
  //
  // With an icon the alert is a two-column grid, so EVERY direct child sits in
  // column 2 and the icon alone holds column 1. Without that rule anything other
  // than the title/description - a link button, a bare <p> - fell into the icon
  // column on its own row and hung off the left edge of the text.
  "group/alert jkd-slab relative grid w-full gap-0.5 rounded-lg px-3.5 py-3 text-left text-sm [&_[data-slot=button][data-variant=link]]:text-inherit [&_[data-slot=button][data-variant=link]]:underline [&_[data-slot=button][data-variant=link]]:underline-offset-3 [&_[data-slot=button][data-variant=link]]:hover:opacity-75 [&_a:not([data-slot=button])]:text-inherit [&_a:not([data-slot=button])]:underline [&_a:not([data-slot=button])]:underline-offset-3 [&_a:not([data-slot=button])]:hover:opacity-75 has-data-[slot=alert-action]:relative has-data-[slot=alert-action]:pr-18 has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2 has-[>svg]:*:col-start-2 *:[svg]:col-start-1 *:[svg]:row-start-1 *:[svg]:self-start *:[svg]:text-current *:[svg:not([class*='size-'])]:size-5",
  {
    variants: {
      // Every alert carries the slab - a border plus a hard bottom edge - and one
      // tone runs through the whole surface: a light tinted fill, an edge in the
      // same hue, a saturated icon, and prose in the two darkest steps. Set the
      // edge with `--slab-edge`; never add a `border-*` utility, it would beat
      // the slab.
      //
      // Every value comes from the `--alert-*` / `--edge-alert-*` tokens in
      // tokens.css, NOT from the Tailwind ramps. Those ramps are desaturated on
      // purpose (`blue-100` is a slate blue), which gave the alert a grey-blue
      // ground, and the `-500`/`-600` edge that went with it was so dark that
      // the border and the hard edge read as shadow instead of as the tone.
      // Retune an alert in tokens.css - one hue, four steps - not here.
      //
      // Hierarchy lives in the STEPS within one hue - icon, title, body - not in
      // refusing to tint the prose. That is what keeps an alert from reading as
      // one flat block while still reading as one surface.
      variant: {
        default: "bg-card text-card-foreground",
        destructive:
          "bg-[var(--alert-error-fill)] text-[var(--alert-error-text)] [--slab-edge:var(--edge-alert-error)] *:[svg]:text-[var(--alert-error-icon)] *:data-[slot=alert-title]:text-[var(--alert-error-title)] *:data-[slot=alert-description]:text-[var(--alert-error-text)]",
        success:
          "bg-[var(--alert-success-fill)] text-[var(--alert-success-text)] [--slab-edge:var(--edge-alert-success)] *:[svg]:text-[var(--alert-success-icon)] *:data-[slot=alert-title]:text-[var(--alert-success-title)] *:data-[slot=alert-description]:text-[var(--alert-success-text)]",
        warning:
          "bg-[var(--alert-warning-fill)] text-[var(--alert-warning-text)] [--slab-edge:var(--edge-alert-warning)] *:[svg]:text-[var(--alert-warning-icon)] *:data-[slot=alert-title]:text-[var(--alert-warning-title)] *:data-[slot=alert-description]:text-[var(--alert-warning-text)]",
        info: "bg-[var(--alert-info-fill)] text-[var(--alert-info-text)] [--slab-edge:var(--edge-alert-info)] *:[svg]:text-[var(--alert-info-icon)] *:data-[slot=alert-title]:text-[var(--alert-info-title)] *:data-[slot=alert-description]:text-[var(--alert-info-text)]",
        brand:
          "bg-[var(--alert-brand-fill)] text-[var(--alert-brand-text)] [--slab-edge:var(--edge-alert-brand)] *:[svg]:text-[var(--alert-brand-icon)] *:data-[slot=alert-title]:text-[var(--alert-brand-title)] *:data-[slot=alert-description]:text-[var(--alert-brand-text)]",
        error:
          "bg-[var(--alert-error-fill)] text-[var(--alert-error-text)] [--slab-edge:var(--edge-alert-error)] *:[svg]:text-[var(--alert-error-icon)] *:data-[slot=alert-title]:text-[var(--alert-error-title)] *:data-[slot=alert-description]:text-[var(--alert-error-text)]",
        neutral:
          "bg-muted text-foreground [--slab-edge:var(--edge-alert-neutral)] *:[svg]:text-muted-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

interface AlertProps
  extends React.ComponentProps<"div">,
    VariantProps<typeof alertVariants> {
  /** Legacy compat - when set, renders the given Lucide icon on the left. */
  icon?: LucideIcon
  /** Legacy compat - adds a close button on the right. */
  dismissable?: boolean
  /** Called when the user clicks the close button. */
  onDismiss?: () => void
}

function Alert({
  className,
  variant,
  icon: Icon,
  dismissable = false,
  onDismiss,
  children,
  ...props
}: AlertProps) {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    >
      {Icon && <Icon aria-hidden="true" />}
      {children}
      {dismissable && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={__('Dismiss', 'jkd-toolkit')}
          className="absolute top-1.5 right-2 inline-flex h-6 w-6 items-center justify-center rounded-lg text-current/70 hover:text-current hover:bg-current/10 focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-ring"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  )
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-title"
      className={cn(
        "font-medium group-has-[>svg]/alert:col-start-2",
        className
      )}
      {...props}
    />
  )
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        "text-sm text-balance text-muted-foreground group-has-[>svg]/alert:col-start-2 md:text-pretty [&_p:not(:last-child)]:mb-4",
        className
      )}
      {...props}
    />
  )
}

function AlertAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-action"
      className={cn("absolute top-2 right-2", className)}
      {...props}
    />
  )
}

export { Alert, AlertTitle, AlertDescription, AlertAction }
