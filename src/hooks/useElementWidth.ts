import { useEffect, useState, type RefObject } from 'react';

/** Width of an element in CSS px, kept current with a ResizeObserver. */
export function useElementWidth(ref: RefObject<Element | null>, fallback = 600): number {
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const update = (): void => setWidth(Math.max(1, el.getBoundingClientRect().width || fallback));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, fallback]);
  return width;
}
