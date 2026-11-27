import { useState, useEffect } from 'react';
import { RgbaColorPicker } from 'react-colorful';
import type { RgbaColor } from 'react-colorful';
import type { ControlDef } from '@packages/module-theme-options/resources/js/useThemeOptions';
import { Input } from '../ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '../ui/popover';
import { cn } from '../../lib/utils';

interface ColorControlProps {
  value: unknown;
  onChange: (value: unknown) => void;
  control: ControlDef;
}

function hexToRgba(hex: string): RgbaColor {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) || 0;
  const g = parseInt(clean.substring(2, 4), 16) || 0;
  const b = parseInt(clean.substring(4, 6), 16) || 0;
  return { r, g, b, a: 1 };
}

function parseColorValue(val: unknown): RgbaColor {
  if (typeof val !== 'string') return { r: 0, g: 0, b: 0, a: 1 };
  const v = val.trim();

  if (v.startsWith('#')) {
    return hexToRgba(v);
  }

  const match = v.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/);
  if (match) {
    return {
      r: parseInt(match[1], 10),
      g: parseInt(match[2], 10),
      b: parseInt(match[3], 10),
      a: match[4] !== undefined ? parseFloat(match[4]) : 1,
    };
  }

  return { r: 0, g: 0, b: 0, a: 1 };
}

function rgbaToString(color: RgbaColor): string {
  return `rgba(${color.r},${color.g},${color.b},${color.a})`;
}

function rgbaToHex(color: RgbaColor): string {
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`;
}

/**
 * Returns true when the swatch needs an outline so it doesn't disappear on
 * a white card background. Triggers on near-white luminance OR low alpha.
 */
function needsBorder(color: RgbaColor): boolean {
  if (color.a < 0.5) return true;
  const l = (0.299 * color.r + 0.587 * color.g + 0.114 * color.b) / 255;
  return l > 0.92;
}

const PRESETS: string[] = [
  '#000000',
  '#ffffff',
  '#6b7280',
  '#ef4444',
  '#f59e0b',
  '#10b981',
  '#3b82f6',
  '#8b5cf6',
];

export function ColorControl({ value, onChange }: ColorControlProps) {
  const [color, setColor] = useState<RgbaColor>(() => parseColorValue(value));
  const [textInput, setTextInput] = useState(() =>
    typeof value === 'string' && value ? value : rgbaToHex(parseColorValue(value))
  );

  useEffect(() => {
    const parsed = parseColorValue(value);
    setColor(parsed);
    setTextInput(
      typeof value === 'string' && value.startsWith('#')
        ? value
        : rgbaToHex(parsed)
    );
  }, [value]);

  const handleColorChange = (newColor: RgbaColor) => {
    setColor(newColor);
    const out =
      newColor.a < 1 ? rgbaToString(newColor) : rgbaToHex(newColor);
    setTextInput(out);
    onChange(out);
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setTextInput(raw);
    const parsed = parseColorValue(raw);
    setColor(parsed);
    onChange(raw);
  };

  const applyPreset = (hex: string) => {
    const parsed = hexToRgba(hex);
    setColor(parsed);
    setTextInput(hex);
    onChange(hex);
  };

  const swatchBg = rgbaToString(color);
  const showBorder = needsBorder(color);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'w-[35px] h-[35px] rounded-full cursor-pointer transition-shadow p-0',
            'focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/30',
            'shadow-sm hover:shadow',
            showBorder ? 'border border-border' : 'border-0'
          )}
          style={{ backgroundColor: swatchBg }}
          aria-label="Pick color"
        />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-[232px] gap-3 p-3"
      >
        <div className="rounded-lg overflow-hidden">
          <RgbaColorPicker
            color={color}
            onChange={handleColorChange}
            style={{ width: '100%', height: 160 }}
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {PRESETS.map((hex) => {
            const presetRgba = hexToRgba(hex);
            return (
              <button
                key={hex}
                type="button"
                onClick={() => applyPreset(hex)}
                className={cn(
                  'w-5 h-5 rounded-full cursor-pointer transition-transform hover:scale-110 p-0',
                  'focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/30',
                  needsBorder(presetRgba)
                    ? 'border border-border'
                    : 'border-0'
                )}
                style={{ backgroundColor: hex }}
                aria-label={`Use ${hex}`}
              />
            );
          })}
        </div>

        <Input
          type="text"
          value={textInput}
          onChange={handleTextChange}
          className="text-sm"
          placeholder="#000000 or rgba(0,0,0,1)"
        />
      </PopoverContent>
    </Popover>
  );
}
