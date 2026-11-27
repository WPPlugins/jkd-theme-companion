import * as React from "react"
import { cn } from "@/lib/utils"

export interface ProgressProps extends React.ComponentProps<"div"> {
  /** Current value (0-max). Clamped automatically. */
  value: number
  /** Maximum value. Defaults to 100. */
  max?: number
  /** Visual tone of the filled track. */
  tone?: "default" | "success" | "warning" | "destructive"
}

const toneClass: Record<NonNullable<ProgressProps["tone"]>, string> = {
  default: "bg-foreground/70",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  destructive: "bg-destructive",
}

function Progress({
  value,
  max = 100,
  tone = "default",
  className,
  ...props
}: ProgressProps) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      data-slot="progress"
      className={cn(
        "relative h-1.5 w-full overflow-hidden rounded-full bg-muted",
        className,
      )}
      {...props}
    >
      <div
        className={cn(
          "h-full rounded-full progress-bar",
          toneClass[tone],
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

export { Progress }
