import { useCallback, useEffect, useRef, useState } from 'react';
import { headingFromEvent, type OrientationHeadingFields } from './deviceHeadingMath';

export type DeviceHeadingStatus = 'off' | 'requesting' | 'active' | 'denied' | 'unsupported';

export interface DeviceHeading {
  status: DeviceHeadingStatus;
  headingDeg: number | null;
  enable: () => void;
  disable: () => void;
}

interface DeviceOrientationEventLike extends Event {
  alpha: number | null;
  absolute?: boolean;
}

interface DeviceOrientationConstructor {
  requestPermission?: () => Promise<'granted' | 'denied' | 'default'>;
}

function screenAngle(): number {
  if (typeof screen !== 'undefined' && 'orientation' in screen && screen.orientation) {
    return screen.orientation.angle ?? 0;
  }
  return 0;
}

function readFields(ev: DeviceOrientationEventLike): OrientationHeadingFields {
  const extended = ev as DeviceOrientationEventLike & { webkitCompassHeading?: number };
  return {
    alpha: ev.alpha,
    absolute: ev.absolute,
    webkitCompassHeading: extended.webkitCompassHeading,
  };
}

/** Opt-in phone compass heading after a user gesture. */
export function useDeviceHeading(): DeviceHeading {
  const [status, setStatus] = useState<DeviceHeadingStatus>('off');
  const [headingDeg, setHeadingDeg] = useState<number | null>(null);
  const activeRef = useRef(false);

  const onOrientation = useCallback((ev: Event) => {
    if (!activeRef.current) return;
    const h = headingFromEvent(readFields(ev as DeviceOrientationEventLike), screenAngle());
    if (h !== null) setHeadingDeg(h);
  }, []);

  useEffect(() => {
    if (status !== 'active') return undefined;
    const absolute = 'ondeviceorientationabsolute' in window;
    const type = absolute ? 'deviceorientationabsolute' : 'deviceorientation';
    window.addEventListener(type, onOrientation);
    return () => window.removeEventListener(type, onOrientation);
  }, [status, onOrientation]);

  const disable = useCallback(() => {
    activeRef.current = false;
    setHeadingDeg(null);
    setStatus('off');
  }, []);

  const enable = useCallback(() => {
    if (typeof window === 'undefined' || typeof DeviceOrientationEvent === 'undefined') {
      setStatus('unsupported');
      return;
    }
    const ctor = DeviceOrientationEvent as unknown as DeviceOrientationConstructor;
    if (typeof ctor.requestPermission === 'function') {
      setStatus('requesting');
      void ctor.requestPermission().then((result) => {
        if (result === 'granted') {
          activeRef.current = true;
          setStatus('active');
        } else {
          setStatus('denied');
        }
      });
      return;
    }
    activeRef.current = true;
    setStatus('active');
  }, []);

  return { status, headingDeg, enable, disable };
}