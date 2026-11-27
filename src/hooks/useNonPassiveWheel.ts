import { useEffect, useRef, type RefObject } from 'react';

/**
 * Attaches a native, non-passive `wheel` listener to an element, so the handler may call `preventDefault()` (stop the
 * page scrolling while the wheel rotates a dial). React's `onWheel` prop is passive and cannot do this.
 */
export function useNonPassiveWheel(ref: RefObject<Element | null>, handler: (e: WheelEvent) => void): void {
  const latest = useRef(handler);
  latest.current = handler;
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const listener = (e: Event): void => {
      if (e instanceof WheelEvent) latest.current(e);
    };
    el.addEventListener('wheel', listener, { passive: false });
    return () => el.removeEventListener('wheel', listener);
  }, [ref]);
}
