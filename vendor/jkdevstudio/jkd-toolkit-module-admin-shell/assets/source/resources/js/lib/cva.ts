import { clsx, type ClassValue } from 'clsx';

/**
 * Minimal `cva` (class-variance-authority) reimplementation.
 *
 * Drop-in for the subset the SPA uses - `cva(base, { variants,
 * defaultVariants, compoundVariants })` returning a `(props) => string`
 * builder, plus the `VariantProps<T>` helper. Built on the existing MIT
 * `clsx` dependency; class de-duplication is handled downstream by `cn()`
 * (tailwind-merge), exactly as with the original library.
 *
 * Replaces the Apache-2.0 `class-variance-authority` package so every bundled
 * dependency stays GPL-2.0-compatible (MIT/ISC/OFL).
 */

type ClassProp = { class?: ClassValue; className?: ClassValue };

type VariantsConfig = Record<string, Record<string, ClassValue>>;

type VariantSelection<V extends VariantsConfig> = {
  [K in keyof V]?: keyof V[K] | null | undefined;
};

interface Config<V extends VariantsConfig> {
  variants?: V;
  defaultVariants?: VariantSelection<V>;
  compoundVariants?: (VariantSelection<V> & ClassProp)[];
}

/** Extract the variant props (sans class/className) from a cva builder. */
export type VariantProps<T extends (...args: never[]) => string> =
  Parameters<T>[0] extends (infer _P)
    ? Omit<NonNullable<Parameters<T>[0]>, keyof ClassProp>
    : never;

export function cva<V extends VariantsConfig>(base?: ClassValue, config?: Config<V>) {
  return (props?: VariantSelection<V> & ClassProp): string => {
    const selected = (props ?? {}) as Record<string, unknown>;
    const pick = (key: string): unknown =>
      selected[key] ?? (config?.defaultVariants as Record<string, unknown> | undefined)?.[key];

    if (!config?.variants) {
      return clsx(base, selected.class as ClassValue, selected.className as ClassValue);
    }

    const variantClasses = Object.keys(config.variants).map((key) => {
      const value = pick(key);
      if (value === null || value === undefined) return undefined;
      return config.variants![key][value as string];
    });

    const compound = (config.compoundVariants ?? [])
      .filter((cv) =>
        Object.entries(cv).every(([k, v]) => {
          if (k === 'class' || k === 'className') return true;
          const current = pick(k);
          return Array.isArray(v) ? (v as unknown[]).includes(current) : current === v;
        }),
      )
      .map((cv) => [cv.class, cv.className]);

    return clsx(
      base,
      variantClasses,
      compound,
      selected.class as ClassValue,
      selected.className as ClassValue,
    );
  };
}
