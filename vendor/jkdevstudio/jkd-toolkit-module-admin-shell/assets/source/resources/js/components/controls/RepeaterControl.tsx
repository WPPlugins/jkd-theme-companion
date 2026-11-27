import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { restrictToVerticalAxis, restrictToParentElement } from '@dnd-kit/modifiers';
import { ChevronDown, ChevronUp, Plus, Trash2, GripVertical, Link as LinkIcon } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import type { ControlDef, ControlType, Condition } from '@packages/module-theme-options/resources/js/useThemeOptions';
import { evaluateCondition } from '../../utils/conditions';
import { TextControl } from './TextControl';
import { TextareaControl } from './TextareaControl';
import { ColorControl } from './ColorControl';
import { ImageControl } from './ImageControl';
import { ToggleControl } from './ToggleControl';
import { SelectControl } from './SelectControl';
import { NumberControl } from './NumberControl';
import { MultiSelectControl } from './MultiSelectControl';
import { Select2Control } from './Select2Control';
import { IconPickerControl } from './IconPickerControl';
import { DateControl } from './DateControl';
import { cn } from '../../lib/utils';

interface RepeaterControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

interface FieldSchema {
  id: string;
  type: ControlType;
  label?: string;
  description?: string;
  default?: unknown;
  choices?: Record<string, string>;
  extra?: Record<string, unknown>;
  condition?: Condition | null;
}

type Row = Record<string, unknown>;

/** Stable per-row identifier stored under a non-conflicting key. Stripped before propagating to onChange. */
const DND_ID_KEY = '__dnd_id';

const ALLOWED_INNER_TYPES: ControlType[] = [
  'text',
  'textarea',
  'color',
  'image',
  'toggle',
  'select',
  'number',
  'url',
  'date',
  'icon_picker',
  // Multi-value row fields. They have to be in this set rather than fall
  // through: an unlisted type is stored as text, which for an array means
  // destroying it.
  'multi_select',
  // The searchable picker, in a row. `multi_select` draws every option, which is
  // a checkbox list of 157 tags where the top-level field is chips + a search box.
  'select2',
];

/**
 * A row `url` stores a PLAIN string, not the `{ url, is_external, nofollow }`
 * object the top-level UrlControl writes - that is the shape RepeaterSanitizer
 * stores and the shape the Custom Fields metabox and the Customizer rows already
 * post. So the row renders its own single input instead of reusing UrlControl.
 */
function RepeaterUrlInput({
  value,
  onChange,
}: {
  value: unknown;
  onChange: (next: unknown) => void;
}) {
  return (
    <div className="relative">
      <LinkIcon
        size={14}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 z-10 text-muted-foreground"
      />
      <Input
        type="url"
        inputMode="url"
        placeholder="https://"
        value={typeof value === 'string' ? value : ''}
        onChange={(e) => onChange(e.target.value)}
        className="pl-9"
      />
    </div>
  );
}

function buildSyntheticControl(field: FieldSchema): ControlDef {
  return {
    id: field.id,
    type: field.type,
    label: field.label ?? field.id,
    description: field.description ?? '',
    default: field.default ?? '',
    choices: field.choices ?? {},
    min: null,
    max: null,
    step: null,
    sensitive: false,
    output: [],
    condition: field.condition ?? null,
    responsive: false,
    units: null,
    selector: null,
    extra: field.extra ?? {},
  };
}

