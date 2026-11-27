import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

/**
 * Shared overlay shell for the framework's command-palette style modals
 * (Search, What's New). Both surfaces MUST look and animate identically, so the
 * backdrop, blur, portal target, layering and enter animation live here once:
 *   - portaled into #jkd-toolkit-app (escapes the sidebar's stacking context and
 *     keeps the design-token CSS vars resolving),
 *   - backdrop offset below the WP admin bar via --wp-admin--admin-bar--height
 *     and pinned to the bottom, so it dims the ENTIRE admin (incl. the WP side
 *     menu) - never the admin bar itself,
 *   - z-index 99990 (backdrop) / 99991 (panel), bg-black/40 + backdrop-blur-sm,
 *   - fade-in backdrop + fade/zoom panel, both 200ms.
 *
 * Consumers own only the panel CONTENTS and its size (via `panelClassName`);
 * the appearance system is fixed so the two modals stay in lockstep.
 */
const ADMIN_BAR_OFFSET = 'var(--wp-admin--admin-bar--height, 32px)';

function portalTarget(): HTMLElement {
  return document.getElementById('jkd-toolkit-app') ?? document.body;
}

export function OverlayModal({
  open,
  onOpenChange,
  ariaLabel,
  align = 'center',
  panelClassName,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ariaLabel: string;
  /** Vertical placement of the panel within the backdrop. */
  align?: 'top' | 'center';
  /** Extra classes for the panel (sizing only - the appearance is fixed). */
  panelClassName?: string;
  children: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  // Close on Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onOpenChange]);

  // Focus management: capture the element focused before opening, move focus
  // into the panel (unless a child already grabbed it, e.g. an autoFocus
  // input), and restore the prior focus on close.
  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const id = requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (panel && !panel.contains(document.activeElement)) {
        panel
          .querySelector<HTMLElement>(
            'a[href],button:not([disabled]),input,[tabindex]:not([tabindex="-1"])'
          )
          ?.focus();
      }
    });
    return () => {
      cancelAnimationFrame(id);
      prevFocus?.focus();
    };
  }, [open]);

  // Focus trap - wrap Tab/Shift+Tab within the panel.
  const handlePanelKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab') return;
    const panel = panelRef.current;
    if (!panel) return;
    const focusable = Array.from(
      panel.querySelectorAll<HTMLElement>(
        'a[href],button:not([disabled]),input,[tabindex]:not([tabindex="-1"])'
      )
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first) {
        e.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  if (!open) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      style={{ top: ADMIN_BAR_OFFSET }}
      className={cn(
        'fixed inset-x-0 bottom-0 z-[99990] flex justify-center bg-black/40 px-4 backdrop-blur-sm animate-in fade-in-0 duration-200',
        align === 'top' ? 'items-start pt-[10vh]' : 'items-center'
      )}
      onClick={() => onOpenChange(false)}
    >
      {/* No border on the panel - the box-shadow alone elevates it. */}
      <div
        ref={panelRef}
        className={cn(
          'relative z-[99991] w-full overflow-hidden rounded-lg bg-white jkd-slab [--slab-depth:3px] animate-in fade-in-0 zoom-in-95 duration-200',
          panelClassName
        )}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handlePanelKeyDown}
      >
        {children}
      </div>
    </div>,
    portalTarget()
  );
}
