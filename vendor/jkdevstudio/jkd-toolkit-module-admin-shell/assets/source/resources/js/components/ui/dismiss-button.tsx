import { X } from "lucide-react"
import { __ } from "@wordpress/i18n"

import { Button } from "@/components/ui/button"

function DismissButton({
  onClick,
  className,
  label,
}: {
  onClick: () => void
  className?: string
  label?: string
}) {
  const text = label ?? __("Dismiss", "jkd-toolkit")
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      aria-label={text}
      title={text}
      onClick={onClick}
      className={className}
    >
      <X aria-hidden />
    </Button>
  )
}

export { DismissButton }
