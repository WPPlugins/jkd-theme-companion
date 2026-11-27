import { Monitor, Laptop, Tablet, Smartphone, ChevronDown } from 'lucide-react';
import type { Breakpoint } from '@packages/module-theme-options/resources/js/useThemeOptions';
import { CORE_BREAKPOINTS } from '../../../utils/responsive';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '../../ui/dropdown-menu';
import { cn } from '../../../lib/utils';

interface BreakpointPickerProps {
  active: Breakpoint;
  onChange: (bp: Breakpoint) => void;
  /** Which breakpoints to offer, in cascade order. Defaults to the core three. */
  breakpoints?: Breakpoint[];
}

/**
 * Label, glyph and the widest screen each breakpoint still applies to. `max`
 * mirrors the PHP `Breakpoints::MEDIA` max-widths; desktop is the unqualified
 * base block, so it has no ceiling.
 */
const META: Record<Breakpoint, { label: string; Icon: typeof Monitor; max: number | null }> = {
  desktop: { label: 'Desktop', Icon: Monitor, max: null },
  laptop: { label: 'Laptop', Icon: Laptop, max: 1280 },
  tablet: { label: 'Tablet', Icon: Tablet, max: 1024 },
  tablet_portrait: { label: 'Tablet portrait', Icon: Tablet, max: 768 },
  mobile: { label: 'Mobile', Icon: Smartphone, max: 640 },
};

/**
 * The screen widths a breakpoint actually covers, given the exact set the control
 * authors. The floor comes from the NEXT narrower entry in that set, not from the
 * full breakpoint list - a control that skips a breakpoint hands its widths to the
 * one above, and the label has to say so.
 */
function widthRange(id: Breakpoint, index: number, list: Breakpoint[]): string {
  const narrower = list[index + 1];
  const min = narrower ? (META[narrower].max as number) + 1 : null;
  const max = META[id].max;

  if (max === null) return min === null ? 'Any width' : `${min}px and up`;
  if (min === null) return `Up to ${max}px`;
  return `${min} - ${max}px`;
}

/**
 * Breakpoint switcher for a responsive control. The trigger carries only the
 * breakpoint's name, so the control header stays readable; the widths each one
 * covers live in the dropdown, where they are being chosen between.
 */
export function BreakpointPicker({ active, onChange, breakpoints = CORE_BREAKPOINTS }: BreakpointPickerProps) {
  // The two tablet breakpoints share one glyph and are told apart by orientation -
  // 1024 lying down, 768 standing up, which is what the widths actually mean. The
  // rotation only appears when both entries do; on its own the tablet keeps the
  // upright glyph it has always had.
  const bothTablets = breakpoints.includes('tablet_portrait');
  const { label: activeLabel, Icon: ActiveIcon } = META[active];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Breakpoint: ${activeLabel}`}
        className={cn(
          // Focus is an outline: `ring-*` compiles to box-shadow and would
          // replace the trigger's own bottom edge.
          'jkd-slab jkd-slab-lift [--slab-depth:1px] [--slab-edge:var(--edge-soft)]',
          'inline-flex h-8 items-center gap-1.5 rounded-lg bg-background px-2.5 text-sm text-foreground',
          'focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-ring'
        )}
      >
        <ActiveIcon size={16} className={bothTablets && active === 'tablet' ? 'rotate-90' : undefined} />
        <span>{activeLabel}</span>
        <ChevronDown size={14} className="text-muted-foreground" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-auto min-w-56">
        <DropdownMenuRadioGroup value={active} onValueChange={(v) => onChange(v as Breakpoint)}>
          {breakpoints.map((id, index) => {
            const { label, Icon } = META[id];
            return (
              <DropdownMenuRadioItem key={id} value={id}>
                <Icon size={14} className={bothTablets && id === 'tablet' ? 'rotate-90' : undefined} />
                <span>{label}</span>
                <span className="ml-auto pl-4 text-xs text-muted-foreground">
                  {widthRange(id, index, breakpoints)}
                </span>
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