function renderInner(
  field: FieldSchema,
  value: unknown,
  onChange: (next: unknown) => void,
) {
  const synthetic = buildSyntheticControl(field);

  if (!ALLOWED_INNER_TYPES.includes(field.type)) {
    return (
      <span className="text-sm text-muted-foreground">
        Inner type "{field.type}" is not allowed inside a repeater.
      </span>
    );
  }

  switch (field.type) {
    case 'text':
      return <TextControl value={value} onChange={onChange} control={synthetic} />;
    case 'textarea':
      return <TextareaControl value={value} onChange={onChange} control={synthetic} />;
    case 'color':
      return <ColorControl value={value} onChange={onChange} control={synthetic} />;
    case 'image':
      return <ImageControl value={value} onChange={onChange} control={synthetic} />;
    case 'toggle':
      return <ToggleControl value={value} onChange={onChange} control={synthetic} />;
    case 'select':
      return <SelectControl value={value} onChange={onChange} control={synthetic} />;
    case 'number':
      return <NumberControl value={value} onChange={onChange} control={synthetic} />;
    case 'url':
      return <RepeaterUrlInput value={value} onChange={onChange} />;
    case 'date':
      return <DateControl value={value} onChange={onChange} control={synthetic} />;
    case 'icon_picker':
      return <IconPickerControl value={value} onChange={onChange} control={synthetic} />;
    case 'multi_select':
      return <MultiSelectControl value={value} onChange={onChange} control={synthetic} />;
    case 'select2':
      return <Select2Control value={value} onChange={onChange} control={synthetic} />;
    default:
      return null;
  }
}

function interpolateRowLabel(
  template: string | undefined,
  row: Row,
  index: number,
): string {
  if (!template) return `Item ${index + 1}`;
  const out = template.replace(/\{(\w+)\}/g, (_match, key) => {
    const v = row[key];
    if (v === undefined || v === null || v === '') return '';
    return typeof v === 'object' ? JSON.stringify(v) : String(v);
  });
  return out.trim() === '' ? `Item ${index + 1}` : out;
}

/** Assign stable dnd ids to rows that don't have them yet. */
function ensureDndIds(rows: Row[]): Row[] {
  let counter = Date.now();
  return rows.map((row) => {
    if (typeof row[DND_ID_KEY] === 'string' && row[DND_ID_KEY] !== '') {
      return row;
    }
    return { ...row, [DND_ID_KEY]: String(++counter) };
  });
}

/** Strip transient dnd ids before propagating to onChange. */
function stripDndIds(rows: Row[]): Row[] {
  return rows.map((row) => {
    const next = { ...row };
    delete next[DND_ID_KEY];
    return next;
  });
}

// ---------------------------------------------------------------------------
// SortableRepeaterRow - a single draggable row.
// ---------------------------------------------------------------------------

interface SortableRowProps {
  dndId: string;
  row: Row;
  index: number;
  totalRows: number;
  fields: FieldSchema[];
  labelTemplate: string | undefined;
  canRemove: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onUpdate: (fieldId: string, fieldValue: unknown) => void;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
}

