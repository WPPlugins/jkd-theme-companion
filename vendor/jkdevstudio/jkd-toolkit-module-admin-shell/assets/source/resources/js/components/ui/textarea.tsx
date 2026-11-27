import * as React from "react"

import { cn } from "@/lib/utils"

interface TextareaProps extends React.ComponentProps<"textarea"> {
  /** Project compat alias for `aria-invalid`. */
  invalid?: boolean
}

function Textarea({ className, invalid, "aria-invalid": ariaInvalid, ...props }: TextareaProps) {
  return (
    <textarea
      data-slot="textarea"
      aria-invalid={ariaInvalid ?? (invalid || undefined)}
      className={cn(
        // Border, bottom edge and focus state come from the native-control block
        // in resources/css/reset.css - see the note in input.tsx.
        "flex min-h-[88px] w-full rounded-lg bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:bg-muted/30 disabled:opacity-50 aria-invalid:[--slab-edge:var(--edge-danger)] resize-y",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
