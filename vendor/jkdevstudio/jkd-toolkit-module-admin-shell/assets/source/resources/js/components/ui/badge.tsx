import * as React from "react"
import { cva, type VariantProps } from "@/lib/cva"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  // Badges carry the shallowest slab - a 1px edge, tinted to the tone the badge
  // already reads as. The border it adds eats 1px top and bottom under
  // border-box, so the size variants below compensate in height.
  "group/badge jkd-slab [--slab-depth:1px] inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full font-medium whitespace-nowrap focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-ring has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:[--slab-edge:var(--edge-danger)] [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground [--slab-edge:var(--edge-brand)] [a]:hover:bg-primary/80",
        destructive:
          "bg-[var(--badge-error-fill)] text-[var(--badge-error-text)] [--slab-edge:var(--edge-badge-error)]",
        // Ghost and link are text, not surfaces - nothing to raise.
        ghost:
          "border-transparent shadow-none hover:bg-muted hover:text-muted-foreground",
        link: "border-transparent shadow-none text-primary underline-offset-4 hover:underline",
        // Status semantics. Every value comes from the `--badge-*` /
        // `--edge-badge-*` tokens in tokens.css - one hue per tone, three steps
        // down it (fill, text, edge). NOT from the Tailwind ramps: those are
        // deliberately desaturated for prose and chrome, so `blue-100` is a grey
        // box and `blue-700` is near-black, which left the info badge reading as
        // a neutral chip that someone had outlined in blue by mistake.
        success:
          "bg-[var(--badge-success-fill)] text-[var(--badge-success-text)] [--slab-edge:var(--edge-badge-success)]",
        warning:
          "bg-[var(--badge-warning-fill)] text-[var(--badge-warning-text)] [--slab-edge:var(--edge-badge-warning)]",
        info:
          "bg-[var(--badge-info-fill)] text-[var(--badge-info-text)] [--slab-edge:var(--edge-badge-info)]",
        error:
          "bg-[var(--badge-error-fill)] text-[var(--badge-error-text)] [--slab-edge:var(--edge-badge-error)]",
        // A breaking change is a warning with more weight behind it - same warm
        // hue, no second orange palette.
        breaking:
          "bg-[var(--badge-warning-fill)] text-[var(--badge-warning-text)] [--slab-edge:var(--edge-badge-warning)]",
        // Filled tier chip for features the free companion unlocks - solid
        // green so it never reads as a neutral tag next to the filled PRO chip.
        lite:
          "bg-[var(--alert-success-icon)] text-white [--slab-edge:var(--edge-success)]",
        brand:
          "bg-[var(--badge-brand-fill)] text-[var(--badge-brand-text)] [--slab-edge:var(--edge-badge-brand)]",
      },
      size: {
        // Heights absorb the slab's 1px border top and bottom so a badge keeps
        // its previous visual size.
        default: "h-[22px] px-2 py-0.5 text-xs",
        sm: "h-[22px] px-1.5 text-xs",
        lg: "h-[26px] px-2.5 text-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      data-size={size}
      className={cn(badgeVariants({ variant, size }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
