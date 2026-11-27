import * as React from "react"

import { cn } from "@/lib/utils"

interface InputProps extends React.ComponentProps<"input"> {
  /** Project compat alias for `aria-invalid`. */
  invalid?: boolean
}

// `type` defaults to "text" on purpose: the native-control block in reset.css
// (border, height, focus edge) matches on `input[type=...]`, so a typeless
// input rendered as a bare, unstyled field.
function Input({ className, type = "text", invalid, "aria-invalid": ariaInvalid, ...props }: InputProps) {
  return (
    <input
      type={type}
      data-slot="input"
      aria-invalid={ariaInvalid ?? (invalid || undefined)}
      className={cn(
        // Border, bottom edge and focus state come from the native-control
        // block in resources/css/reset.css, not from a class here: WP admin's
        // own `input:focus` rules outrank an unlayered class, so only that
        // !important block reliably holds. Retune by setting the --slab-depth
        // or --slab-edge custom property, not by adding a border or shadow
        // utility. Note that Tailwind scans this comment too, so an example of
        // the arbitrary-property syntax here would emit a junk utility class.
        "h-[35px] w-full min-w-0 rounded-lg bg-transparent px-3 py-1.5 text-sm outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-muted/30 disabled:opacity-50 aria-invalid:[--slab-edge:var(--edge-danger)]",
        className
      )}
      {...props}
    />
  )
}

/**
 * Legacy compatibility export - kept for consumers that compose custom inputs
 * (e.g. password reveal toggles) from a native element. Border and bottom edge
 * are NOT included: the native-control block in reset.css paints those on any
 * input/textarea/select inside the SPA.
 */
export const inputBaseClass =
  "h-[35px] w-full min-w-0 rounded-lg bg-transparent px-3 py-1.5 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:bg-muted/30 disabled:opacity-50"

export { Input }
