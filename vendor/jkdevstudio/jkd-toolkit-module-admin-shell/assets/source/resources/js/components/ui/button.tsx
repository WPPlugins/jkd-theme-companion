import * as React from "react"
import { cva, type VariantProps } from "@/lib/cva"
import { Slot } from "radix-ui"
import { Loader2, type LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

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
        default:
          "jkd-slab jkd-slab-lift [--slab-edge:var(--edge-brand)] bg-primary text-primary-foreground",
        // Project alias kept so legacy consumers using `variant="primary"` work.
        primary:
          "jkd-slab jkd-slab-lift [--slab-edge:var(--edge-brand)] bg-primary text-primary-foreground",
        // `brand` was the explicit brand-teal variant - same role as primary now.
        brand:
          "jkd-slab jkd-slab-lift [--slab-edge:var(--edge-brand)] bg-primary text-primary-foreground",
        // No slab variant changes colour on hover - `.jkd-slab-lift` lifts the
        // surface and grows the edge, and that is the whole hover. A wash under
        // the cursor read as a second, heavier button dropping in. The open
        // state still fills, since that is a held state and needs to survive
        // the pointer leaving.
        // A trigger that reads as an input (the sidebar search box), never an action. Actions are primary or dark.
        field:
          "jkd-slab jkd-slab-lift bg-background text-secondary-foreground aria-expanded:bg-muted",
        // Filled dark: the neutral action next to an accent one. A white button
        // with a grey border read as disabled. Fill and edge come from tokens.css
        // (`--btn-dark-fill` / `--edge-dark`) so the hard edge stays visible.
        dark:
          "jkd-slab jkd-slab-lift [--slab-edge:var(--edge-dark)] bg-[var(--btn-dark-fill)] text-background",
        // Ghost is a bare hover surface, not a raised one - no slab.
        ghost:
          "transition-colors hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        // Destructive variants override the focus outline to match their own
        // colour - a red button gets a red outline, not the neutral accent one.
        destructive:
          "jkd-slab jkd-slab-lift [--slab-edge:var(--edge-danger)] bg-destructive text-destructive-foreground focus-visible:outline-destructive",
        "danger-soft":
          "jkd-slab jkd-slab-lift [--slab-edge:var(--edge-alert-error)] bg-[var(--btn-danger-soft-fill)] text-[var(--alert-error-title)] focus-visible:outline-destructive",
        // Tone-matched soft buttons for actions INSIDE an Alert. Fill, edge and
        // label all come from that alert's OWN `--alert-*` / `--edge-alert-*`
        // set, so the button is the same hue as the panel under it and as the
        // border around it. They used to mix a Tailwind ramp fill (`amber-100`)
        // with an edge token derived from stock Tailwind - and since the ramps
        // are desaturated here, the button ended up one colour and its own
        // decoration another.
        "info-soft":
          "jkd-slab jkd-slab-lift [--slab-edge:var(--edge-alert-info)] bg-[var(--btn-info-soft-fill)] text-[var(--alert-info-title)] focus-visible:outline-[var(--alert-info-icon)]",
        "warning-soft":
          "jkd-slab jkd-slab-lift [--slab-edge:var(--edge-alert-warning)] bg-[var(--btn-warning-soft-fill)] text-[var(--alert-warning-title)] focus-visible:outline-[var(--alert-warning-icon)]",
        "success-soft":
          "jkd-slab jkd-slab-lift [--slab-edge:var(--edge-alert-success)] bg-[var(--btn-success-soft-fill)] text-[var(--alert-success-title)] focus-visible:outline-[var(--alert-success-icon)]",
        // A text link is not a pressable surface - flat, and no nudge.
        link: "transition-colors text-primary underline-offset-4 hover:underline",
      },
      size: {
        // Canonical 3-size scale: XS 28 / SM 32 / MD 36 (px). `default` is an
        // alias of `md`. There is deliberately NO size above 36: with the slab's
        // 3px edge under it a 40px button read as a block, not a control.
        default:
          "h-9 gap-2 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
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
        "icon-sm": "size-8 rounded-lg [--slab-depth:2px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ComponentProps<"button">,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  /** Project compat: Lucide icon component rendered on the left side. */
  iconLeft?: LucideIcon
  /** Project compat: Lucide icon component rendered on the right side. */
  iconRight?: LucideIcon
  /** Project compat: when true, swaps content for a spinner and disables. */
  loading?: boolean
  /** Optional label rendered next to the spinner when loading. */
  loadingText?: React.ReactNode
}

// forwardRef: React 18 strips `ref` from a plain function component's props,
// so a Radix trigger (`<TooltipTrigger asChild><Button>`) never got the DOM node
// it positions against - the tooltip opened off screen at translate(0, -200%).
const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button({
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
}, ref) {
  // asChild: Radix Slot needs a SINGLE element child. Wrapping `children` in a
  // fragment (for the icon slots below) makes Slot clone the *Fragment*, which
  // silently drops className / data-* / onClick - leaving the wrapped element
  // (e.g. an <a>) completely UNSTYLED. So with asChild we forward the child
  // element directly and let callers compose any icons inside it. Icon props
  // and the loading state apply to the plain <button> path only.
  if (asChild) {
    return (
      <Slot.Root
        ref={ref}
        data-slot="button"
        data-variant={variant}
        data-size={size}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      >
        {children}
      </Slot.Root>
    )
  }

  const content = (
    <>
      {IconLeft && <IconLeft data-icon="inline-start" aria-hidden="true" />}
      {children}
      {IconRight && <IconRight data-icon="inline-end" aria-hidden="true" />}
    </>
  )

  return (
    <button
      ref={ref}
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-loading={loading || undefined}
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ variant, size, className }))}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        // Both states stack in ONE grid cell, so the button is as wide as the
        // WIDER of them and the variant's own padding still applies. An
        // absolutely positioned overlay used to sit edge to edge, which pushed a
        // long loading label ("Writing...") flush against the button's sides.
        <span className="grid items-center">
          <span className="invisible col-start-1 row-start-1 inline-flex items-center justify-center gap-2">{content}</span>
          <span className="col-start-1 row-start-1 inline-flex items-center justify-center gap-2">
            <Loader2 className="animate-spin" data-icon="inline-start" aria-hidden="true" />
            {loadingText}
          </span>
        </span>
      ) : (
        content
      )}
    </button>
  )
})

export { Button, buttonVariants }
