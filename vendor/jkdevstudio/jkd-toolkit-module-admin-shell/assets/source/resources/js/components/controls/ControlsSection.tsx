import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardAction } from '../ui/card';
import { HintLink } from '../ui/hint-link';
import { ControlRenderer } from './ControlRenderer';
import { evaluateCondition } from '../../utils/conditions';
import { BreakpointSyncContext, type BreakpointSync } from './shared/useSyncedBreakpoint';
import type { ControlDef, Group } from '@packages/module-theme-options/resources/js/useThemeOptions';

const DECORATIVE_TYPES = ['heading', 'notice'];

interface GroupSectionProps {
  group: Group;
  values: Record<string, unknown>;
  onChange: (id: string, value: unknown) => void;
}

/**
 * Renders the controls inside a single Theme Options group.
 *
 * `values` is forwarded to each ControlRenderer as `allValues` so controls can
 * evaluate their `condition` against any other field in the same section.
 */
export function ControlsSection({ group, values, onChange }: GroupSectionProps) {
  const hidden = hiddenDecorativeIds(group.controls ?? [], values);
  // A breakpoint picked on one control moves every control in this group to it.
  // The state lives here, so the page keying this section by group resets it.
  const [pick, setPickState] = useState<BreakpointSync['pick']>(null);
  const sync: BreakpointSync = { pick, setPick: (bp) => setPickState((p) => ({ bp, n: (p?.n ?? 0) + 1 })) };

  return (
    <BreakpointSyncContext.Provider value={sync}>
      <Card className="gap-5">
        <CardHeader className="px-6">
          <CardTitle>{group.label}</CardTitle>
          {group.hint_url && (
            <CardAction>
              <HintLink url={group.hint_url} text={group.hint_text} />
            </CardAction>
          )}
        </CardHeader>
        <CardContent className="py-0 px-6 [&_.jkd-to-heading+div]:border-t-0">
          {group.controls.map((control) =>
            hidden.has(control.id) ? null : (
            <ControlRenderer
              key={control.id}
              control={control}
              value={values[control.id] ?? control.default}
              onChange={(value) => onChange(control.id, value)}
              allValues={values}
            />
            ),
          )}
        </CardContent>
      </Card>
    </BreakpointSyncContext.Provider>
  );
}

/**
 * Ids of the decorative controls (heading / notice) that must not render because
 * the block they title is empty.
 *
 * A `heading` opens a "run" - itself plus every control up to the next heading.
 * The heading only exists to title that run, so once every real control in it is
 * hidden by its own condition, the heading is a title over nothing. The notices
 * inside the run go with it. A run with no real controls at all is left alone:
 * a heading + notice pair is a deliberate standalone block, not an empty one.
 *
 * The same rule already applies one level up, per group, in ThemeOptionsPage.
 */
function hiddenDecorativeIds(controls: ControlDef[], values: Record<string, unknown>): Set<string> {
  const hidden = new Set<string>();

  for (let i = 0; i < controls.length; i++) {
    if (controls[i].type !== 'heading') continue;

    const run: ControlDef[] = [controls[i]];
    let j = i + 1;
    for (; j < controls.length && controls[j].type !== 'heading'; j++) {
      run.push(controls[j]);
    }

    const real = run.filter((c) => !DECORATIVE_TYPES.includes(c.type));
    if (real.length > 0 && real.every((c) => !evaluateCondition(c.condition, values))) {
      run.filter((c) => DECORATIVE_TYPES.includes(c.type)).forEach((c) => hidden.add(c.id));
    }

    i = j - 1;
  }

  return hidden;
}
