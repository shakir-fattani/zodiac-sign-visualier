import { prefersReducedMotion } from './usePlayback';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useDeviceHeading } from './useDeviceHeading';

/** Phone-compass mode: off, asking, a real sensor heading, or a simulated one where no sensor answers. */
export type CompassMode = 'off' | 'requesting' | 'real' | 'sim';

/** Heading state for the compass views. */
export interface CompassHeading {
  mode: CompassMode;
  /** Degrees clockwise from north the user is facing, or null when off. */
  headingDeg: number | null;
  /** Ask for the sensor (after the user agreed in our dialog); falls back to simulation. */
  start: () => void;
  stop: () => void;
}

/** If no real heading arrives within this time, simulate one so the experience still shows. */
const SENSOR_WAIT_MS = 1200;

/** Gentle wandering heading for the simulation (degrees), from elapsed seconds. */
export function simulatedHeading(baseDeg: number, seconds: number): number {
  const h = baseDeg + 40 * Math.sin(seconds / 2.6) + 12 * Math.sin(seconds / 0.9);
  return ((h % 360) + 360) % 360;
}

/**
 * Wraps {@link useDeviceHeading}: uses the real heading when the sensor reports one, otherwise a simulated heading
 * (labelled as such in the UI) so the permission flow can be shown on any device.
 */
export function useCompassHeading(baseDeg: number): CompassHeading {
  const device = useDeviceHeading();
  const [mode, setMode] = useState<CompassMode>('off');
  const [simDeg, setSimDeg] = useState<number | null>(null);
  const baseRef = useRef(baseDeg);
  baseRef.current = baseDeg;

  const start = useCallback(() => {
    setMode('requesting');
    device.enable();
  }, [device]);

  const stop = useCallback(() => {
    device.disable();
    setMode('off');
    setSimDeg(null);
  }, [device]);

  // Decide real vs simulated once the sensor has had a chance to answer.
  useEffect(() => {
    if (mode !== 'requesting') return undefined;
    if (device.status === 'denied' || device.status === 'unsupported') {
      setMode('sim');
      return undefined;
    }
    if (device.headingDeg !== null) {
      setMode('real');
      return undefined;
    }
    const id = window.setTimeout(() => setMode((m) => (m === 'requesting' ? 'sim' : m)), SENSOR_WAIT_MS);
    return () => window.clearTimeout(id);
  }, [mode, device.status, device.headingDeg]);

  // Drive the simulated heading once per animation frame.
  useEffect(() => {
    if (mode !== 'sim') return undefined;
    const t0 = performance.now();
    const base = baseRef.current;
    if (prefersReducedMotion()) {
      setSimDeg(simulatedHeading(base, 0));
      const id = window.setInterval(() => setSimDeg(simulatedHeading(base, (performance.now() - t0) / 1000)), 1000);
      return () => window.clearInterval(id);
    }
    let frame = 0;
    const loop = (now: number): void => {
      setSimDeg(simulatedHeading(base, (now - t0) / 1000));
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [mode]);

  const headingDeg = mode === 'real' ? device.headingDeg : mode === 'sim' ? simDeg : null;
  return { mode, headingDeg, start, stop };
}
