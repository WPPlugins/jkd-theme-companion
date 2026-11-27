"use client"

import * as React from "react"
import { ToggleGroup as TG } from "radix-ui"

import { cn } from "@/lib/utils"

/**
 * Segmented-control ToggleGroup with a sliding active pill.
 *
 * Built atop Radix ToggleGroup. The active item's white background is NOT
 * painted on the item itself - instead a single absolutely-positioned <span>
 * tracks `[data-state="on"]` and translates+resizes with a CSS transition.
 * That gives the active state a tactile glide between options instead of the
 * instant flicker you get from `data-[state=on]:bg-white`.
 *
 * Use `type="single"` for mutually-exclusive selections (e.g. Fonts Source).
 */

function useActivePillRect(rootRef: React.RefObject<HTMLElement | null>) {
  const [rect, setRect] = React.useState<{ x: number; w: number; visible: boolean }>({
    x: 0,
    w: 0,
    visible: false,
  })

  React.useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return

    const measure = () => {
      const active = root.querySelector<HTMLElement>('[data-state="on"]')
      if (!active) {
        setRect((prev) => (prev.visible ? { ...prev, visible: false } : prev))
        return
      }
      const rootRect   = root.getBoundingClientRect()
      const activeRect = active.getBoundingClientRect()
      // The pill is absolutely positioned, so its containing block is the
      // root's PADDING box (inside the border). getBoundingClientRect().left,
      // however, is the outer border edge - so subtract the border width
      // (clientLeft) or the pill lands 1px too far right (misaligned left start
      // + 1px overshoot on the right item).
      setRect({
        x:       activeRect.left - rootRect.left - root.clientLeft,
        w:       activeRect.width,
        visible: true,
      })
    }

    measure()

    const mutationObserver = new MutationObserver(measure)
    mutationObserver.observe(root, {
      attributes:      true,
      attributeFilter: ["data-state"],
      subtree:         true,
    })

    const resizeObserver = new ResizeObserver(measure)
    resizeObserver.observe(root)
    root.querySelectorAll<HTMLElement>("[data-slot='toggle-group-item']").forEach((el) => {
      resizeObserver.observe(el)
    })

    return () => {
      mutationObserver.disconnect()
      resizeObserver.disconnect()
    }
  }, [rootRef])

  return rect
}

function ToggleGroup({
  className,
  children,
  size = "default",
  ...props
}: React.ComponentProps<typeof TG.Root> & { size?: "default" | "sm" }) {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const pill    = useActivePillRect(rootRef)

  return (
    <TG.Root
      ref={rootRef}
      data-slot="toggle-group"
      data-size={size}
      className={cn(
        "group/tg jkd-slab relative inline-flex items-center gap-1 rounded-lg bg-background p-1",
        "data-[size=sm]:gap-0.5 data-[size=sm]:p-0.5",
        className
      )}
      {...props}
    >
      <span
        aria-hidden
        data-slot="toggle-group-pill"
        className={cn(
          // The active option is the accent, not a white chip on a white track:
          // the selection has to read at a glance.
          "jkd-slab [--slab-depth:1px] [--slab-edge:var(--edge-brand)] pointer-events-none absolute inset-y-1 left-0 rounded-md bg-primary group-data-[size=sm]/tg:inset-y-0.5",
          "transition-[transform,width,opacity] duration-200 ease-out",
          // Initial mount: keep the pill invisible until we've measured the
          // active item, otherwise the first paint shows a flash at x=0/w=0.
          pill.visible ? "opacity-100" : "opacity-0"
        )}
        style={{
          transform: `translateX(${pill.x}px)`,
          width:     pill.w,
        }}
      />
      {children}
    </TG.Root>
  )
}

function ToggleGroupItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof TG.Item>) {
  return (
    <TG.Item
      data-slot="toggle-group-item"
      className={cn(
        // `relative` keeps the item above the sliding pill (which is
        // absolutely positioned at the root level).
        "relative z-10 inline-flex items-center justify-center gap-1.5 rounded-md px-3.5 py-1.5",
        "text-sm font-medium text-gray-600 transition-colors",
        "hover:text-gray-900",
        "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-ring",
        // Text colour only - the background lives on the sliding pill,
        // NOT here. Painting it here would compete with the animation.
        "data-[state=on]:text-primary-foreground data-[state=on]:hover:text-primary-foreground",
        "disabled:pointer-events-none disabled:opacity-50",
        "group-data-[size=sm]/tg:gap-1.5 group-data-[size=sm]/tg:px-2.5 group-data-[size=sm]/tg:py-1 group-data-[size=sm]/tg:text-xs",
        className
      )}
      {...props}
    >
      {children}
    </TG.Item>
  )
}

export { ToggleGroup, ToggleGroupItem }
