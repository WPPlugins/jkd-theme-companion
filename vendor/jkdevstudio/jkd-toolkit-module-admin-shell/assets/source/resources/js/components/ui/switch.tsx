"use client"

import * as React from "react"
import { Switch as SwitchPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

function Switch({
  className,
  size = "default",
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & {
  size?: "sm" | "default"
}) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        // The track is a slab like every other control: a 1px border plus a hard
        // bottom edge, tinted brand once it is on. It used to be a bare tinted
        // pill - the one interactive element in the SPA with no edge at all,
        // which read as unstyled next to the inputs and buttons beside it.
        //
        // `p-px` + the slab's 1px border reproduce the 2px gutter the old
        // `border-2 border-transparent` gave the thumb, so the travel distances
        // below are unchanged: default 36 - 2 - 16 = 16px, sm 28 - 2 - 12 = 12px.
        "peer group/switch jkd-slab [--slab-depth:1px] relative inline-flex shrink-0 cursor-pointer items-center rounded-full p-px outline-none",
        "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-ring",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "data-[state=checked]:[--slab-edge:var(--edge-brand)] data-[state=checked]:bg-primary",
        "data-[state=unchecked]:bg-muted",
        "data-[size=default]:h-5 data-[size=default]:w-9 data-[size=sm]:h-4 data-[size=sm]:w-7",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          // Deliberately bare: no edge, no shadow. The thumb is the one part of
          // the switch that is not a surface - it is the moving indicator, and
          // ringing it competed with the track's own edge for the same 20px.
          "pointer-events-none block rounded-full bg-background transition-transform",
          "group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3",
          "data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0",
          "group-data-[size=sm]/switch:data-[state=checked]:translate-x-3"
        )}
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
