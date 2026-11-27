// Tailwind v4: this config is bridged via `@config` from resources/css/app.css.
// Scoped preflight + animations are wired through the v4 CSS APIs (`@plugin` /
// `@import "tw-animate-css"`) in that entry, so this file carries no plugins.

// Tailwind v4 note for every CSS-variable colour below: a PLAIN string (not the
// old `({opacityValue}) => …` function) is required - v4's `@config` bridge
// silently DROPS function-valued colours, which would erase `bg-primary` /
// `text-brand` / `ring`. v4 applies `/alpha` (e.g. `bg-primary/10`) via
// `color-mix`, so the string value is all that is needed.

/** @type {import('tailwindcss').Config} */
module.exports = {
  // Force light-only — our admin SPA is not dark-mode capable yet. With the
  // default `darkMode: 'media'` setting, every shadcn `dark:bg-input/30`-style
  // utility class applies whenever the OS prefers-color-scheme is dark — which
  // silently painted gray backgrounds on SelectTrigger, Switch, etc. Setting
  // `class` mode means `dark:` only triggers when a parent has `.dark` class
  // (which we never add).
  darkMode: 'class',
  // `important: true` appends `!important` to every utility declaration
  // WITHOUT prefixing a selector. This is the only reliable way to beat WP
  // admin's aggressive link/form/button styling (e.g. `body.wp-admin a`
  // specificity 0,1,1 over our utility 0,1,0). Without this, every Tailwind
  // text-/bg-/border- utility on an <a>, <button>, or form control silently
  // loses to WP defaults — that's why Sidebar NavLinks rendered blue.
  //
  // Do NOT use the selector-form `important: '#jkd-toolkit-app'` — that prepends
  // the selector to every utility, which breaks Radix Portals (Select /
  // Popover / DropdownMenu / Dialog / Tooltip) that render outside
  // #jkd-toolkit-app inside <body>. The boolean form is safe for portals.
  important: true,
  // Scan the main app AND every module package's React source. Without the
  // packages glob, Tailwind only generates classes it finds under
  // resources/js — so any utility used ONLY inside a packages/module-*/resources
  // file (e.g. the Dashboard's `lg:col-span-3`) is silently dropped and the
  // layout breaks. Packages share most of the class vocabulary with the shell,
  // which masked this until a module introduced a unique class.
  content: [
    './resources/js/**/*.{ts,tsx}',
    // Packages are grouped by tier: packages/base/* and packages/pro/*.
    './packages/*/*/resources/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Geist Sans',
          'geist-sans',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'sans-serif',
        ],
      },
      colors: {
        // shadcn semantic tokens — values come from CSS variables in app.css.
        // Scope guaranteed by `important: '#jkd-toolkit-app'` + variables defined
        // inside the same selector.
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        // Primary action surface = the studio brand indigo (buttons, switches,
        // links). foreground stays white for legible text on the accent.
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        // The studio brand indigo, matching the Hub admin's `--hub-accent`.
        // `DEFAULT` shares one source with `primary` (the `--primary` triplet
        // in tokens.css), so recolouring the whole SPA is still a single-line
        // edit there — never retint by editing `bg-brand` usages.
        //
        // This is a SEPARATE key from Tailwind's `indigo` on purpose: `indigo`
        // is deliberately overridden further down with a desaturated purple,
        // and pointing brand at it would quietly wash the accent out.
        brand: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
          // `dark` / `light` are legacy aliases from the old brand-teal era,
          // still referenced by a few pages.
          dark: 'var(--brand-700)',
          light: 'var(--brand-400)',
          50: 'var(--brand-50)',
          100: 'var(--brand-100)',
          200: 'var(--brand-200)',
          300: 'var(--brand-300)',
          400: 'var(--brand-400)',
          500: 'var(--brand-500)',
          600: 'var(--brand-600)',
          700: 'var(--brand-700)',
          800: 'var(--brand-800)',
          900: 'var(--brand-900)',
        },
        sidebar: {
          DEFAULT: '#1A1F2E',
          hover: '#232838',
          active: '#1e2433',
        },
        surface: {
          DEFAULT: '#F8FAFB',
          card: '#FFFFFF',
        },
        // ─── Restrained palette overrides ─────────────────────────────
        // Default Tailwind palettes (emerald/amber/red/blue/…) skew neon
        // and read as "AI-generated". We replace the full 50–950 ramps
        // with desaturated, earth-leaning tones so every existing utility
        // class (`bg-emerald-50`, `text-amber-700`, `border-red-200`, …)
        // automatically picks up the new look — no per-file rename.
        // Source: project design directive (May 2026 dashboard cleanup).
        // 2026-05 refresh: the two load-bearing semantic hues were modernised
        // for the light scheme — `emerald` (success) is now a fresher green
        // (was olive-dark), and `amber` (warning, "ember") shifts warmer toward
        // orange (was a muddy gold). Both stay calm, not neon.
        slate: {
          50:  '#F6F5F2', 100: '#ECEAE3', 200: '#D8D5CA', 300: '#B8B4A6',
          400: '#8E8B7E', 500: '#6B695E', 600: '#4F4E46', 700: '#3B3A35',
          800: '#2A2926', 900: '#1C1B19', 950: '#0F0E0D',
        },
        emerald: {
          50:  '#ECF7F1', 100: '#D2ECDF', 200: '#A8DAC1', 300: '#73C09D',
          400: '#46A47B', 500: '#2E8862', 600: '#236E4F', 700: '#1C5640',
          800: '#173F30', 900: '#0F2A20', 950: '#081711',
        },
        green: {
          50:  '#F2F3E9', 100: '#E2E5CF', 200: '#C7CCA3', 300: '#A6AE73',
          400: '#878F4F', 500: '#6A7239', 600: '#52582B', 700: '#3E4221',
          800: '#2E311A', 900: '#1F2113', 950: '#10110A',
        },
        amber: {
          50:  '#FDF1E7', 100: '#FADAC2', 200: '#F3B98C', 300: '#EA9355',
          400: '#DD7330', 500: '#C75A1B', 600: '#A24514', 700: '#7C3410',
          800: '#58260C', 900: '#3A1907', 950: '#1F0D03',
        },
        yellow: {
          50:  '#FBF7DE', 100: '#F5EAB1', 200: '#E9D672', 300: '#D5B93C',
          400: '#B89A23', 500: '#967B16', 600: '#735E10', 700: '#56460C',
          800: '#3E3309', 900: '#292206', 950: '#171303',
        },
        orange: {
          50:  '#FAEFE5', 100: '#F4D8BD', 200: '#E8B280', 300: '#D5874A',
          400: '#BB6526', 500: '#9A4E18', 600: '#763A11', 700: '#572A0D',
          800: '#401F09', 900: '#2A1406', 950: '#170B03',
        },
        red: {
          50:  '#FEF2F2', 100: '#FEE2E2', 200: '#FECACA', 300: '#FCA5A5',
          400: '#F87171', 500: '#EF4444', 600: '#DC2626', 700: '#B91C1C',
          800: '#991B1B', 900: '#7F1D1D', 950: '#450A0A',
        },
        rose: {
          50:  '#F8EBED', 100: '#EFCFD3', 200: '#DAA0A6', 300: '#C0727A',
          400: '#A24D55', 500: '#84353D', 600: '#67272D', 700: '#4D1D22',
          800: '#371518', 900: '#240D10', 950: '#130506',
        },
        blue: {
          50:  '#EDF1F5', 100: '#D1DBE6', 200: '#A4B5C8', 300: '#7390A8',
          400: '#4F6F8B', 500: '#3A566F', 600: '#2C4255', 700: '#21323F',
          800: '#19262F', 900: '#11191F', 950: '#080D11',
        },
        sky: {
          50:  '#ECF2F4', 100: '#CDDDE2', 200: '#9CBBC4', 300: '#6C97A4',
          400: '#477784', 500: '#345C68', 600: '#26454F', 700: '#1C343B',
          800: '#15272C', 900: '#0E1A1D', 950: '#070D0F',
        },
        indigo: {
          50:  '#EFEEF4', 100: '#D5D2E2', 200: '#A8A2C0', 300: '#7C739B',
          400: '#5A507B', 500: '#433A60', 600: '#332D49', 700: '#262135',
          800: '#1B1826', 900: '#121019', 950: '#08070D',
        },
        violet: {
          50:  '#F0EBF1', 100: '#D9CADC', 200: '#B197B6', 300: '#876990',
          400: '#634871', 500: '#4A3556', 600: '#382841', 700: '#291E30',
          800: '#1D1622', 900: '#130E16', 950: '#0A070B',
        },
        teal: {
          50:  '#E8F0EE', 100: '#C5D6D1', 200: '#8FAEA5', 300: '#5A867A',
          400: '#3C6457', 500: '#2A4B40', 600: '#1F3830', 700: '#172A23',
          800: '#101E1A', 900: '#0A1411', 950: '#050907',
        },
        cyan: {
          50:  '#E6F0F2', 100: '#C0D8DE', 200: '#84AFB9', 300: '#4F8691',
          400: '#316770', 500: '#234E55', 600: '#1A3B41', 700: '#142D31',
          800: '#0E2024', 900: '#091518', 950: '#040A0C',
        },
        pink: {
          50:  '#F6ECEF', 100: '#EACFD7', 200: '#D29FAD', 300: '#B57082',
          400: '#974D60', 500: '#7B3849', 600: '#5F2A38', 700: '#481F2A',
          800: '#34161E', 900: '#220E14', 950: '#13070A',
        },
        stone: {
          50:  '#F7F5F0', 100: '#EAE6DA', 200: '#D2CCBA', 300: '#B0A992',
          400: '#897F66', 500: '#6A624D', 600: '#504B3A', 700: '#3C382B',
          800: '#2B281F', 900: '#1C1A14', 950: '#0E0D0A',
        },
        neutral: {
          50:  '#F4F4F2', 100: '#E5E5E2', 200: '#CACAC5', 300: '#A0A09A',
          400: '#7A7A74', 500: '#5C5C57', 600: '#444440', 700: '#33332F',
          800: '#252522', 900: '#181816', 950: '#0C0C0B',
        },
        gray: {
          50:  '#F3F4F3', 100: '#E3E5E3', 200: '#C7CAC7', 300: '#9DA09D',
          400: '#777A77', 500: '#5A5D5A', 600: '#434543', 700: '#323433',
          800: '#242625', 900: '#171818', 950: '#0B0C0C',
        },
        zinc: {
          50:  '#F3F3F4', 100: '#E2E2E5', 200: '#C5C6CB', 300: '#9A9CA3',
          400: '#74767E', 500: '#585A63', 600: '#42434A', 700: '#313238',
          800: '#232429', 900: '#16171A', 950: '#0B0B0D',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
        '2xl': '16px',
      },
      fontSize: {
        '2xs': ['11px', { lineHeight: '1' }],
      },
      spacing: {
        sidebar: '260px',
        'sidebar-collapsed': '72px',
      },
      maxWidth: {
        // Standard cap for width-limited "functional" cards — a card whose
        // primary control (a full-width button/input) would read cheap stretched
        // across the whole content zone (White-Label, Reset Theme Options, …).
        // Single source so the cap stays consistent. See docs/design/layout.md >
        // "Width-limited functional cards". Most cards run FULL width; only
        // these action cards opt into `max-w-card-action`.
        'card-action': '600px',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'status-pulse': {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.7', transform: 'scale(1.15)' },
        },
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in-right': {
          from: { opacity: '0', transform: 'translateX(16px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.5s ease-in-out infinite',
        'status-pulse': 'status-pulse 3s ease-in-out infinite',
        'fade-in': 'fade-in 150ms ease-out',
        'slide-in-right': 'slide-in-right 200ms ease-out',
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [],
};
