import { useCallback, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

export interface DragRotateResult {
  rotationDeg: number;
  setRotationDeg: (deg: number) => void;
  reset: () => void;
  nudge: (deltaDeg: number) => void;
  bind: {
    onPointerDown: (e: ReactPointerEvent) => void;
    onPointerMove: (e: ReactPointerEvent) => void;
    onPointerUp: (e: ReactPointerEvent) => void;
    onPointerCancel: (e: ReactPointerEvent) => void;
    /** Native wheel handler: attach with {@link useNonPassiveWheel}, NOT as a React `onWheel` prop (passive). */
    onWheel: (e: WheelEvent) => void;
  };
}

function clientAngle(cx: number, cy: number, x: number, y: number): number {
  return (Math.atan2(x - cx, -(y - cy)) * 180) / Math.PI;
}

/** Pointer drag and wheel rotation around a dial centre; does not affect time. */
export function useDragRotate(initialDeg = 0): DragRotateResult {
  const [rotationDeg, setRotationDeg] = useState(initialDeg);
  const dragging = useRef(false);
  const lastAngle = useRef(0);
  const centre = useRef({ x: 0, y: 0 });

  const reset = useCallback(() => setRotationDeg(0), []);
  const nudge = useCallback((deltaDeg: number) => setRotationDeg((d) => d + deltaDeg), []);

  const onPointerDown = useCallback((e: ReactPointerEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    centre.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    dragging.current = true;
    lastAngle.current = clientAngle(centre.current.x, centre.current.y, e.clientX, e.clientY);
    e.currentTarget.setPointerCapture(e.pointerId);
  }, []);

  const onPointerMove = useCallback((e: ReactPointerEvent) => {
    if (!dragging.current) return;
    const angle = clientAngle(centre.current.x, centre.current.y, e.clientX, e.clientY);
    const delta = angle - lastAngle.current;
    lastAngle.current = angle;
    setRotationDeg((d) => d + delta);
  }, []);

  const endDrag = useCallback((e: ReactPointerEvent) => {
    if (!dragging.current) return;
    dragging.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }, []);

  const onWheel = useCallback((e: WheelEvent) => {
    if (e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    const step = e.deltaY > 0 ? -5 : 5;
    setRotationDeg((d) => d + step);
  }, []);

  return {
    rotationDeg,
    setRotationDeg,
    reset,
    nudge,
    bind: { onPointerDown, onPointerMove, onPointerUp: endDrag, onPointerCancel: endDrag, onWheel },
  };
}