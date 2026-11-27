import * as React from "react"
import { Check, Copy } from "lucide-react"
import { __ } from "@wordpress/i18n"

import { Button, type ButtonProps } from "./button"
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip"
import { cn } from "@/lib/utils"
import { copyToClipboard } from "@/lib/clipboard"

interface CopyButtonProps extends Omit<ButtonProps, "children" | "onClick" | "value"> {
  /** Text placed on the clipboard, or a getter for text built on click. */
  value: string | (() => string)
  /** Tooltip + accessible name. Defaults to "Copy". */
  label?: string
  /** Runs after a copy attempt, with its outcome (e.g. a toast). */
  onCopied?: (ok: boolean) => void
  /** Show the label next to the icon (page action rows, where width is free). */
  withLabel?: boolean
}

/**
 * The one copy control in the SPA: icon only, no label. The action is
 * self-evident from the icon, and a labelled button next to a URL field or on
 * top of a code block stole width from the thing being copied. Confirmation is
 * the tick it swaps to for a moment, so a toast is optional.
 */
function CopyButton({
  value,
  label,
  onCopied,
  withLabel = false,
  variant = "dark",
  size = withLabel ? "default" : "icon-sm",
  className,
  ...props
}: CopyButtonProps) {
  const [copied, setCopied] = React.useState(false)
  const timer = React.useRef<number | undefined>(undefined)

  React.useEffect(() => () => window.clearTimeout(timer.current), [])

  const text = label ?? __("Copy", "jkd-toolkit")

  const copy = async () => {
    const ok = await copyToClipboard(typeof value === "function" ? value() : value)
    if (ok) {
      setCopied(true)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 1500)
    }
    onCopied?.(ok)
  }

  const button = (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={copy}
      aria-label={text}
      className={cn("shrink-0", className)}
      {...props}
    >
      {copied ? <Check className="text-emerald-600" aria-hidden /> : <Copy aria-hidden />}
      {withLabel && <span>{copied ? __("Copied", "jkd-toolkit") : text}</span>}
    </Button>
  )

  // A labelled button says what it does; the tooltip would only repeat it.
  if (withLabel) return button

  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent>{copied ? __("Copied", "jkd-toolkit") : text}</TooltipContent>
    </Tooltip>
  )
}

export { CopyButton }
