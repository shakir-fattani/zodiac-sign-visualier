import { useCallback, useRef, useState, type KeyboardEvent, type RefObject } from 'react';

/** Roving tab stop over a list of ids inside one container (one Tab stop; arrow keys move between items). */
export interface RovingFocus<T extends Element> {
  containerRef: RefObject<T | null>;
  /** 0 for the current item, −1 for the rest. */
  tabIndexFor: (id: string) => 0 | -1;
  onKeyDown: (e: KeyboardEvent) => void;
  /** Call from an item's onFocus so clicks and Tab keep the roving position in sync. */
  focusedOn: (id: string) => void;
  focusItem: (id: string) => void;
}

const NEXT: Readonly<Record<string, 1 | -1>> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/**
 * Roving focus for SVG or HTML items marked with `data-roving-id`. Arrow keys move, Enter/Space activate, Escape
 * dismisses; the handlers stop propagation so page-level shortcuts (timeline arrows) don't fire.
 */
export function useRovingFocus<T extends Element>(order: readonly string[], onActivate: (id: string) => void, onEscape: () => void): RovingFocus<T> {
  const containerRef = useRef<T | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const active = current !== null && order.includes(current) ? current : (order[0] ?? null);

  const focusItem = useCallback((id: string) => {
    setCurrent(id);
    const el = containerRef.current?.querySelector<SVGElement | HTMLElement>(`[data-roving-id="${CSS.escape(id)}"]`);
    el?.focus({ preventScroll: true });
  }, []);

  const onKeyDown = useCallback(
    (e: KeyboardEvent) => {
      const step = NEXT[e.key];
      if (step !== undefined && active !== null) {
        e.preventDefault();
        e.stopPropagation();
        const i = order.indexOf(active);
        const next = order[(i + step + order.length) % order.length];
        if (next !== undefined) focusItem(next);
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && active !== null) {
        e.preventDefault();
        e.stopPropagation();
        onActivate(active);
      } else if (e.key === 'Escape') {
        e.stopPropagation();
        onEscape();
      }
    },
    [active, order, focusItem, onActivate, onEscape],
  );

  return {
    containerRef,
    tabIndexFor: (id) => (id === active ? 0 : -1),
    onKeyDown,
    focusedOn: setCurrent,
    focusItem,
  };
}
