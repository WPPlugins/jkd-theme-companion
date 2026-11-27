import * as React from 'react';
import { Tabs as TabsPrimitive } from 'radix-ui';

import { cn } from '@/lib/utils';

function Tabs({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn('flex flex-col gap-4', className)}
      {...props}
    />
  );
}

function TabsList({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn(
        'inline-flex items-center gap-1 border-b border-border',
        className
      )}
      {...props}
    />
  );
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        'relative inline-flex items-center justify-center gap-2 whitespace-nowrap px-4 py-2.5 text-sm font-medium text-muted-foreground',
        'transition-colors hover:text-foreground',
        // The keyboard focus ring belongs HERE, on the control, not on the panel
        // below. `focus-visible` is what makes it safe: the ring that used to
        // hang around after a click or Escape came from plain `:focus`, which
        // fires for the mouse too.
        'outline-none focus-visible:ring-2 focus-visible:ring-ring/40 rounded-t-md',
        'disabled:pointer-events-none disabled:opacity-50',
        'data-[state=active]:text-brand',
        'after:absolute after:left-0 after:right-0 after:bottom-[-1px] after:h-[2px] after:bg-transparent',
        'data-[state=active]:after:bg-brand',
        className
      )}
      {...props}
    />
  );
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      // No ring. Radix gives the panel tabIndex=0, so tabbing off the trigger
      // landed on it and drew a 2px ring around the WHOLE panel - which spans
      // the content column, while the card inside it is capped much narrower.
      // The result read as an outline that had come loose from its card, on
      // every tabbed page in the admin. The panel is not a control and its ring
      // said nothing actionable; the trigger above now carries the indicator.
      className={cn('outline-none', className)}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