function SortableRepeaterRow({
  dndId,
  row,
  index,
  totalRows,
  fields,
  labelTemplate,
  canRemove,
  isExpanded,
  onToggleExpand,
  onUpdate,
  onRemove,
  onMove,
}: SortableRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: dndId });

  // dnd-kit drives the drag via this inline `transform` (a translate that
  // follows the pointer). The drag-time scale-up MUST be composed into the same
  // Translate-only transform (no scale): scaling the dragged row made it balloon
  // or, combined with the height changes during reorder, squish to a sliver. A
  // fixed `width: 100%` keeps the row at its natural width while lifted, and the
  // DndContext modifiers constrain motion to the vertical axis inside the list.
  const baseTransform = CSS.Transform.toString(transform);
  const style: React.CSSProperties = {
    transform: baseTransform,
    transition,
    width: '100%',
    zIndex: isDragging ? 10 : undefined,
  };

  const label = interpolateRowLabel(labelTemplate, row, index);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        // A transparent border holds the layout steady; it only becomes visible
        // (neutral border) while the row is expanded, framing the open editor.
        'w-full rounded-lg bg-card overflow-hidden border border-transparent transition-colors',
        isExpanded && 'border-border',
        isDragging && 'shadow-lg',
      )}
    >
      <div
        className={cn(
          'flex items-center gap-1 px-2 py-1.5 bg-gray-50',
          isExpanded && 'border-b border-border',
        )}
      >
        <button
          type="button"
          className="inline-flex h-7 w-5 items-center justify-center text-muted-foreground opacity-50 hover:text-foreground hover:opacity-100 cursor-grab active:cursor-grabbing touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          aria-label="Drag to reorder"
          {...attributes}
          {...listeners}
        >
          <GripVertical size={12} />
        </button>

        <button
          type="button"
          onClick={onToggleExpand}
          className="flex-1 flex items-center gap-2 text-left text-sm text-foreground hover:text-primary py-1 px-2 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          {isExpanded ? (
            <ChevronUp size={14} className="text-muted-foreground" />
          ) : (
            <ChevronDown size={14} className="text-muted-foreground" />
          )}
          <span className="font-medium">{label}</span>
        </button>

        <div className="flex items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            aria-label="Move up"
            className="hover:bg-gray-50"
          >
            <ChevronUp className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => onMove(1)}
            disabled={index === totalRows - 1}
            aria-label="Move down"
            className="hover:bg-gray-50"
          >
            <ChevronDown className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={onRemove}
            disabled={!canRemove}
            aria-label="Remove"
            className="hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>

      {isExpanded && (
        <div className="px-3 py-3 flex flex-col gap-3">
          {fields
            .filter((field) => evaluateCondition(field.condition, row))
            .map((field) => (
            <div key={field.id} className="grid grid-cols-3 items-center gap-3">
              <label className="text-sm text-muted-foreground">
                {field.label ?? field.id}
              </label>
              <div className="col-span-2">
                {renderInner(field, row[field.id], (v) => onUpdate(field.id, v))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// RepeaterControl - main component.
// ---------------------------------------------------------------------------

export function reorderRows(rows: Row[], fromId: string, toId: string): Row[] {
  const oldIndex = rows.findIndex((r) => r[DND_ID_KEY] === fromId);
  const newIndex = rows.findIndex((r) => r[DND_ID_KEY] === toId);
  if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return rows;
  return arrayMove(rows, oldIndex, newIndex);
}

export function RepeaterControl({ value, onChange, control }: RepeaterControlProps) {
  const fields = useMemo<FieldSchema[]>(() => {
    const raw = control.extra?.fields;
    if (!Array.isArray(raw)) return [];
    return raw.filter((f): f is FieldSchema => {
      return typeof f === 'object' && f !== null && typeof (f as FieldSchema).id === 'string';
    });
  }, [control.extra]);

  const labelTemplate = useMemo(() => {
    const t = control.extra?.row_label_template;
    return typeof t === 'string' ? t : undefined;
  }, [control.extra]);

  const rowMin = typeof control.extra?.row_min === 'number' ? control.extra.row_min : 0;
  const rowMax =
    typeof control.extra?.row_max === 'number' ? control.extra.row_max : Number.POSITIVE_INFINITY;
  const addLabel =
    typeof control.extra?.add_label === 'string' && control.extra.add_label !== ''
      ? control.extra.add_label
      : 'Add item';

  // dnd ids live as internal state so they survive `onChange` roundtrips.
  // If we recomputed them from `value` on every keystroke (as before), each
  // propagate() > parent setState > fresh dnd ids > `expanded` Set mismatch >
  // row appears collapsed AND its React subtree remounts (focus lost).
  const [rows, setRows] = useState<Row[]>(() =>
    ensureDndIds(Array.isArray(value) ? (value as Row[]) : []),
  );

  // Resync from parent only when its array structurally differs from ours
  // (reset, import, external mutation). Per-keystroke onChange doesn't trigger
  // resync because after propagate() the stripped form matches incoming value.
  useEffect(() => {
    const incoming = Array.isArray(value) ? (value as Row[]) : [];
    const ourStripped = stripDndIds(rows);
    if (JSON.stringify(ourStripped) === JSON.stringify(incoming)) return;
    setRows(ensureDndIds(incoming));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const toggleExpand = useCallback((dndId: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(dndId)) {
        next.delete(dndId);
      } else {
        next.add(dndId);
      }
      return next;
    });
  }, []);

  const propagate = useCallback(
    (next: Row[]) => {
      setRows(next);
      onChange(stripDndIds(next));
    },
    [onChange],
  );

  const updateRow = useCallback(
    (dndId: string, fieldId: string, fieldValue: unknown) => {
      propagate(
        rows.map((r) => (r[DND_ID_KEY] === dndId ? { ...r, [fieldId]: fieldValue } : r)),
      );
    },
    [rows, propagate],
  );

  const addRow = useCallback(() => {
    if (rows.length >= rowMax) return;
    const newRow: Row = {};
    fields.forEach((f) => {
      newRow[f.id] = f.default ?? '';
    });
    const withIds = ensureDndIds([...rows, newRow]);
    const newId = withIds[withIds.length - 1][DND_ID_KEY] as string;
    setExpanded((prev) => new Set(prev).add(newId));
    propagate(withIds);
  }, [rows, rowMax, fields, propagate]);

  const removeRow = useCallback(
    (dndId: string) => {
      if (rows.length <= rowMin) return;
      setExpanded((prev) => {
        const next = new Set(prev);
        next.delete(dndId);
        return next;
      });
      propagate(rows.filter((r) => r[DND_ID_KEY] !== dndId));
    },
    [rows, rowMin, propagate],
  );

  const moveRow = useCallback(
    (dndId: string, direction: -1 | 1) => {
      const i = rows.findIndex((r) => r[DND_ID_KEY] === dndId);
      const j = i + direction;
      if (j < 0 || j >= rows.length) return;
      const next = [...rows];
      [next[i], next[j]] = [next[j], next[i]];
      propagate(next);
    },
    [rows, propagate],
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;
      propagate(reorderRows(rows, String(active.id), String(over.id)));
    },
    [rows, propagate],
  );

  const dndIds = useMemo(() => rows.map((r) => r[DND_ID_KEY] as string), [rows]);

  // Skip DndContext wrapper for 0 or 1 rows - no dragging needed.
  const rowElements = rows.map((row, i) => {
    const dndId = row[DND_ID_KEY] as string;
    return (
      <SortableRepeaterRow
        key={dndId}
        dndId={dndId}
        row={row}
        index={i}
        totalRows={rows.length}
        fields={fields}
        labelTemplate={labelTemplate}
        canRemove={rows.length > rowMin}
        isExpanded={expanded.has(dndId)}
        onToggleExpand={() => toggleExpand(dndId)}
        onUpdate={(fieldId, v) => updateRow(dndId, fieldId, v)}
        onRemove={() => removeRow(dndId)}
        onMove={(dir) => moveRow(dndId, dir)}
      />
    );
  });

  return (
    <div className="space-y-2">
      {rows.length === 0 && (
        <div className="rounded-lg border border-dashed border-muted-foreground/25 px-4 py-6 text-center text-sm text-muted-foreground">
          No items yet. Use "Add" below to create one.
        </div>
      )}

      {rows.length > 1 ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[restrictToVerticalAxis, restrictToParentElement]}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={dndIds} strategy={verticalListSortingStrategy}>
            <div className="space-y-2">{rowElements}</div>
          </SortableContext>
        </DndContext>
      ) : (
        <div className="space-y-2">{rowElements}</div>
      )}

      <Button
        type="button"
        variant="ghost"
        size="sm"
        iconLeft={Plus}
        onClick={addRow}
        disabled={rows.length >= rowMax}
        className="w-fit border border-dashed border-border hover:bg-gray-50/40 hover:border-muted-foreground/40 hover:text-foreground"
      >
        {addLabel}
      </Button>
    </div>
  );
}
