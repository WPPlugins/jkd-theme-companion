import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';

interface HeadingControlProps {
  control: ControlDef;
}

/**
 * A value-less decorative heading rendered inside a field group to separate
 * distinct BLOCKS of settings within a single group. Stores nothing (never
 * reports a value back) and honours the control's `condition` (evaluated by
 * ControlRenderer before this renders), so a whole sub-section can show/hide
 * reactively like any other field.
 *
 * It draws a FULL-BLEED top rule (`-mx-6` cancels the card's `px-6` padding, the
 * card's `overflow-hidden` clips it to the rounded edges) that reads as a group
 * divider - suppressed on the first field so a block that opens with a heading
 * gets no stray line. It carries NO bottom border of its own: the following
 * control row's `border-t` is cancelled in ControlsSection (via the
 * `jkd-to-heading` marker) so nothing hugs the title from below.
 */
export function HeadingControl({ control }: HeadingControlProps) {
  return (
    <div className="jkd-to-heading -mx-6 border-t border-border px-6 pt-5 pb-3 first:border-t-0 first:pt-1">
      {control.label && (
        <h4 className="text-sm font-normal text-foreground opacity-70">{control.label}</h4>
      )}
      {control.description && (
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          {control.description}
        </p>
      )}
    </div>
  );
}
